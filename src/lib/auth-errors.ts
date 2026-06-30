type AuthErrorLike = {
  message?: string;
  status?: number;
  code?: string;
};

const norm = (e: AuthErrorLike | null | undefined) => (e?.message ?? "").toLowerCase();

/** Friendly mapping for sign-in errors. */
export const formatLoginError = (error: AuthErrorLike | null | undefined) => {
  const n = norm(error);
  if (!error) return "";
  if (n.includes("invalid login") || n.includes("invalid credentials") || error.code === "invalid_credentials") {
    return "That email and password don’t match. Try again, or reset your password.";
  }
  if (n.includes("email not confirmed") || n.includes("not confirmed")) {
    return "Please confirm your email first. Check your inbox for the link we sent.";
  }
  if (n.includes("too many requests") || error.status === 429) {
    return "Too many attempts. Take a breath and try again in a minute.";
  }
  if (n.includes("network") || n.includes("fetch")) {
    return "Network hiccup. Check your connection and try again.";
  }
  return error.message || "We couldn’t sign you in. Please try again.";
};

export const formatSignupError = (error: AuthErrorLike | null | undefined) => {
  const n = norm(error);
  if (!error) return "";
  if (n.includes("already registered") || n.includes("already been registered") || n.includes("user already") || error.code === "user_already_exists") {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (n.includes("password") && (n.includes("short") || n.includes("at least"))) {
    return "Password is too short. Use at least 6 characters.";
  }
  if (n.includes("valid email") || n.includes("invalid email")) {
    return "That email doesn’t look right. Please check and try again.";
  }
  if (
    error.status === 500 ||
    n.includes("sending confirmation email") ||
    n.includes("confirmation email") ||
    n.includes("email provider")
  ) {
    return "We couldn’t send the confirmation email right now. Try again soon, or continue with Google.";
  }
  if (n.includes("too many requests") || error.status === 429) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  return error.message || "We couldn’t create your account. Please try again.";
};

export const formatResetError = (error: AuthErrorLike | null | undefined) => {
  const n = norm(error);
  if (!error) return "";
  if (n.includes("too many requests") || error.status === 429) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (n.includes("valid email") || n.includes("invalid email")) {
    return "That email doesn’t look right. Please check and try again.";
  }
  if (n.includes("same password") || n.includes("should be different")) {
    return "Choose a new password that’s different from your old one.";
  }
  return error.message || "Something went wrong. Please try again.";
};
