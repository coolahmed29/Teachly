/** Shapes shared by the teacher desk API and the teacher screens. */

export type TeacherDesk = {
  name: string;
  emailVerified: boolean;
  profile: {
    id: string;
    slug: string;
    status: string;
    headline: string | null;
    about: string | null;
    country: string | null;
    city: string | null;
    timezone: string;
    languages: string[];
    teachModes: string[];
    yearsExperience: string | null;
    highestDegree: string | null;
    institute: string | null;
    isFresh: boolean;
    completeness: number;
    missing: string[];
    version: number;
    submittedAt: string | null;
    approvedAt: string | null;
    suspendedReason: string | null;
    subjectIds: string[];
    levelIds: string[];
    systemIds: string[];
  };
  documents: { id: string; kind: string; status: string; rejectReason: string | null }[];
  changeNotes: { item: string; note: string }[];
  offers: {
    id: string;
    title: string;
    status: string;
    priceCents: number;
    format: string;
    mode: string;
    version: number;
    subjectId: string;
    levelId: string;
    groupDiscountPct: number | null;
    groupMax: number | null;
    description: string | null;
  }[];
  lessons: {
    id: string;
    status: string;
    kind: string;
    format: string;
    startsAt: string;
    endsAt: string;
    proposedStartsAt: string | null;
    meetUrl: string | null;
    priceCents: number;
    commissionRate: number;
    reportDueAt: string | null;
    studentName: string;
    offerTitle: string;
  }[];
  earnings: {
    availableCents: number;
    pendingCents: number;
    requestedCents: number;
    withdrawableCents: number;
    minimumCents: number;
    payoutScheduleText: string | null;
  };
  payoutAccount: {
    holderName: string;
    bankName: string;
    country: string;
    accountLast4: string;
    swift: string | null;
    version: number;
  } | null;
  payouts: {
    id: string;
    payoutNo: string;
    amountCents: number;
    status: string;
    requestedAt: string;
    processedAt: string | null;
    reference: string | null;
    rejectReason: string | null;
  }[];
  catalog: {
    subjects: { id: string; name: string; hasTest: boolean }[];
    levels: { id: string; name: string }[];
    systems: { id: string; name: string }[];
  };
  attempts: { subjectId: string; subjectName: string; passed: boolean; scorePct: number | null }[];
  availability: {
    timezone: string;
    rules: { weekday: number; startMin: number; endMin: number }[];
    timeOff: { id: string; startsAt: string; endsAt: string; reason: string | null }[];
    slots: { start: string; state: string }[];
  };
  notifications: { id: string; title: string; body: string; link: string | null; readAt: string | null }[];
};
