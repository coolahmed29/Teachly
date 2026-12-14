/** Four-step teacher onboarding with save and submit. */
"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ChipToggle } from "@/components/ui/chip-toggle";
import { FileUpload } from "@/components/ui/file-upload";
import { Input } from "@/components/ui/input";
import { NumberStepper } from "@/components/ui/number-stepper";
import { ProgressBar } from "@/components/ui/progress-bar";
import { RadioCard } from "@/components/ui/radio-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import { TimezoneSelect } from "@/components/ui/timezone-select";
import { api } from "@/features/teacher/ui/api";
import { money, statusLabel, statusTone } from "@/features/teacher/ui/format";
import { ErrorBlock, LoadingBlock } from "@/features/teacher/ui/screen";
import { useDesk } from "@/features/teacher/ui/use-desk";
import { fill, labels } from "@/lib/messages";
import { splitEarning } from "@/lib/money";

const steps = [
  { id: "profile", href: "/teacher/onboarding/profile", label: labels.stepProfile },
  { id: "qualifications", href: "/teacher/onboarding/qualifications", label: labels.stepQualifications },
  { id: "verification", href: "/teacher/onboarding/verification", label: labels.stepVerification },
  { id: "offer", href: "/teacher/onboarding/offer", label: labels.stepOffer },
] as const;

const languages = [
  ["en", "English"],
  ["ur", "Urdu"],
  ["ar", "Arabic"],
  ["fr", "French"],
  ["es", "Spanish"],
  ["pa", "Punjabi"],
] as const;

const countries = [
  ["PK", "Pakistan"],
  ["GB", "United Kingdom"],
  ["AE", "United Arab Emirates"],
  ["US", "United States"],
  ["CA", "Canada"],
  ["IN", "India"],
  ["SA", "Saudi Arabia"],
  ["QA", "Qatar"],
] as const;

const years = [
  ["NEW", "New"],
  ["Y1_2", "1–2 years"],
  ["Y3_5", "3–5 years"],
  ["Y5_10", "5–10 years"],
  ["Y10_PLUS", "10+ years"],
] as const;

type Step = (typeof steps)[number]["id"];
type Question = { id: string; prompt: string; options: string[] };

async function sendFile(uploadUrl: string, file: File) {
  const uploaded = await fetch(uploadUrl, { method: "PUT", body: file, headers: { "content-type": file.type } });
  if (!uploaded.ok) throw new Error(labels.tryAgain);
}

