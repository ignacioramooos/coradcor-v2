import { supabase } from "@/integrations/supabase/client";
import { getAuthRedirectUrl } from "@/lib/oauth";

type SignupRole = "seeker" | "listener";

type EmailSignupInput = {
  email: string;
  password: string;
  role: SignupRole;
  metadata?: Record<string, unknown>;
  captchaToken?: string | null;
  resend?: boolean;
};

export const requestEmailSignup = async ({
  email,
  password,
  role,
  metadata = {},
  captchaToken = null,
  resend = false,
}: EmailSignupInput) => {
  const { data, error } = await supabase.functions.invoke("signup-email", {
    body: {
      email,
      password,
      role,
      metadata,
      captchaToken,
      redirectTo: getAuthRedirectUrl(),
      resend,
    },
  });

  if (error) throw error;
  if (data?.error) throw new Error(data.error);

  return data;
};