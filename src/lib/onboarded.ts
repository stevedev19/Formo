export const ONBOARDED_COOKIE = "formo_onboarded";

/** Remembers that the introduction was finished or skipped. Holds no personal data. */
export function rememberOnboarded() {
  document.cookie = `${ONBOARDED_COOKIE}=1; path=/; max-age=31536000; samesite=lax`;
}
