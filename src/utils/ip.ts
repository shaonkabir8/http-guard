import type { RequestLike } from "../core/types.js";

/**
 * Returns the client address as determined by Express (`req.ip`, which honours the
 * app's `trust proxy` setting) or the raw socket address. X-Forwarded-For is never read here.
 */
export function getClientAddress(req: RequestLike): string | undefined {
  const ip = req.ip;
  if (typeof ip === "string" && ip.length > 0) return ip;
  const remote = req.socket?.remoteAddress;
  if (typeof remote === "string" && remote.length > 0) return remote;
  return undefined;
}
