type AuthErrorLike = {
  message?: string;
  status?: number;
  code?: string;
};

export const formatSignupError = (error: AuthErrorLike | null | undefined) => {
  const message = error?.message ?? "";
  const normalized = message.toLowerCase();

  if (
    error?.status === 500 ||
    normalized.includes("sending confirmation email") ||
    normalized.includes("confirmation email") ||
    normalized.includes("email provider")
  ) {
    return "We could not send the confirmation email right now. Please try again soon, or sign in with Google while email delivery is being repaired.";
  }

  return message || "We could not create your account. Please try again.";
};
