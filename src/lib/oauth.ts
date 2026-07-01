export const AUTH_CALLBACK_PATH = "/auth/callback";
export const OAUTH_INTENT_ROLE_KEY = "coradcor.oauth.intentRole";

export const getAuthRedirectUrl = () => `${window.location.origin}${AUTH_CALLBACK_PATH}`;

export const getOAuthErrorFromUrl = (href = window.location.href) => {
  const url = new URL(href);
  const hashParams = new URLSearchParams(url.hash.replace(/^#/, ""));

  return (
    url.searchParams.get("error_description") ||
    url.searchParams.get("error") ||
    hashParams.get("error_description") ||
    hashParams.get("error")
  );
};
