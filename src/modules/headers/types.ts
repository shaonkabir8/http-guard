export type ReferrerPolicyValue =
  | "no-referrer"
  | "no-referrer-when-downgrade"
  | "origin"
  | "origin-when-cross-origin"
  | "same-origin"
  | "strict-origin"
  | "strict-origin-when-cross-origin"
  | "unsafe-url";

export interface HstsOptions {
  /** Seconds. Defaults to 15552000 (180 days). */
  maxAge?: number | undefined;
  includeSubDomains?: boolean | undefined;
  /** Requires includeSubDomains and maxAge >= 31536000. */
  preload?: boolean | undefined;
}

export interface CspOptions {
  /** camelCase or kebab-case directive names mapped to source lists. An empty list emits a flag directive. */
  directives?: Readonly<Record<string, readonly string[]>> | undefined;
  /** Merge custom directives over the conservative defaults (default true). */
  useDefaults?: boolean | undefined;
  reportOnly?: boolean | undefined;
}

export interface HeadersOptions {
  /** Disabled by default. `true` applies the conservative default policy. */
  contentSecurityPolicy?: boolean | CspOptions | undefined;
  /** Opt-in. Only enable when the service is served exclusively over HTTPS. */
  strictTransportSecurity?: boolean | HstsOptions | undefined;
  xContentTypeOptions?: boolean | undefined;
  xFrameOptions?: "DENY" | "SAMEORIGIN" | false | undefined;
  referrerPolicy?: ReferrerPolicyValue | false | undefined;
  /** Disabled by default because it blocks cross-origin embedding of this resource. */
  crossOriginResourcePolicy?: "same-origin" | "same-site" | "cross-origin" | false | undefined;
  /** Disabled by default because it can break cross-origin popup flows. */
  crossOriginOpenerPolicy?: "same-origin" | "same-origin-allow-popups" | "unsafe-none" | false | undefined;
}
