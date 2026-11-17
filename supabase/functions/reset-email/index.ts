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
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? req.headers.get('apikey')?.trim()

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Missing Supabase auth configuration')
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

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
  if (error) {
    console.error('Failed to send recovery email', {
      status: error.status,
      code: error.code,
      message: error.message,
    })
    return json({ error: error.message || 'Could not send reset email.' }, error.status ?? 400)
  }

  return json({ ok: true })
})
