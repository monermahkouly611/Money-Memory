import { Router } from "express";
import type { MeResponse } from "@money-memory/shared";
import type { AppDeps } from "./app";
import { getUserId, requireAuth } from "./auth/requireAuth";
import { ApiError, asyncHandler } from "./errors";

export function createMeRouter(deps: AppDeps): Router {
  const router = Router();
  router.get(
    "/me",
    requireAuth(deps.prisma, deps.now),
    asyncHandler(async (_req, res) => {
      const user = await deps.prisma.user.findUnique({
        where: { id: getUserId(res) },
        select: { email: true, locale: true },
      });
      if (!user) throw new ApiError(401, "unauthorized");
      const response: MeResponse = { email: user.email, locale: user.locale };
      res.json(response);
    }),
  );
  return router;
}
