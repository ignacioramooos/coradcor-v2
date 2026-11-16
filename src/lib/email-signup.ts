import { supabase } from "@/integrations/supabase/client";
import { getAuthRedirectUrl } from "@/lib/oauth";
import { getStoredRef } from "@/lib/referral";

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
  const storedRef = getStoredRef();
  const enrichedMetadata = storedRef
    ? { referred_by_code: storedRef, ...metadata }
    : metadata;

  const { data, error } = await supabase.functions.invoke("signup-email", {
    body: {
      email,
      password,
      role,
      metadata: enrichedMetadata,
      captchaToken,
      redirectTo: getAuthRedirectUrl(),
      resend,
    },
  });

  if (error) throw error;
  if (data?.error) throw new Error(data.error);

  return data;
};