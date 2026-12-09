import { clearSessionCookie } from "@/lib/auth";
import { API_MESSAGES } from "@/lib/config/apiConfig";
import { ApiResponse } from "@/lib/core/apiResponse";
import { withApiHandler } from "@/lib/core/withApiHandler";

export const POST = withApiHandler(async () => {
  await clearSessionCookie();
  return ApiResponse.success(null, {
    message: API_MESSAGES.LOGOUT_SUCCESS,
  });
});
