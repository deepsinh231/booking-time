import { getSessionStaff } from "@/lib/auth";
import { ApiResponse } from "@/lib/core/apiResponse";
import { withApiHandler } from "@/lib/core/withApiHandler";

export const GET = withApiHandler(async () => {
  const user = await getSessionStaff();
  return ApiResponse.success({
    authenticated: Boolean(user),
    user,
  });
});
