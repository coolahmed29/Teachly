/** Profile completeness score and the items still missing. */

export type CompletenessProfile = {
  photoFileId?: string | null;
  headline?: string | null;
  about?: string | null;
  country?: string | null;
  city?: string | null;
  timezone?: string | null;
  languages?: string[] | null;
  highestDegree?: string | null;
  isFresh?: boolean;
};

export type CompletenessCounts = {
  subjects: number;
  levels: number;
  hasId: boolean;
  hasDemoVideo: boolean;
};

const WEIGHTS = {
  photo: 15,
  headline: 10,
  about: 15,
  location: 10,
  languages: 5,
  teaching: 15,
  qualification: 10,
  idDocument: 10,
  demoVideo: 10,
} as const;

function filled(value?: string | null) {
  return Boolean(value && value.trim().length > 0);
}

export function calcCompleteness(profile: CompletenessProfile, counts: CompletenessCounts) {
  const checks: { key: keyof typeof WEIGHTS; ok: boolean }[] = [
    { key: "photo", ok: filled(profile.photoFileId) },
    { key: "headline", ok: filled(profile.headline) },
    { key: "about", ok: (profile.about?.trim().length ?? 0) >= 100 },
    { key: "location", ok: filled(profile.country) && filled(profile.city) && filled(profile.timezone) },
    { key: "languages", ok: (profile.languages?.length ?? 0) >= 1 },
    { key: "teaching", ok: counts.subjects >= 1 && counts.levels >= 1 },
    { key: "qualification", ok: filled(profile.highestDegree) || profile.isFresh === true },
    { key: "idDocument", ok: counts.hasId },
    { key: "demoVideo", ok: counts.hasDemoVideo },
  ];
  const missing = checks.filter((item) => !item.ok).map((item) => item.key);
  const score = checks.reduce((sum, item) => sum + (item.ok ? WEIGHTS[item.key] : 0), 0);
  return { score, missing };
}
