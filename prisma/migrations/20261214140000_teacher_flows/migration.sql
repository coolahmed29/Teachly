-- CreateEnum
CREATE TYPE "ProfileStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'IN_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "TeachMode" AS ENUM ('ONLINE', 'ONSITE');

-- CreateEnum
CREATE TYPE "ExperienceBand" AS ENUM ('NEW', 'Y1_2', 'Y3_5', 'Y5_10', 'Y10_PLUS');

-- CreateEnum
CREATE TYPE "TeacherDocKind" AS ENUM ('ID', 'CERTIFICATE', 'DEMO_VIDEO');

-- CreateEnum
CREATE TYPE "ReviewState" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ReviewActionKind" AS ENUM ('START', 'APPROVE', 'REQUEST_CHANGES', 'SUSPEND', 'REINSTATE');

-- CreateEnum
CREATE TYPE "OfferFormat" AS ENUM ('ONE_TO_ONE', 'GROUP');

-- CreateEnum
CREATE TYPE "OfferStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'LIVE', 'REJECTED', 'PAUSED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "LessonKind" AS ENUM ('DEMO', 'LESSON');

-- CreateEnum
CREATE TYPE "LessonStatus" AS ENUM ('REQUESTED', 'RESCHEDULE_PROPOSED', 'SCHEDULED', 'AWAITING_REPORT', 'COMPLETED', 'STUDENT_ABSENT_REVIEW', 'TEACHER_ABSENT', 'CANCELLED');

-- CreateEnum
CREATE TYPE "Attendance" AS ENUM ('HELD', 'STUDENT_ABSENT', 'TEACHER_ABSENT');

-- CreateEnum
CREATE TYPE "JournalKind" AS ENUM ('LESSON_HELD', 'PAYOUT_PAID', 'PAYOUT_REVERSAL', 'ADJUSTMENT');

-- CreateEnum
CREATE TYPE "LedgerAccount" AS ENUM ('STUDENT_PREPAID', 'TEACHER_AVAILABLE', 'TEACHER_PAID_OUT', 'PLATFORM_COMMISSION');

-- CreateEnum
CREATE TYPE "PayoutStatus" AS ENUM ('REQUESTED', 'PAID', 'REJECTED', 'CANCELLED');

-- AlterTable
ALTER TABLE "account" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "education_systems" ADD COLUMN     "sort" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "session" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "subjects" ADD COLUMN     "active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "has_test" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "verification" ALTER COLUMN "id" DROP DEFAULT;

-- CreateTable
CREATE TABLE "teacher_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "status" "ProfileStatus" NOT NULL DEFAULT 'DRAFT',
    "headline" TEXT,
    "about" TEXT,
    "photo_file_id" UUID,
    "country" CHAR(2),
    "city" TEXT,
    "timezone" TEXT NOT NULL,
    "languages" TEXT[],
    "teach_modes" "TeachMode"[],
    "years_experience" "ExperienceBand",
    "highest_degree" TEXT,
    "institute" TEXT,
    "is_fresh" BOOLEAN NOT NULL DEFAULT false,
    "completeness" INTEGER NOT NULL DEFAULT 0,
    "commission_ack_at" TIMESTAMP(3) NOT NULL,
    "submitted_at" TIMESTAMP(3),
    "approved_at" TIMESTAMP(3),
    "approved_by" UUID,
    "suspended_reason" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "teacher_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "teacher_subjects" (
    "teacher_id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,

    CONSTRAINT "teacher_subjects_pkey" PRIMARY KEY ("teacher_id","subject_id")
);

-- CreateTable
CREATE TABLE "teacher_levels" (
    "teacher_id" UUID NOT NULL,
    "level_id" UUID NOT NULL,

    CONSTRAINT "teacher_levels_pkey" PRIMARY KEY ("teacher_id","level_id")
);

-- CreateTable
CREATE TABLE "teacher_education_systems" (
    "teacher_id" UUID NOT NULL,
    "system_id" UUID NOT NULL,

    CONSTRAINT "teacher_education_systems_pkey" PRIMARY KEY ("teacher_id","system_id")
);

