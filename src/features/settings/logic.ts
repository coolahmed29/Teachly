/** Plain snapshot of a settings row so a no-op patch can be detected. */
export type SettingsSnapshot = {
  commissionRate: number;
  demoMinutes: number;
  lessonMinutes: number;
  lessonExpiryDays: number;
  bookingNoticeHours: number;
  reportDeadlineHours: number;
  groupMaxStudents: number;
  groupDiscountDefaultPct: number;
  payoutMinCents: number;
  payoutScheduleText: string | null;
  teacherTestPassPct: number;
  currency: string;
};

type SettingsSource = Omit<SettingsSnapshot, "commissionRate"> & {
  commissionRate: { toString(): string } | number;
};

export function settingsSnapshot(row: SettingsSource): SettingsSnapshot {
  return {
    commissionRate: Number(row.commissionRate.toString()),
    demoMinutes: row.demoMinutes,
    lessonMinutes: row.lessonMinutes,
    lessonExpiryDays: row.lessonExpiryDays,
    bookingNoticeHours: row.bookingNoticeHours,
    reportDeadlineHours: row.reportDeadlineHours,
    groupMaxStudents: row.groupMaxStudents,
    groupDiscountDefaultPct: row.groupDiscountDefaultPct,
    payoutMinCents: row.payoutMinCents,
    payoutScheduleText: row.payoutScheduleText,
    teacherTestPassPct: row.teacherTestPassPct,
    currency: row.currency,
  };
}