export function OnboardingScreen({ step }: { step: Step }) {
  const router = useRouter();
  const { desk, error, loading, reload } = useDesk();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [headlineDraft, setHeadline] = useState<string | null>(null);
  const [aboutDraft, setAbout] = useState<string | null>(null);
  const [countryDraft, setCountry] = useState<string | null>(null);
  const [cityDraft, setCity] = useState<string | null>(null);
  const [timezoneDraft, setTimezone] = useState<string | null>(null);
  const [langsDraft, setLangs] = useState<string[] | null>(null);
  const [subjectIdsDraft, setSubjectIds] = useState<string[] | null>(null);
  const [levelIdsDraft, setLevelIds] = useState<string[] | null>(null);
  const [systemIdsDraft, setSystemIds] = useState<string[] | null>(null);
  const [modesDraft, setModes] = useState<string[] | null>(null);
  const [yearsDraft, setYearsExperience] = useState<string | null>(null);
  const [degreeDraft, setDegree] = useState<string | null>(null);
  const [instituteDraft, setInstitute] = useState<string | null>(null);
  const [freshDraft, setFresh] = useState<boolean | null>(null);
  const [title, setTitle] = useState("");
  const [subjectIdDraft, setSubjectId] = useState("");
  const [levelIdDraft, setLevelId] = useState("");
  const [format, setFormat] = useState<"ONE_TO_ONE" | "GROUP">("ONE_TO_ONE");
  const [price, setPrice] = useState(20);
  const [discount, setDiscount] = useState(10);
  const [groupMax, setGroupMax] = useState(3);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [attemptId, setAttemptId] = useState("");
  const [answers, setAnswers] = useState<number[]>([]);

  if (loading && !desk) return <LoadingBlock />;
  if (!desk) return <ErrorBlock message={error || labels.tryAgain} onRetry={() => void reload()} />;

  const headline = headlineDraft ?? desk.profile.headline ?? "";
  const about = aboutDraft ?? desk.profile.about ?? "";
  const country = countryDraft ?? desk.profile.country ?? "";
  const city = cityDraft ?? desk.profile.city ?? "";
  const timezone = timezoneDraft ?? desk.profile.timezone ?? "UTC";
  const langs = langsDraft ?? desk.profile.languages;
  const subjectIds = subjectIdsDraft ?? desk.profile.subjectIds;
  const levelIds = levelIdsDraft ?? desk.profile.levelIds;
  const systemIds = systemIdsDraft ?? desk.profile.systemIds;
  const modes = modesDraft ?? (desk.profile.teachModes.length ? desk.profile.teachModes : ["ONLINE"]);
  const yearsExperience = yearsDraft ?? desk.profile.yearsExperience ?? "Y1_2";
  const degree = degreeDraft ?? desk.profile.highestDegree ?? "";
  const institute = instituteDraft ?? desk.profile.institute ?? "";
  const fresh = freshDraft ?? desk.profile.isFresh;
  const subjectId = subjectIdDraft || desk.catalog.subjects[0]?.id || "";
  const levelId = levelIdDraft || desk.catalog.levels[0]?.id || "";
  const locked = ["SUBMITTED", "IN_REVIEW", "SUSPENDED"].includes(desk.profile.status);
  const index = steps.findIndex((item) => item.id === step);

  function toggle(list: string[], id: string, setList: (next: string[]) => void, max: number) {
    if (list.includes(id)) setList(list.filter((item) => item !== id));
    else if (list.length < max) setList([...list, id]);
  }

  async function saveProfile() {
    const patch: Record<string, unknown> = { version: desk!.profile.version };
    if (headline.trim().length >= 10) patch.headline = headline.trim();
    if (about.trim().length >= 100) patch.about = about.trim();
    if (/^[A-Z]{2}$/.test(country.trim().toUpperCase())) patch.country = country.trim().toUpperCase();
    if (city.trim()) patch.city = city.trim();
    if (timezone) patch.timezone = timezone;
    if (langs.length) patch.languages = langs;
    await api("/api/teacher/profile", { method: "PATCH", json: patch });
  }

  async function saveQualifications() {
    await api("/api/teacher/qualifications", {
      method: "PATCH",
      json: {
        version: desk!.profile.version,
        subjectIds,
        levelIds,
        systemIds,
        teachModes: modes,
        yearsExperience,
        highestDegree: fresh ? null : degree,
        institute: fresh ? null : institute,
        isFresh: fresh,
      },
    });
  }

  async function upload(kind: "ID" | "CERTIFICATE" | "DEMO_VIDEO" | "AVATAR", file: File) {
    setBusy(true);
    setMessage("");
    try {
      if (kind === "AVATAR") {
        const presigned = await api<{ fileId: string; uploadUrl: string }>("/api/files/presign", {
          method: "POST",
          json: { kind: "AVATAR", mime: file.type || "image/jpeg", size: file.size },
        });
        await sendFile(presigned.uploadUrl, file);
        await api(`/api/files/${presigned.fileId}/confirm`, { method: "POST", json: {} });
        const current = await reload();
        await api("/api/teacher/profile", {
          method: "PATCH",
          json: { version: current?.profile.version ?? desk!.profile.version, photoFileId: presigned.fileId },
        });
      } else {
        const created = await api<{ documentId: string; uploadUrl: string | null }>("/api/teacher/documents", {
          method: "POST",
          json: { kind, mime: file.type, size: file.size },
        });
        if (created.uploadUrl) await sendFile(created.uploadUrl, file);
        await api(`/api/teacher/documents/${created.documentId}/confirm`, { method: "POST", json: {} });
      }
      await reload();
      setMessage(labels.saved);
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : labels.tryAgain);
    } finally {
      setBusy(false);
    }
  }

  async function saveAndContinue() {
    setBusy(true);
    setMessage("");
    try {
      if (step === "profile") await saveProfile();
      if (step === "qualifications") await saveQualifications();
      if (step === "offer" && title.trim().length < 10 && desk!.offers.length === 0) {
        throw new Error("Use at least 10 characters in the offer title.");
      }
      if (step === "offer" && title.trim().length >= 10) {
        await api("/api/teacher/offers", {
          method: "POST",
          json: {
            title: title.trim(),
            subjectId,
            levelId,
            format,
            mode: modes.includes("ONSITE") ? "ONSITE" : "ONLINE",
            price: price.toFixed(2),
            groupDiscountPct: format === "GROUP" ? discount : null,
            groupMax: format === "GROUP" ? groupMax : null,
            description: null,
          },
        });
      }
      await reload();
      if (step === "offer") {
        router.push("/teacher/availability");
        return;
      }
      const next = steps[index + 1];
      router.push(next ? next.href : "/teacher");
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : labels.tryAgain);
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    setBusy(true);
    setMessage("");
    try {
      const current = await reload();
      await api("/api/teacher/submit", { method: "POST", json: { version: current?.profile.version ?? desk!.profile.version } });
      await reload();
      setMessage(labels.underReview);
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : labels.tryAgain);
    } finally {
      setBusy(false);
    }
  }

  async function startTest(id: string) {
    setBusy(true);
    setMessage("");
    try {
      const started = await api<{ attemptId: string; questions: Question[] }>(`/api/teacher/tests/${id}/start`, { method: "POST", json: {} });
      setAttemptId(started.attemptId);
      setQuestions(started.questions);
      setAnswers(started.questions.map(() => 0));
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : labels.tryAgain);
    } finally {
      setBusy(false);
    }
  }

  async function finishTest() {
    setBusy(true);
    try {
      await api(`/api/teacher/tests/attempts/${attemptId}/submit`, { method: "POST", json: { answers } });
      setQuestions(null);
      await reload();
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : labels.tryAgain);
    } finally {
      setBusy(false);
    }
  }

  const studentPrice = format === "GROUP" ? Math.round(price * 100 * (100 - discount) / 100) : price * 100;
  const teacherTake = splitEarning(studentPrice, 30).teacherCents;
  const latestDoc = (kind: string) => desk.documents.find((doc) => doc.kind === kind);

  const parts = desk.name.trim().split(/\s+/);
  const initials = ((parts[0]?.[0] ?? "T") + (parts[1]?.[0] ?? "")).toUpperCase();
  const testSubjects = desk.catalog.subjects.filter((subject) => subject.hasTest && desk.profile.subjectIds.includes(subject.id));
  const testDone = testSubjects.length > 0 && testSubjects.every((subject) => desk.attempts.some((attempt) => attempt.subjectId === subject.id && attempt.passed));
  const done = [desk.emailVerified, Boolean(latestDoc("ID")), Boolean(latestDoc("CERTIFICATE")), Boolean(latestDoc("DEMO_VIDEO")), testDone].filter(Boolean).length;
  const previous = steps[index - 1];
  const packages = [3, 5, 10].map((count) => ({ count, cents: teacherTake * count }));

  return (
    <div className="grid gap-6">
      <StatusBadge tone={statusTone(desk.profile.status)}>{statusLabel(desk.profile.status)}</StatusBadge>
      {desk.profile.status === "SUBMITTED" || desk.profile.status === "IN_REVIEW" ? <Banner>{labels.underReview}</Banner> : null}
      {desk.profile.status === "APPROVED" ? (
        <Banner>
          {labels.approvedReady} <Link href="/teacher/availability" className="font-semibold underline">{labels.setYourHours}</Link>
        </Banner>
      ) : null}
      {desk.profile.status === "CHANGES_REQUESTED" && desk.changeNotes.length > 0 ? (
        <Banner tone="danger">
          {labels.changesRequested}
          <ul className="mt-2 grid gap-1">
            {desk.changeNotes.map((note) => (
              <li key={`${note.item}-${note.note}`}>
                <Link href={note.item === "offer" ? "/teacher/onboarding/offer" : note.item === "video" || note.item === "id" ? "/teacher/onboarding/verification" : "/teacher/onboarding/profile"} className="underline">
                  {note.item}
                </Link>
                : {note.note}
              </li>
            ))}
          </ul>
        </Banner>
      ) : null}
      {desk.profile.missing.length > 0 ? <p className="text-[14px] text-slate-text">{labels.missingItems}: {desk.profile.missing.join(", ")}</p> : null}
      {message ? <Banner>{message}</Banner> : null}

      {step === "profile" ? (
        <form className="grid items-start gap-8 lg:grid-cols-[1fr_300px]" onSubmit={(event) => { event.preventDefault(); void saveAndContinue(); }}>
          <div className="grid gap-4">
            <div>
              <p className="eyebrow">{fill(labels.stepOf, { n: 1 })}</p>
              <h1 className="mt-1 text-[32px] font-bold tracking-[-0.03em] text-ink">{labels.tellStudents}</h1>
            </div>
            <div className="flex items-center gap-4">
              <span className="flex size-16 items-center justify-center rounded-full bg-ink text-[18px] font-bold text-cream" aria-hidden>{initials}</span>
              <FileUpload accept="image/jpeg,image/png,image/webp" label={labels.uploadPhoto} onFile={(file) => void upload("AVATAR", file)} />
            </div>
            <label className="grid gap-1 text-[13px] font-semibold">{labels.headline}<Input value={headline} maxLength={120} onChange={(event) => setHeadline(event.target.value)} disabled={locked} /></label>
            <label className="grid gap-1 text-[13px] font-semibold">{labels.about}<Textarea value={about} maxLength={2000} rows={5} onChange={(event) => setAbout(event.target.value)} disabled={locked} /></label>
            <p className="tabular text-right text-[13px] text-slate-subtle">{about.length}/100</p>
            <div className="grid gap-3 md:grid-cols-3">
              <label className="grid gap-1 text-[13px] font-semibold">{labels.country}
                <select className="field" value={country} onChange={(event) => setCountry(event.target.value)} disabled={locked}>
                  <option value=""> </option>
                  {countries.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-[13px] font-semibold">{labels.city}<Input value={city} onChange={(event) => setCity(event.target.value)} disabled={locked} /></label>
              <label className="grid gap-1 text-[13px] font-semibold">{labels.timezone}<TimezoneSelect value={timezone} onChange={(event) => setTimezone(event.target.value)} disabled={locked} /></label>
            </div>
            <div>
              <p className="text-[13px] font-semibold">{labels.languages}</p>
              <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={labels.languages}>
                {languages.map(([code, name]) => (
                  <ChipToggle key={code} pressed={langs.includes(code)} disabled={locked} onClick={() => toggle(langs, code, setLangs, 8)}>{name}</ChipToggle>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link href="/become-a-teacher" className="btn btn-line min-h-11 px-4">{labels.back}</Link>
              <Button type="submit" variant="ink" disabled={busy || locked}>{labels.saveAndContinue}</Button>
            </div>
          </div>
          <aside className="grid gap-4">
            <div className="rounded-[16px] border border-border bg-white p-4">
              <ProgressBar value={desk.profile.completeness} label={labels.profileStrength} />
            </div>
            <div className="rounded-[16px] bg-ink p-5 text-cream">
              <p className="eyebrow">{labels.howStudentsSeeYou}</p>
              <p className="mt-3 text-[18px] font-bold">{headline || desk.name}</p>
              <p className="mt-1 text-[14px] text-cream/80">{[city, country].filter(Boolean).join(", ")}</p>
              <p className="mt-3 text-[14px] text-cream/80">{about.slice(0, 180)}</p>
            </div>
          </aside>
        </form>
      ) : null}

      {step === "qualifications" ? (
        <form className="grid items-start gap-8 lg:grid-cols-[1fr_300px]" onSubmit={(event) => { event.preventDefault(); void saveAndContinue(); }}>
          <div className="grid gap-4">
            <div>
              <p className="eyebrow">{fill(labels.stepOf, { n: 2 })}</p>
              <h1 className="mt-1 text-[32px] font-bold tracking-[-0.03em] text-ink">{labels.whatCanYouTeach}</h1>
            </div>
            <p className="text-[13px] font-semibold">{labels.degree}</p>
            <label className="flex min-h-11 items-center gap-2 text-[14px] font-semibold">
              <Checkbox checked={fresh} onCheckedChange={(checked) => setFresh(checked === true)} disabled={locked} />
              {labels.freshTeacher}
            </label>
            {fresh ? null : (
              <div className="grid gap-3 md:grid-cols-2">
                <label className="grid gap-1 text-[13px] font-semibold">{labels.degree}<Input value={degree} onChange={(event) => setDegree(event.target.value)} disabled={locked} /></label>
                <label className="grid gap-1 text-[13px] font-semibold">{labels.institute}<Input value={institute} onChange={(event) => setInstitute(event.target.value)} disabled={locked} /></label>
              </div>
            )}
            <div>
              <p className="text-[13px] font-semibold">{labels.yearsExperience}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {years.map(([value, name]) => (
                  <ChipToggle key={value} pressed={yearsExperience === value} disabled={locked} onClick={() => setYearsExperience(value)}>{name}</ChipToggle>
                ))}
              </div>
            </div>
            <ChipGroup label={`${labels.subjects} (${subjectIds.length})`} items={desk.catalog.subjects} selected={subjectIds} disabled={locked} onToggle={(id) => toggle(subjectIds, id, setSubjectIds, 8)} />
            <ChipGroup label={`${labels.educationSystems} (${systemIds.length})`} items={desk.catalog.systems} selected={systemIds} disabled={locked} onToggle={(id) => toggle(systemIds, id, setSystemIds, 6)} />
            <ChipGroup label={`${labels.levels} (${levelIds.length})`} items={desk.catalog.levels} selected={levelIds} disabled={locked} onToggle={(id) => toggle(levelIds, id, setLevelIds, 8)} />
            <div>
              <p className="text-[13px] font-semibold">{labels.howYouTeach}</p>
              <div className="mt-2 flex gap-2">
                <ChipToggle pressed={modes.includes("ONLINE")} disabled={locked} onClick={() => toggle(modes, "ONLINE", setModes, 2)}>{labels.online}</ChipToggle>
                <ChipToggle pressed={modes.includes("ONSITE")} disabled={locked} onClick={() => toggle(modes, "ONSITE", setModes, 2)}>{labels.onsite}</ChipToggle>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link href={previous?.href ?? "/teacher/onboarding/profile"} className="btn btn-line min-h-11 px-4">{labels.back}</Link>
              <Button type="submit" variant="ink" disabled={busy || locked || subjectIds.length === 0 || levelIds.length === 0}>{labels.saveAndContinue}</Button>
            </div>
          </div>
          <aside className="grid gap-4">
            <div className="rounded-[16px] border border-border bg-white p-4">
              <ProgressBar value={desk.profile.completeness} label={labels.profileStrength} />
            </div>
            <div className="rounded-[16px] bg-section p-4">
              <p className="text-[14px] font-bold">{labels.tips}</p>
              <p className="mt-2 text-[14px] text-slate-text">{labels.need3Body}</p>
            </div>
            <div className="rounded-[16px] bg-ink p-5 text-cream">
              <p className="eyebrow">{labels.matchingRequests}</p>
              <p className="mt-3 text-[15px] text-cream/80">{labels.requestsLater}</p>
            </div>
          </aside>
        </form>
      ) : null}

      {step === "verification" ? (
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_300px]">
          <div className="grid gap-3">
            <div>
              <p className="eyebrow">{fill(labels.stepOf, { n: 3 })}</p>
              <h1 className="mt-1 text-[32px] font-bold tracking-[-0.03em] text-ink">{labels.getVerified}</h1>
              <p className="mt-2 text-[14px] font-semibold text-secondary">{fill(labels.ofFive, { done })}</p>
              <ProgressBar value={done * 20} label={labels.stepVerification} />
            </div>
            <CheckRow title={labels.email} word={desk.emailVerified ? labels.verified : labels.toDo} />
            <CheckRow title={labels.idDocument} word={progressWord(Boolean(latestDoc("ID")), latestDoc("ID")?.status)} note={latestDoc("ID")?.rejectReason} action={<FileUpload accept="image/jpeg,image/png,application/pdf" onFile={(file) => void upload("ID", file)} />} />
            <CheckRow title={labels.certificate} word={progressWord(Boolean(latestDoc("CERTIFICATE")), latestDoc("CERTIFICATE")?.status)} action={<FileUpload accept="image/jpeg,image/png,application/pdf" onFile={(file) => void upload("CERTIFICATE", file)} />} />
            <CheckRow title={labels.demoVideo} word={progressWord(Boolean(latestDoc("DEMO_VIDEO")), latestDoc("DEMO_VIDEO")?.status)} note={latestDoc("DEMO_VIDEO")?.rejectReason} action={<FileUpload accept="video/mp4,video/webm,video/quicktime" label={labels.recordOrUpload} onFile={(file) => void upload("DEMO_VIDEO", file)} />} />
            {testSubjects.length === 0 ? <CheckRow title={labels.subjectTest} word={labels.toDo} /> : testSubjects.map((subject) => {
              const attempt = desk.attempts.find((item) => item.subjectId === subject.id);
              return (
                <CheckRow key={subject.id} title={`${labels.subjectTest}: ${subject.name}`} word={attempt?.passed ? labels.verified : labels.toDo} note={attempt && !attempt.passed ? `${labels.notPassed} ${attempt.scorePct ?? 0}%` : null} action={<Button type="button" variant="line" disabled={busy || locked} onClick={() => void startTest(subject.id)}>{labels.startTest}</Button>} />
              );
            })}
            {questions ? (
              <form className="grid gap-4 rounded-[16px] border border-border bg-white p-4" onSubmit={(event) => { event.preventDefault(); void finishTest(); }}>
                {questions.map((question, questionIndex) => (
                  <fieldset key={question.id} className="grid gap-2">
                    <legend className="font-semibold">{question.prompt}</legend>
                    {question.options.map((option, optionIndex) => (
                      <label key={option} className="flex min-h-11 items-center gap-2 text-[14px]">
                        <input type="radio" name={question.id} checked={answers[questionIndex] === optionIndex} onChange={() => setAnswers((current) => current.map((value, index) => index === questionIndex ? optionIndex : value))} />
                        {option}
                      </label>
                    ))}
                  </fieldset>
                ))}
                <Button type="submit" variant="ink" disabled={busy}>{labels.confirmAction}</Button>
              </form>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link href="/teacher/onboarding/qualifications" className="btn btn-line min-h-11 px-4">{labels.back}</Link>
              <Button type="button" variant="line" disabled={busy} onClick={() => router.push("/teacher/onboarding/offer")}>{labels.continueToOffer}</Button>
            </div>
          </div>
          <aside className="grid gap-4">
            <div className="rounded-[16px] bg-ink p-5 text-cream">
              <p className="eyebrow">{labels.whatHappensNextTitle}</p>
              <ol className="mt-3 grid gap-2 text-[14px]">
                <li>1. {labels.need1Body}</li>
                <li>2. {labels.need2Body}</li>
                <li>3. {labels.whatHappensNext}</li>
              </ol>
            </div>
            <div className="rounded-[16px] bg-section p-4">
              <p className="text-[14px] font-bold">{labels.demoVideo}</p>
              <p className="mt-2 text-[14px] text-slate-text">{labels.videoChecklist}</p>
            </div>
          </aside>
        </div>
      ) : null}

      {step === "offer" ? (
        <form className="grid items-start gap-8 lg:grid-cols-[1fr_300px]" onSubmit={(event) => { event.preventDefault(); void saveAndContinue(); }}>
          <div className="grid gap-4">
            <div>
              <p className="eyebrow">{fill(labels.stepOf, { n: 4 })}</p>
              <h1 className="mt-1 text-[32px] font-bold tracking-[-0.03em] text-ink">{labels.firstOfferTitle}</h1>
            </div>
            {desk.offers.length > 0 ? (
              <ul className="grid gap-2">
                {desk.offers.map((offer) => (
                  <li key={offer.id} className="flex items-center justify-between gap-3 rounded-[12px] border border-border px-3 py-2">
                    <span>{offer.title}</span>
                    <StatusBadge tone={statusTone(offer.status)}>{statusLabel(offer.status)}</StatusBadge>
                  </li>
                ))}
              </ul>
            ) : null}
            <label className="grid gap-1 text-[13px] font-semibold">{labels.title}<Input value={title} maxLength={90} onChange={(event) => setTitle(event.target.value)} disabled={locked} /></label>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="grid gap-1 text-[13px] font-semibold">{labels.subjects}
                <select className="field" value={subjectId} onChange={(event) => setSubjectId(event.target.value)} disabled={locked}>
                  {desk.catalog.subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-[13px] font-semibold">{labels.levels}
                <select className="field" value={levelId} onChange={(event) => setLevelId(event.target.value)} disabled={locked}>
                  {desk.catalog.levels.map((level) => <option key={level.id} value={level.id}>{level.name}</option>)}
                </select>
              </label>
            </div>
            <div className="grid gap-2 md:grid-cols-2">
              <RadioCard title={labels.oneToOne} selected={format === "ONE_TO_ONE"} onClick={() => setFormat("ONE_TO_ONE")} />
              <RadioCard title={labels.group} selected={format === "GROUP"} onClick={() => setFormat("GROUP")} />
            </div>
            <div>
              <p className="text-[13px] font-semibold">{labels.pricePerLesson}</p>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-[20px] font-bold">$</span>
                <NumberStepper value={price} min={5} max={200} label={labels.pricePerLesson} onValueChange={setPrice} />
              </div>
            </div>
            {format === "GROUP" ? (
              <div className="flex flex-wrap gap-6">
                <div>
                  <p className="text-[13px] font-semibold">{labels.groupDiscount}</p>
                  <NumberStepper value={discount} min={0} max={50} label={labels.groupDiscount} onValueChange={setDiscount} />
                </div>
                <div>
                  <p className="text-[13px] font-semibold">{labels.groupSize}</p>
                  <NumberStepper value={groupMax} min={2} max={4} label={labels.groupSize} onValueChange={setGroupMax} />
                </div>
              </div>
            ) : null}
            <label className="grid gap-1 text-[13px] font-semibold">{labels.demoVideo}<FileUpload accept="video/mp4,video/webm,video/quicktime" label={labels.recordOrUpload} onFile={(file) => void upload("DEMO_VIDEO", file)} /></label>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link href="/teacher/onboarding/verification" className="btn btn-line min-h-11 px-4">{labels.back}</Link>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="line" disabled={busy || locked} onClick={() => void submit()}>{labels.submitForReview}</Button>
                <Button type="submit" variant="ink" disabled={busy || locked}>{labels.saveOfferHours}</Button>
              </div>
            </div>
            <Link href={`/tutors/${desk.profile.slug}?preview=1`} className="text-[14px] font-semibold text-secondary">{labels.viewPublicProfile}</Link>
          </div>
          <aside className="grid gap-4">
            <div className="rounded-[16px] border border-border bg-white p-4">
              <p className="text-[14px] font-bold">{title || desk.name}</p>
              <p className="mt-2 text-[14px] text-secondary">{labels.freeDemo}</p>
              <p className="tabular mt-1 text-[20px] font-bold">{money(studentPrice)} <span className="text-[14px] font-semibold text-slate-text">/ 50 min</span></p>
            </div>
            <div className="rounded-[16px] bg-ink p-5 text-cream">
              <p className="eyebrow">{labels.youEarn}</p>
              <p className="tabular mt-2 text-[32px] font-bold text-mint">{money(teacherTake)}</p>
              <ul className="mt-3 grid gap-1 text-[14px] text-cream/80">
                {packages.map((item) => (
                  <li key={item.count} className="flex justify-between"><span>{item.count} lessons</span><span className="tabular">{money(item.cents)}</span></li>
                ))}
              </ul>
            </div>
          </aside>
        </form>
      ) : null}
    </div>
  );
}

function ChipGroup({ label, items, selected, disabled, onToggle }: { label: string; items: { id: string; name: string }[]; selected: string[]; disabled: boolean; onToggle: (id: string) => void }) {
  return (
    <div>
      <p className="text-[13px] font-semibold">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {items.map((item) => (
          <ChipToggle key={item.id} pressed={selected.includes(item.id)} disabled={disabled} onClick={() => onToggle(item.id)}>{item.name}</ChipToggle>
        ))}
      </div>
    </div>
  );
}

function progressWord(present: boolean, status?: string) {
  if (!present) return labels.toDo;
  if (status === "ACCEPTED") return labels.verified;
  if (status === "REJECTED") return labels.statusRejected;
  return labels.sentForReview;
}

function CheckRow({ title, word, note, action }: { title: string; word: string; note?: string | null; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-border bg-white px-4 py-3">
      <div>
        <p className="font-semibold">{title}</p>
        {note ? <p className="text-[14px] text-destructive">{note}</p> : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[13px] font-semibold text-secondary">{word}</span>
        {action}
      </div>
    </div>
  );
}
