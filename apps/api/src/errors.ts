import type { NextFunction, Request, Response } from "express";
import type { ApiErrorCode } from "@money-memory/shared";

/** An error that maps to a stable JSON error code. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: ApiErrorCode,
  ) {
    super(code);
    this.name = "ApiError";
  }
}

export function sendError(res: Response, status: number, code: ApiErrorCode): void {
  res.status(status).json({ error: code });
}

/** Wraps an async route handler so rejections reach the error handler. */
export function asyncHandler(
  fn: (req: Request, res: Response) => Promise<void>,
): (req: Request, res: Response, next: NextFunction) => void {
  return (req, res, next) => {
    fn(req, res).catch(next);
  };
}

/** Logs only the error name and route; never the message, body, email, code or token. */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (res.headersSent) return;
  if (err instanceof ApiError) {
    sendError(res, err.status, err.code);
    return;
  }
  const status =
    typeof err === "object" && err !== null && "status" in err && err.status === 400 ? 400 : 500;
  if (status === 400) {
    // Malformed JSON or oversized body from express.json().
    sendError(res, 400, "invalid_request");
    return;
  }
  const name = err instanceof Error ? err.name : "unknown";
  console.error(JSON.stringify({ msg: "error", name, route: req.path }));
  sendError(res, 500, "internal_error");
}
