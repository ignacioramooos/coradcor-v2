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
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? req.headers.get('apikey')?.trim()

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Missing Supabase auth configuration')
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

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  if (body.resend === true) {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: redirectTo },
    })

    if (error) {
      console.error('Failed to resend confirmation email', {
        status: error.status,
        code: error.code,
        message: error.message,
      })
      return json({ error: error.message || 'Could not resend confirmation email.' }, error.status ?? 400)
    }

    return json({ ok: true })
  }

  const metadata = buildMetadata(role, body.metadata ?? {})
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: metadata,
      emailRedirectTo: redirectTo,
    },
  })

  if (error) {
    console.error('Failed to sign up user', {
      status: error.status,
      code: error.code,
      message: error.message,
    })
    return json({ error: error.message || 'Could not create account.' }, error.status ?? 400)
  }

  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return json({ error: 'User already registered' }, 422)
  }

  return json({ ok: true, userId: data.user?.id ?? null })
})
