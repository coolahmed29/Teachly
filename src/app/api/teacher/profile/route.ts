/** Read and update the signed-in teacher's profile. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { readProfile, updateProfile } from "@/features/teacher/profileService";
import { profilePatchSchema } from "@/features/teacher/schema";

export const GET = withAuth(async ({ user }) => ok(await readProfile(user!.id)), { perm: "teacher_profile.view" });

export const PATCH = withAuth(
  async ({ user, body, ip }) => ok(await updateProfile(user!.id, body, ip)),
  { perm: "teacher_profile.edit", body: profilePatchSchema },
);
