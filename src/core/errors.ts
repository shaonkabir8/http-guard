/**
 * Thrown synchronously when a module factory receives invalid configuration.
 * Raised at construction time (app startup), never per request.
 */
export class ConfigurationError extends Error {
  readonly module: string;
  readonly option: string;

  constructor(module: string, option: string, reason: string) {
    super(`[http-guard] ${module}: invalid option "${option}": ${reason}`);
    this.name = "ConfigurationError";
    this.module = module;
    this.option = option;
  }
}

/**
 * Passed to Express `next(err)` when a custom rateLimit keyGenerator returns an unusable key.
 */
export class InvalidClientKeyError extends Error {
  constructor(reason: string) {
    super(`[http-guard] rateLimit: invalid client key: ${reason}`);
    this.name = "InvalidClientKeyError";
  }
}
