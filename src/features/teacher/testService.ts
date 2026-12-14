/** Subject tests: two attempts, hidden answers, server deadline. */
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/errors";
import { errors } from "@/lib/messages";
import { assertOwner } from "@/lib/api/handler";
import { now } from "@/lib/time";
import { requireVerifiedTeacher } from "@/features/teacher/context";

function draw<T>(items: T[], count: number) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    const current = copy[index]!;
    copy[index] = copy[swap]!;
    copy[swap] = current;
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export async function startTest(userId: string, subjectId: string) {
  await requireVerifiedTeacher(userId);
  const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
  if (!subject || !subject.hasTest) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  if (!subject.active) throw new AppError("SUBJECT_INACTIVE", errors.SUBJECT_INACTIVE);
  const test = await prisma.subjectTest.findUnique({
    where: { subjectId },
    include: { questions: { where: { active: true } } },
  });
  if (!test || !test.active) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  const used = await prisma.testAttempt.count({ where: { teacherId: userId, testId: test.id } });
  if (used >= 2) throw new AppError("TEST_ATTEMPTS_EXHAUSTED", errors.TEST_ATTEMPTS_EXHAUSTED);
  const picked = draw(test.questions, test.questionCount);
  const startedAt = now();
  const attempt = await prisma.testAttempt.create({
    data: {
      teacherId: userId,
      testId: test.id,
      attemptNo: used + 1,
      questionIds: picked.map((question) => question.id),
      startedAt,
      deadlineAt: new Date(startedAt.getTime() + test.durationMin * 60_000),
    },
  });
  return {
    attemptId: attempt.id,
    deadlineAt: attempt.deadlineAt,
    questions: picked.map((question) => ({
      id: question.id,
      prompt: question.prompt,
      options: question.options,
    })),
  };
}

export async function submitTest(userId: string, attemptId: string, answers: number[]) {
  await requireVerifiedTeacher(userId);
  const attempt = await prisma.testAttempt.findUnique({
    where: { id: attemptId },
    include: { test: { include: { questions: true } } },
  });
  if (!attempt) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  assertOwner(userId, attempt.teacherId);
  if (attempt.submittedAt) throw new AppError("VALIDATION", errors.VALIDATION);
  if (now().getTime() > attempt.deadlineAt.getTime()) {
    await prisma.testAttempt.update({
      where: { id: attempt.id },
      data: { submittedAt: now(), scorePct: 0, passed: false, answers: undefined },
    });
    throw new AppError("TEST_DEADLINE_PASSED", errors.TEST_DEADLINE_PASSED);
  }
  const byId = new Map(attempt.test.questions.map((question) => [question.id, question]));
  let correct = 0;
  attempt.questionIds.forEach((id, index) => {
    const question = byId.get(id);
    if (question && answers[index] === question.correctIndex) correct += 1;
  });
  const total = attempt.questionIds.length || 1;
  const scorePct = Math.round((correct / total) * 100);
  const settings = await prisma.settings.findUnique({ where: { id: 1 } });
  const passed = scorePct >= (settings?.teacherTestPassPct ?? 70);
  await prisma.testAttempt.update({
    where: { id: attempt.id },
    data: { submittedAt: now(), scorePct, passed, answers },
  });
  return { attemptId: attempt.id, scorePct, passed };
}
