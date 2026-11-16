import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

type SignupRole = 'seeker' | 'listener'

type SignupBody = {
  email?: string
  password?: string
  role?: SignupRole
  metadata?: Record<string, unknown>
  captchaToken?: string | null
  redirectTo?: string
  resend?: boolean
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

const cleanText = (value: unknown) =>
  typeof value === 'string' && value.trim() ? value.trim() : null

const cleanStringList = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string' && item.trim()).map((item) => item.trim())
    : []

const buildMetadata = (role: SignupRole, metadata: Record<string, unknown>) => {
  const base: Record<string, unknown> = { role }
  const referredBy = cleanText(metadata.referred_by_code)
  if (referredBy) {
    base.referred_by_code = referredBy
  }

  if (role === 'seeker') {
    base.username = cleanText(metadata.username)
    return base
  }

  base.first_name = cleanText(metadata.first_name) ?? cleanText(metadata.firstName)
  base.last_name = cleanText(metadata.last_name) ?? cleanText(metadata.lastName)
  base.country = cleanText(metadata.country)
  base.gender = cleanText(metadata.gender)
  base.username = cleanText(metadata.username)
  base.bio = cleanText(metadata.bio)
  base.selected_avatar = cleanText(metadata.selected_avatar) ?? cleanText(metadata.selectedAvatar)
  base.topics_comfortable = cleanStringList(metadata.topics_comfortable ?? metadata.comfortable)
  base.topics_avoid = cleanStringList(metadata.topics_avoid ?? metadata.avoid)
  base.topics_lived_experience = cleanStringList(metadata.topics_lived_experience ?? metadata.lived)
  base.languages = cleanStringList(metadata.languages)

  return base
}

const verifyCaptcha = async (token: string | null | undefined, remoteIp: string | null) => {
  const secret = Deno.env.get('HCAPTCHA_SECRET')
  if (!secret) {
    console.warn('HCAPTCHA_SECRET is not configured; skipping server-side captcha verification')
    return true
  }
  if (!token) return false

  const params = new URLSearchParams({ secret, response: token })
  if (remoteIp) params.set('remoteip', remoteIp)

  const response = await fetch('https://api.hcaptcha.com/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params,
  })

  if (!response.ok) return false

  const result = (await response.json()) as { success?: boolean }
  return result.success === true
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

  let body: SignupBody
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Invalid request body' }, 400)
  }

  const email = body.email?.trim().toLowerCase()
  const password = body.password
  const role = body.role
  const redirectTo = body.redirectTo?.trim()

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'Enter a valid email address.' }, 400)
  }
  if (!password || password.length < 6) {
    return json({ error: 'Password must be at least 6 characters.' }, 400)
  }
  if (role !== 'seeker' && role !== 'listener') {
    return json({ error: 'Choose a valid account type.' }, 400)
  }
  if (!redirectTo || !isAllowedRedirect(redirectTo)) {
    return json({ error: 'Invalid auth redirect URL.' }, 400)
  }

  const captchaOk = await verifyCaptcha(
    body.captchaToken,
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
  )
  if (!captchaOk && body.resend !== true) {
    return json({ error: 'CAPTCHA verification failed. Please try again.' }, 400)
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey)
  const metadata = buildMetadata(role, body.metadata ?? {})

  let linkLabel: 'signup' | 'magiclink' = 'signup'
  let data: Awaited<ReturnType<typeof supabase.auth.admin.generateLink>>['data'] | null = null
  let error: Awaited<ReturnType<typeof supabase.auth.admin.generateLink>>['error'] | null = null
  let duplicateUser = false

  if (captchaOk) {
    const signupLink = await supabase.auth.admin.generateLink({
      type: 'signup',
      email,
      password,
      options: {
        data: metadata,
        redirectTo,
      },
    })
    data = signupLink.data
    error = signupLink.error
    duplicateUser = error?.status === 422 || /already|registered|exists/i.test(error?.message ?? '')
  } else {
    // Resend without a fresh captcha token: never create a new user, only allow magiclink resend
    // for an already-created account if not rate-limited.
    const cutoff = new Date(Date.now() - 45 * 1000).toISOString()
    const { count: recentCount } = await supabase
      .from('email_send_log')
      .select('id', { count: 'exact', head: true })
      .eq('recipient_email', email)
      .gte('created_at', cutoff)
    if ((recentCount ?? 0) > 0) {
      return json({ error: 'Please wait a moment before requesting another email.' }, 429)
    }
    duplicateUser = true
  }

  if (duplicateUser && body.resend === true) {
    const magicLink = await supabase.auth.admin.generateLink({
      type: 'magiclink',
      email,
      options: {
        data: metadata,
        redirectTo,
      },
    })
    data = magicLink.data
    error = magicLink.error
    linkLabel = 'magiclink'
  }

  if (error || !data?.properties?.action_link || !data.user?.id) {
    console.error('Failed to generate signup link', {
      status: error?.status,
      code: error?.code,
      message: error?.message,
      resend: body.resend === true,
    })
    return json({ error: error?.message || 'Could not create account.' }, error?.status ?? 500)
  }

  const actionUrl = data.properties.action_link
  const escapedActionUrl = escapeHtml(actionUrl)
  const isMagicLink = linkLabel === 'magiclink'
  const subject = isMagicLink
    ? 'Your Cor ad Cor sign-in link'
    : role === 'listener'
      ? 'Confirm your Cor ad Cor Listener account'
      : 'Confirm your Cor ad Cor account'
  const intro = isMagicLink
    ? 'Use this secure link to sign in and continue.'
    : 'Welcome. Confirm your email address to activate your account.'
  const buttonLabel = isMagicLink ? 'Sign in' : 'Confirm email'
  const text = [
    'Welcome to Cor ad Cor.',
    '',
    intro,
    actionUrl,
    '',
    'If you did not request this, you can ignore this email.',
  ].join('\n')
  const html = `
    <div style="font-family: Georgia, 'Times New Roman', serif; color: #201a18; line-height: 1.6;">
      <h1 style="font-style: italic; font-weight: 400;">Cor ad Cor</h1>
      <p>${escapeHtml(intro)}</p>
      <p>
        <a href="${escapedActionUrl}" style="display: inline-block; padding: 10px 16px; background: #201a18; color: #fff; text-decoration: none;">
          ${buttonLabel}
        </a>
      </p>
      <p style="font-size: 13px;">If the button does not work, paste this link into your browser:</p>
      <p style="font-size: 13px; word-break: break-all;">${escapedActionUrl}</p>
      <p style="font-size: 13px;">If you did not request this, you can ignore this email.</p>
    </div>
  `

  const messageId = crypto.randomUUID()
  const { error: queueError } = await supabase.rpc('enqueue_email', {
    queue_name: 'auth_emails',
    payload: {
      message_id: messageId,
      queued_at: new Date().toISOString(),
      to: email,
      from: 'Cor ad Cor <cor@coradcor.org>',
      sender_domain: 'coradcor.org',
      subject,
      html,
      text,
      purpose: 'transactional',
      label: isMagicLink ? 'auth_signup_resend_magiclink' : 'auth_signup_confirmation',
      idempotency_key: `auth-${linkLabel}:${data.user.id}:${messageId}`,
    },
  })

  if (queueError) {
    console.error('Failed to enqueue signup email', {
      code: queueError.code,
      message: queueError.message,
    })
    return json({ error: 'Account was created, but the confirmation email could not be queued.' }, 500)
  }

  await triggerEmailQueue(supabaseUrl, serviceRoleKey)

  return json({ ok: true, userId: data.user.id })
})