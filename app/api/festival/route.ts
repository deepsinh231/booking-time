import { FESTIVAL_NAME } from "@/lib/config/festivalConfig";
import { ApiResponse } from "@/lib/core/apiResponse";
import { withApiHandler } from "@/lib/core/withApiHandler";
import {
  getAllowAllDaysAfterStart,
  getFestivalPricing,
  getFestivalSchedule,
} from "@/lib/festivalService";

export const GET = withApiHandler(async () => {
  const [schedule, pricing, allowAllDaysAfterStart] = await Promise.all([
    getFestivalSchedule(),
    getFestivalPricing(),
    getAllowAllDaysAfterStart(),
  ]);

  return ApiResponse.success({
    festivalName: FESTIVAL_NAME,
    todayDate: schedule.todayDate,
    dates: schedule.days,
    pricing,
    allowAllDaysAfterStart,
  });
});
