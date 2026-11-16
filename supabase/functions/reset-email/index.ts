import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

type ResetBody = {
  email?: string
  redirectTo?: string
}

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })


const triggerEmailQueue = async (supabaseUrl: string, serviceRoleKey: string) => {
  try {
    const functionsUrl = supabaseUrl.replace('.supabase.co', '.functions.supabase.co')
    const response = await fetch(`${functionsUrl}/process-email-queue`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ source: 'auth-email' }),
    })

    if (!response.ok) {
      console.error('Email queue processor returned an error', {
        status: response.status,
        body: await response.text(),
      })
    }
  } catch (error) {
    console.error('Failed to trigger email queue processor', {
      message: error instanceof Error ? error.message : String(error),
    })
  }
}
const escapeHtml = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')

const isAllowedRedirect = (value: string) => {
  try {
    const url = new URL(value)
    if (url.pathname !== '/auth/callback') return false
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') return true
    if (url.protocol !== 'https:') return false
    return (
      url.hostname === 'coradcor.org' ||
      url.hostname === 'www.coradcor.org' ||
      url.hostname.endsWith('.lovable.app') ||
      url.hostname.endsWith('.vercel.app')
    )
  } catch {
    return false
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('Missing Supabase service configuration')
    return json({ error: 'Server configuration error' }, 500)
  }

  let body: ResetBody
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Invalid request body' }, 400)
  }

  const email = body.email?.trim().toLowerCase()
  const redirectTo = body.redirectTo?.trim()

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'Enter a valid email address.' }, 400)
  }
  if (!redirectTo || !isAllowedRedirect(redirectTo)) {
    return json({ error: 'Invalid auth redirect URL.' }, 400)
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey)

  const cutoff = new Date(Date.now() - 45 * 1000).toISOString()
  const { count: recentCount } = await supabase
    .from('email_send_log')
    .select('id', { count: 'exact', head: true })
    .eq('recipient_email', email)
    .gte('created_at', cutoff)
  if ((recentCount ?? 0) > 0) {
    return json({ error: 'Please wait a moment before requesting another email.' }, 429)
  }

  const { data, error } = await supabase.auth.admin.generateLink({
    type: 'recovery',
    email,
    options: { redirectTo },
  })

  if (error || !data?.properties?.action_link) {
    console.error('Failed to generate recovery link', {
      status: error?.status,
      code: error?.code,
      message: error?.message,
    })

    const message = error?.message.toLowerCase() ?? ''
    if (error?.status === 404 || message.includes('not found') || message.includes('unable to validate email address')) {
      return json({ ok: true })
    }

    return json({ error: error?.message || 'Could not send reset email.' }, error?.status ?? 500)
  }

  const resetUrl = data.properties.action_link
  const escapedResetUrl = escapeHtml(resetUrl)
  const messageId = crypto.randomUUID()

  const { error: queueError } = await supabase.rpc('enqueue_email', {
    queue_name: 'auth_emails',
    payload: {
      message_id: messageId,
      queued_at: new Date().toISOString(),
      to: email,
      from: 'Cor ad Cor <cor@coradcor.org>',
      sender_domain: 'coradcor.org',
      subject: 'Reset your Cor ad Cor password',
      html: `
        <div style="font-family: Georgia, 'Times New Roman', serif; color: #201a18; line-height: 1.6;">
          <h1 style="font-style: italic; font-weight: 400;">Cor ad Cor</h1>
          <p>Use this secure link to choose a new password.</p>
          <p>
            <a href="${escapedResetUrl}" style="display: inline-block; padding: 10px 16px; background: #201a18; color: #fff; text-decoration: none;">
              Reset password
            </a>
          </p>
          <p style="font-size: 13px;">If the button does not work, paste this link into your browser:</p>
          <p style="font-size: 13px; word-break: break-all;">${escapedResetUrl}</p>
          <p style="font-size: 13px;">If you did not request this, you can ignore this email.</p>
        </div>
      `,
      text: [
        'Reset your Cor ad Cor password.',
        '',
        'Use this secure link to choose a new password:',
        resetUrl,
        '',
        'If you did not request this, you can ignore this email.',
      ].join('\n'),
      purpose: 'transactional',
      label: 'auth_password_recovery',
      idempotency_key: `auth-password-recovery:${email}:${messageId}`,
    },
  })

  if (queueError) {
    console.error('Failed to enqueue recovery email', {
      code: queueError.code,
      message: queueError.message,
    })
    return json({ error: 'The reset email could not be queued.' }, 500)
  }

  await triggerEmailQueue(supabaseUrl, serviceRoleKey)

  return json({ ok: true })
})