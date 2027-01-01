export const RATE_LIMIT_DEFAULT_WINDOW_MS = 60_000;
export const RATE_LIMIT_DEFAULT_LIMIT = 100;
export const RATE_LIMIT_DEFAULT_MAX_KEYS = 10_000;
export const RATE_LIMIT_MAX_KEYS_CEILING = 1_000_000;
export const MAX_TIMER_MS = 2_147_483_647;

export const CORS_DEFAULT_METHODS: readonly string[] = ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE"];
export const CORS_MAX_AGE_CEILING_SECONDS = 86_400;

export const HSTS_DEFAULT_MAX_AGE_SECONDS = 15_552_000;
export const HSTS_PRELOAD_MIN_MAX_AGE_SECONDS = 31_536_000;
export const MAX_HSTS_MAX_AGE_SECONDS = 2_147_483_647;

export const DEFAULT_REFERRER_POLICY = "strict-origin-when-cross-origin";
export const DEFAULT_X_FRAME_OPTIONS = "SAMEORIGIN";
