import type { Request as ExpressRequest, RequestHandler as ExpressRequestHandler } from "express";
import type { Middleware, NextFunction, RequestLike } from "./types.js";

/**
 * The single place where internal middleware is exposed as an Express handler.
 * The structural types are compatible with Express's Request/Response at runtime.
 */
export function asExpressHandler(middleware: Middleware): ExpressRequestHandler {
  return middleware as unknown as ExpressRequestHandler;
}

/** Lets user callbacks (keyGenerator, skip, origin test) receive the Express request type. */
export function toExpressRequest(req: RequestLike): ExpressRequest {
  return req as unknown as ExpressRequest;
}

/**
 * Runs middleware sequentially. Each middleware may call next() exactly once; a second call
 * throws. Synchronous errors are forwarded to the outer next(err) rather than swallowed.
 */
export function compose(stack: readonly Middleware[]): Middleware {
  if (stack.length === 0) return (_req, _res, next) => next();

  return (req, res, done) => {
    let index = 0;

    const dispatch = (err?: unknown): void => {
      if (err !== undefined) {
        done(err);
        return;
      }
      const middleware = stack[index];
      index += 1;
      if (middleware === undefined) {
        done();
        return;
      }

      let called = false;
      const next: NextFunction = (nextErr) => {
        if (called) throw new Error("[http-guard] middleware called next() more than once");
        called = true;
        dispatch(nextErr);
      };

      try {
        middleware(req, res, next);
      } catch (error) {
        if (called) throw error;
        done(error);
      }
    };

    dispatch();
  };
}
