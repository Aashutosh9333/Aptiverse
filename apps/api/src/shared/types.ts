// Express request augmentation: requestId is set by
// middleware/request-context.ts on every request; user is attached by
// middleware/auth.ts (identity comes only from the Better Auth session).

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role?: string | null;
  banned?: boolean | null;
  banExpires?: Date | string | null;
  isAnonymous?: boolean | null;
  image?: string | null;
  emailVerified?: boolean | null;
  [key: string]: unknown;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      requestId: string;
      user?: SessionUser;
    }
  }
}

export {};