-- CreateTable
CREATE TABLE "teacher_documents" (
    "id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "profile_id" UUID NOT NULL,
    "kind" "TeacherDocKind" NOT NULL,
    "file_id" UUID NOT NULL,
    "status" "ReviewState" NOT NULL DEFAULT 'PENDING',
    "reject_reason" TEXT,
    "reviewed_by" UUID,
    "reviewed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "teacher_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subject_tests" (
    "id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "question_count" INTEGER NOT NULL DEFAULT 20,
    "duration_min" INTEGER NOT NULL DEFAULT 30,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "subject_tests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_questions" (
    "id" UUID NOT NULL,
    "test_id" UUID NOT NULL,
    "prompt" TEXT NOT NULL,
    "options" JSONB NOT NULL,
    "correct_index" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "test_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_attempts" (
    "id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "test_id" UUID NOT NULL,
    "attempt_no" INTEGER NOT NULL,
    "question_ids" TEXT[],
    "answers" JSONB,
    "started_at" TIMESTAMP(3) NOT NULL,
    "deadline_at" TIMESTAMP(3) NOT NULL,
    "submitted_at" TIMESTAMP(3),
    "score_pct" INTEGER,
    "passed" BOOLEAN,

    CONSTRAINT "test_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "review_actions" (
    "id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "reviewer_id" UUID NOT NULL,
    "action" "ReviewActionKind" NOT NULL,
    "items" JSONB,
    "reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "review_actions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "offers" (
    "id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "subject_id" UUID NOT NULL,
    "level_id" UUID NOT NULL,
    "format" "OfferFormat" NOT NULL,
    "mode" "TeachMode" NOT NULL,
    "price_cents" INTEGER NOT NULL,
    "group_discount_pct" INTEGER,
    "group_max" INTEGER,
    "description" TEXT,
    "demo_video_file_id" UUID,
    "status" "OfferStatus" NOT NULL DEFAULT 'DRAFT',
    "reject_reason" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "offers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "offer_price_history" (
    "id" UUID NOT NULL,
    "offer_id" UUID NOT NULL,
    "old_price_cents" INTEGER,
    "new_price_cents" INTEGER NOT NULL,
    "old_discount_pct" INTEGER,
    "new_discount_pct" INTEGER,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "offer_price_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "availability_rules" (
    "id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "weekday" INTEGER NOT NULL,
    "start_min" INTEGER NOT NULL,
    "end_min" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "availability_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "time_off" (
    "id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "starts_at" TIMESTAMP(3) NOT NULL,
    "ends_at" TIMESTAMP(3) NOT NULL,
    "reason" TEXT,

    CONSTRAINT "time_off_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lessons" (
    "id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "offer_id" UUID NOT NULL,
    "booking_id" UUID,
    "kind" "LessonKind" NOT NULL,
    "format" "OfferFormat" NOT NULL,
    "starts_at" TIMESTAMP(3) NOT NULL,
    "ends_at" TIMESTAMP(3) NOT NULL,
    "proposed_starts_at" TIMESTAMP(3),
    "status" "LessonStatus" NOT NULL DEFAULT 'REQUESTED',
    "price_cents" INTEGER NOT NULL,
    "commission_rate_snapshot" DECIMAL(5,2) NOT NULL,
    "meet_event_id" TEXT,
    "meet_url" TEXT,
    "report_due_at" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lessons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lesson_reports" (
    "id" UUID NOT NULL,
    "lesson_id" UUID NOT NULL,
    "attendance" "Attendance" NOT NULL,
    "notes" TEXT,
    "progress" JSONB NOT NULL,
    "homework_title" TEXT,
    "homework_due_at" TIMESTAMP(3),
    "submitted_by" UUID NOT NULL,
    "submitted_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lesson_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journals" (
    "id" UUID NOT NULL,
    "kind" "JournalKind" NOT NULL,
    "source_key" TEXT NOT NULL,
    "memo" TEXT,
    "created_by" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "journals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ledger_lines" (
    "id" UUID NOT NULL,
    "journal_id" UUID NOT NULL,
    "account" "LedgerAccount" NOT NULL,
    "teacher_id" UUID,
    "amount_cents" INTEGER NOT NULL,

    CONSTRAINT "ledger_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payout_accounts" (
    "id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "holder_name" TEXT NOT NULL,
    "bank_name" TEXT NOT NULL,
    "country" CHAR(2) NOT NULL,
    "account_last4" TEXT NOT NULL,
    "account_enc" TEXT NOT NULL,
    "swift" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payout_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payout_counter" (
    "id" INTEGER NOT NULL,
    "value" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "payout_counter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payouts" (
    "id" UUID NOT NULL,
    "payout_no" TEXT NOT NULL,
    "teacher_id" UUID NOT NULL,
    "amount_cents" INTEGER NOT NULL,
    "status" "PayoutStatus" NOT NULL DEFAULT 'REQUESTED',
    "requested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_by" UUID,
    "processed_at" TIMESTAMP(3),
    "reference" TEXT,
    "reject_reason" TEXT,
    "journal_id" UUID,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "payouts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "teacher_profiles_user_id_key" ON "teacher_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "teacher_profiles_slug_key" ON "teacher_profiles"("slug");

-- CreateIndex
CREATE INDEX "teacher_profiles_status_idx" ON "teacher_profiles"("status");

-- CreateIndex
CREATE INDEX "teacher_documents_teacher_id_kind_idx" ON "teacher_documents"("teacher_id", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "subject_tests_subject_id_key" ON "subject_tests"("subject_id");

-- CreateIndex
CREATE INDEX "test_attempts_teacher_id_test_id_idx" ON "test_attempts"("teacher_id", "test_id");

-- CreateIndex
CREATE INDEX "review_actions_teacher_id_created_at_idx" ON "review_actions"("teacher_id", "created_at");

-- CreateIndex
CREATE INDEX "offers_teacher_id_status_idx" ON "offers"("teacher_id", "status");

-- CreateIndex
CREATE INDEX "offers_subject_id_status_idx" ON "offers"("subject_id", "status");

-- CreateIndex
CREATE INDEX "offer_price_history_offer_id_created_at_idx" ON "offer_price_history"("offer_id", "created_at");

-- CreateIndex
CREATE INDEX "availability_rules_teacher_id_idx" ON "availability_rules"("teacher_id");

-- CreateIndex
CREATE INDEX "time_off_teacher_id_starts_at_idx" ON "time_off"("teacher_id", "starts_at");

-- CreateIndex
CREATE INDEX "lessons_teacher_id_starts_at_idx" ON "lessons"("teacher_id", "starts_at");

-- CreateIndex
CREATE INDEX "lessons_status_report_due_at_idx" ON "lessons"("status", "report_due_at");

-- CreateIndex
CREATE UNIQUE INDEX "lesson_reports_lesson_id_key" ON "lesson_reports"("lesson_id");

-- CreateIndex
CREATE UNIQUE INDEX "journals_source_key_key" ON "journals"("source_key");

-- CreateIndex
CREATE INDEX "ledger_lines_teacher_id_account_idx" ON "ledger_lines"("teacher_id", "account");

-- CreateIndex
CREATE UNIQUE INDEX "payout_accounts_teacher_id_key" ON "payout_accounts"("teacher_id");

-- CreateIndex
CREATE UNIQUE INDEX "payouts_payout_no_key" ON "payouts"("payout_no");

-- CreateIndex
CREATE UNIQUE INDEX "payouts_journal_id_key" ON "payouts"("journal_id");

-- CreateIndex
CREATE INDEX "payouts_teacher_id_status_idx" ON "payouts"("teacher_id", "status");

-- AddForeignKey
ALTER TABLE "teacher_profiles" ADD CONSTRAINT "teacher_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_profiles" ADD CONSTRAINT "teacher_profiles_photo_file_id_fkey" FOREIGN KEY ("photo_file_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_subjects" ADD CONSTRAINT "teacher_subjects_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teacher_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_subjects" ADD CONSTRAINT "teacher_subjects_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_levels" ADD CONSTRAINT "teacher_levels_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teacher_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_levels" ADD CONSTRAINT "teacher_levels_level_id_fkey" FOREIGN KEY ("level_id") REFERENCES "levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_education_systems" ADD CONSTRAINT "teacher_education_systems_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teacher_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_education_systems" ADD CONSTRAINT "teacher_education_systems_system_id_fkey" FOREIGN KEY ("system_id") REFERENCES "education_systems"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_documents" ADD CONSTRAINT "teacher_documents_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_documents" ADD CONSTRAINT "teacher_documents_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "teacher_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_documents" ADD CONSTRAINT "teacher_documents_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_documents" ADD CONSTRAINT "teacher_documents_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subject_tests" ADD CONSTRAINT "subject_tests_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_questions" ADD CONSTRAINT "test_questions_test_id_fkey" FOREIGN KEY ("test_id") REFERENCES "subject_tests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_attempts" ADD CONSTRAINT "test_attempts_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_attempts" ADD CONSTRAINT "test_attempts_test_id_fkey" FOREIGN KEY ("test_id") REFERENCES "subject_tests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_actions" ADD CONSTRAINT "review_actions_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teacher_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_actions" ADD CONSTRAINT "review_actions_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offers" ADD CONSTRAINT "offers_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offers" ADD CONSTRAINT "offers_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offers" ADD CONSTRAINT "offers_level_id_fkey" FOREIGN KEY ("level_id") REFERENCES "levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offers" ADD CONSTRAINT "offers_demo_video_file_id_fkey" FOREIGN KEY ("demo_video_file_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offer_price_history" ADD CONSTRAINT "offer_price_history_offer_id_fkey" FOREIGN KEY ("offer_id") REFERENCES "offers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offer_price_history" ADD CONSTRAINT "offer_price_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availability_rules" ADD CONSTRAINT "availability_rules_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "time_off" ADD CONSTRAINT "time_off_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_offer_id_fkey" FOREIGN KEY ("offer_id") REFERENCES "offers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lesson_reports" ADD CONSTRAINT "lesson_reports_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "lessons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lesson_reports" ADD CONSTRAINT "lesson_reports_submitted_by_fkey" FOREIGN KEY ("submitted_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journals" ADD CONSTRAINT "journals_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_lines" ADD CONSTRAINT "ledger_lines_journal_id_fkey" FOREIGN KEY ("journal_id") REFERENCES "journals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout_accounts" ADD CONSTRAINT "payout_accounts_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_processed_by_fkey" FOREIGN KEY ("processed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_journal_id_fkey" FOREIGN KEY ("journal_id") REFERENCES "journals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "offers" ADD CONSTRAINT "offers_price_cents_check" CHECK (price_cents >= 500 AND price_cents <= 20000);
ALTER TABLE "offers" ADD CONSTRAINT "offers_group_fields_check" CHECK (
  (format = 'GROUP' AND group_discount_pct IS NOT NULL AND group_max IS NOT NULL)
  OR (format = 'ONE_TO_ONE' AND group_discount_pct IS NULL AND group_max IS NULL)
);
ALTER TABLE "offers" ADD CONSTRAINT "offers_group_discount_check" CHECK (group_discount_pct IS NULL OR (group_discount_pct >= 0 AND group_discount_pct <= 50));
ALTER TABLE "offers" ADD CONSTRAINT "offers_group_max_check" CHECK (group_max IS NULL OR (group_max >= 2 AND group_max <= 4));
ALTER TABLE "availability_rules" ADD CONSTRAINT "availability_rules_window_check" CHECK (
  end_min > start_min AND start_min >= 0 AND end_min <= 1440 AND start_min % 60 = 0 AND end_min % 60 = 0
);
ALTER TABLE "availability_rules" ADD CONSTRAINT "availability_rules_weekday_check" CHECK (weekday >= 0 AND weekday <= 6);
ALTER TABLE "time_off" ADD CONSTRAINT "time_off_range_check" CHECK (ends_at > starts_at);
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_range_check" CHECK (ends_at > starts_at);
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_demo_price_check" CHECK ((kind = 'DEMO' AND price_cents = 0) OR (kind = 'LESSON' AND price_cents >= 0));
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_amount_check" CHECK (amount_cents > 0);
ALTER TABLE "teacher_profiles" ADD CONSTRAINT "teacher_profiles_completeness_check" CHECK (completeness >= 0 AND completeness <= 100);
ALTER TABLE "test_attempts" ADD CONSTRAINT "test_attempts_attempt_no_check" CHECK (attempt_no IN (1, 2));

INSERT INTO "payout_counter" ("id", "value") VALUES (1, 0);

CREATE OR REPLACE FUNCTION enforce_journal_balance()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  ids uuid[] := ARRAY[]::uuid[];
  jid uuid;
  total integer;
BEGIN
  IF TG_OP = 'INSERT' THEN
    ids := ARRAY[NEW.journal_id];
  ELSIF TG_OP = 'DELETE' THEN
    ids := ARRAY[OLD.journal_id];
  ELSIF NEW.journal_id IS NOT DISTINCT FROM OLD.journal_id THEN
    ids := ARRAY[NEW.journal_id];
  ELSE
    ids := ARRAY[NEW.journal_id, OLD.journal_id];
  END IF;
  FOREACH jid IN ARRAY ids
  LOOP
    IF jid IS NULL THEN
      CONTINUE;
    END IF;
    SELECT COALESCE(SUM(amount_cents), 0) INTO total FROM ledger_lines WHERE journal_id = jid;
    IF total <> 0 THEN
      RAISE EXCEPTION 'journal % is not balanced', jid;
    END IF;
  END LOOP;
  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER ledger_lines_balance_trg
AFTER INSERT OR UPDATE OR DELETE ON ledger_lines
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION enforce_journal_balance();

CREATE OR REPLACE FUNCTION lesson_report_held_completed()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  lesson_status "LessonStatus";
BEGIN
  IF NEW.attendance = 'HELD' THEN
    SELECT status INTO lesson_status FROM lessons WHERE id = NEW.lesson_id;
    IF lesson_status IS DISTINCT FROM 'COMPLETED' THEN
      RAISE EXCEPTION 'HELD report requires lesson COMPLETED';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER lesson_reports_held_completed
BEFORE INSERT OR UPDATE OF attendance, lesson_id ON lesson_reports
FOR EACH ROW
EXECUTE FUNCTION lesson_report_held_completed();
