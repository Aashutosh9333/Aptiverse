import type { NextFunction, Request, Response } from "express";

// Wraps an async route handler so rejections reach the central error
// handler instead of hanging or crashing the process.
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    fn(req, res, next).catch(next);
  };
}
