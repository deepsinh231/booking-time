import { ApiResponse } from "@/lib/core/apiResponse";
import { withApiHandler } from "@/lib/core/withApiHandler";
import { prisma } from "@/lib/prisma";

export const GET = withApiHandler(async () => {
  await prisma.$queryRaw`SELECT 1`;
  return ApiResponse.success(
    {
      status: "ok",
      database: "connected",
    },
    { message: "Service is healthy." }
  );
});
