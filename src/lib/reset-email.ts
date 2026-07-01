import { supabase } from "@/integrations/supabase/client";
import { getAuthRedirectUrl } from "@/lib/oauth";

export const requestPasswordResetEmail = async (email: string) => {
  const { data, error } = await supabase.functions.invoke("reset-email", {
    body: {
      email,
      redirectTo: `${getAuthRedirectUrl()}?type=recovery`,
    },
  });

  if (error) throw error;
  if (data?.error) throw new Error(data.error);

  return data;
};