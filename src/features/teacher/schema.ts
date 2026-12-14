/** Input shapes for teacher registration, onboarding, and review. */
import { z } from "zod";

export const registerTeacherSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  country: z.string().regex(/^[A-Z]{2}$/),
  timezone: z.string().trim().min(1).max(64),
  acceptPolicies: z.boolean(),
  acknowledgeCommission: z.boolean(),
});
export type RegisterTeacherInput = z.infer<typeof registerTeacherSchema>;

export const profilePatchSchema = z.object({
  version: z.number().int(),
  headline: z.string().trim().min(10).max(120).optional(),
  about: z.string().trim().min(100).max(2000).optional(),
  photoFileId: z.string().uuid().nullable().optional(),
  country: z.string().regex(/^[A-Z]{2}$/).optional(),
  city: z.string().trim().min(1).max(80).optional(),
  timezone: z.string().trim().min(1).max(64).optional(),
  languages: z.array(z.string().regex(/^[a-z]{2}$/)).min(1).max(8).optional(),
});
export type ProfilePatch = z.infer<typeof profilePatchSchema>;

export const qualificationsSchema = z
  .object({
    version: z.number().int(),
    subjectIds: z.array(z.string().uuid()).min(1).max(8),
    levelIds: z.array(z.string().uuid()).min(1).max(8),
    systemIds: z.array(z.string().uuid()).max(6),
    teachModes: z.array(z.enum(["ONLINE", "ONSITE"])).min(1),
    yearsExperience: z.enum(["NEW", "Y1_2", "Y3_5", "Y5_10", "Y10_PLUS"]),
    highestDegree: z.string().trim().min(2).max(120).nullable().optional(),
    institute: z.string().trim().min(2).max(160).nullable().optional(),
    isFresh: z.boolean(),
  })
  .superRefine((value, ctx) => {
    if (value.isFresh) return;
    if (!value.highestDegree) ctx.addIssue({ code: "custom", path: ["highestDegree"], message: "Add a degree or mark yourself as a fresh teacher." });
    if (!value.institute) ctx.addIssue({ code: "custom", path: ["institute"], message: "Add the institute." });
  });
export type QualificationsInput = z.infer<typeof qualificationsSchema>;

export const createDocumentSchema = z.union([
  z.object({
    kind: z.enum(["ID", "CERTIFICATE", "DEMO_VIDEO"]),
    fileId: z.string().uuid(),
  }),
  z.object({
    kind: z.enum(["ID", "CERTIFICATE", "DEMO_VIDEO"]),
    mime: z.string().min(1),
    size: z.number().int().positive(),
  }),
]);
export type CreateDocumentInput = z.infer<typeof createDocumentSchema>;

export const submitTestSchema = z.object({
  answers: z.array(z.number().int().min(0).max(3)),
});

const documentDecision = z.object({
  documentId: z.string().uuid(),
  status: z.enum(["ACCEPTED", "REJECTED"]),
  reason: z.string().trim().min(3).max(300).optional(),
});

export const requestChangesSchema = z.object({
  items: z.array(z.object({ item: z.string().trim().min(1).max(40), note: z.string().trim().min(3).max(300) })).min(1),
  documents: z.array(documentDecision).optional(),
});
export type RequestChangesInput = z.infer<typeof requestChangesSchema>;

export const approveReviewSchema = z.object({
  documents: z.array(documentDecision).optional(),
});

export const suspendSchema = z.object({
  reason: z.string().trim().min(3).max(300),
});

export const versionSchema = z.object({
  version: z.number().int(),
});

export const offerWriteSchema = z.object({
  title: z.string().trim().min(10).max(90),
  subjectId: z.string().uuid(),
  levelId: z.string().uuid(),
  format: z.enum(["ONE_TO_ONE", "GROUP"]),
  mode: z.enum(["ONLINE", "ONSITE"]),
  price: z.string().trim().min(1),
  groupDiscountPct: z.number().int().min(0).max(50).nullable().optional(),
  groupMax: z.number().int().min(2).max(4).nullable().optional(),
  description: z.string().max(2000).nullable().optional(),
  demoVideoFileId: z.string().uuid().nullable().optional(),
});
export type OfferWrite = z.infer<typeof offerWriteSchema>;

export const offerUpdateSchema = offerWriteSchema.extend({ version: z.number().int() });

export const weeklyRulesSchema = z.object({
  rules: z.array(z.object({ weekday: z.number().int().min(0).max(6), startMin: z.number().int(), endMin: z.number().int() })).max(84),
});

export const timeOffSchema = z.object({
  startsAt: z.string().min(1),
  endsAt: z.string().min(1),
  reason: z.string().trim().max(200).nullable().optional(),
});
