/** Settings update payload, including the optimistic version. */
import { z } from "zod";

export const settingsPatchSchema = z.object({
  version: z.number().int(),
  commissionRate: z.number().min(0).max(100),
  demoMinutes: z.number().int().positive(),
  lessonMinutes: z.number().int().positive(),
  lessonExpiryDays: z.number().int().positive(),
  bookingNoticeHours: z.number().int().positive(),
  reportDeadlineHours: z.number().int().positive(),
  groupMaxStudents: z.number().int().positive(),
  groupDiscountDefaultPct: z.number().int().min(0).max(100),
  payoutMinCents: z.number().int().nonnegative(),
  payoutScheduleText: z.string().nullable(),
  teacherTestPassPct: z.number().int().min(0).max(100),
  currency: z.string().length(3),
});

export type SettingsPatch = z.infer<typeof settingsPatchSchema>;
