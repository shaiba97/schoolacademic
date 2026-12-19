"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Paperclip, UserRound, Upload, X, ClipboardCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Stepper, type StepDef } from "@/components/ui/stepper";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { EDUCATION_LEVELS, GRADE_LABELS, useLevelGradeTrack, type EducationLevel } from "@/components/academics/use-level-grade-track";
import { listAcademicYears } from "@/lib/api/academic-years";
import { listClasses } from "@/lib/api/classes";
import { listClassSubjects } from "@/lib/api/subjects";
import { listHalls } from "@/lib/api/halls";
import { assignExamRoom, createExam } from "@/lib/api/exams";
import { deleteStagedFile, uploadExamSample } from "@/lib/api/storage";
import { academicErrorMessage } from "@/components/academics/academic-utils";
import { useI18n } from "@/lib/i18n/locale-provider";
import type { ApiAcademicYear, ApiClassSubject, ApiHall, ApiSchoolClass } from "@/lib/api/types";

type StagedSample = { objectKey: string; originalName: string; size: number };

type SubjectSelection = {
  cs: ApiClassSubject;
  maxMarks: string;
  passMarks: string;
};

function teacherDisplayName(cs: ApiClassSubject): string {
  const user = cs.teacher?.user;
  if (!user) return "";
  return [user.firstName, user.lastName].filter(Boolean).join(" ");
}

function trackLabel(c: ApiSchoolClass): string {
  return c.track ? ` · ${c.track}` : "";
}

export function CreateExamForm() {
  const router = useRouter();
  const { t } = useI18n();
  const cascade = useLevelGradeTrack();

  const [years, setYears] = React.useState<ApiAcademicYear[]>([]);
  const [classes, setClasses] = React.useState<ApiSchoolClass[]>([]);
  const [rooms, setRooms] = React.useState<ApiHall[]>([]);
  const [loadError, setLoadError] = React.useState("");

  const [name, setName] = React.useState("");
  const [examType, setExamType] = React.useState<"REGULAR" | "BACKLOG">("REGULAR");
  const [classId, setClassId] = React.useState("");
  const [subjectsByClass, setSubjectsByClass] = React.useState<Record<string, ApiClassSubject[]>>({});
  const [subjects, setSubjects] = React.useState<SubjectSelection[]>([]);
  const [selectedRoomIds, setSelectedRoomIds] = React.useState<string[]>([]);

  const [previewFiles, setPreviewFiles] = React.useState<Record<string, File | null>>({});
  const [previewStaged, setPreviewStaged] = React.useState<Record<string, StagedSample>>({});
  const [previewBusy, setPreviewBusy] = React.useState<Record<string, boolean>>({});
  const [previewError, setPreviewError] = React.useState<Record<string, string>>({});

  const [pending, setPending] = React.useState(false);
  const [formError, setFormError] = React.useState("");

  const [activeStep, setActiveStep] = React.useState(0);

  React.useEffect(() => {
    Promise.all([listAcademicYears({ page: 1, limit: 100 }), listClasses({ page: 1, limit: 100 }), listHalls()])
      .then(([y, c, r]) => {
        setYears(y.data);
        setClasses(c.data);
        setRooms(r);
      })
      .catch((cause) => setLoadError(academicErrorMessage(cause, "Reference data could not be loaded.")));
  }, []);

  const currentYear = React.useMemo(() => years.find((y) => y.isCurrent) ?? years[0], [years]);

  const availableClasses = React.useMemo(
    () =>
      classes.filter(
        (c) =>
          c.educationLevel === cascade.educationLevel &&
          c.grade === cascade.grade &&
          (cascade.needsTrack ? c.track === cascade.track : true),
      ),
    [classes, cascade.educationLevel, cascade.grade, cascade.needsTrack, cascade.track],
  );

  const subjectSourceClasses = React.useMemo(
    () => (classId && classId !== "none" ? availableClasses.filter((c) => c.id === classId) : availableClasses),
    [classId, availableClasses],
  );

  React.useEffect(() => {
    if (availableClasses.length === 1 && !classId) {
      setClassId(availableClasses[0].id);
    }
  }, [availableClasses, classId]);

  React.useEffect(() => {
    setSubjects((current) =>
      current.filter((s) => subjectSourceClasses.some((c) => c.id === s.cs.classId)),
    );
  }, [subjectSourceClasses]);

  React.useEffect(() => {
    if (subjectSourceClasses.length === 0) {
      setSubjectsByClass({});
      return;
    }
    let cancelled = false;
    Promise.all(subjectSourceClasses.map((c) => listClassSubjects(c.id).catch(() => [] as ApiClassSubject[])))
      .then((lists) => {
        if (cancelled) return;
        const groups: Record<string, ApiClassSubject[]> = {};
        subjectSourceClasses.forEach((c, index) => {
          groups[c.id] = lists[index].filter((cs) => cs.subject);
        });
        setSubjectsByClass(groups);
      })
      .catch((cause) => setFormError(academicErrorMessage(cause, "Unable to load the class subjects.")));
    return () => {
      cancelled = true;
    };
  }, [subjectSourceClasses]);

  const classSubjects = React.useMemo(
    () => Object.values(subjectsByClass).flat(),
    [subjectsByClass],
  );

  const allSelected = classSubjects.length > 0 && subjects.length === classSubjects.length;

  function toggleClassSubjects(targetClassId: string, checked: boolean) {
    const list = subjectsByClass[targetClassId] ?? [];
    if (!checked) {
      for (const cs of list) clearSubjectPreview(cs.id);
      setSubjects((current) => current.filter((s) => s.cs.classId !== targetClassId));
      return;
    }
    setSubjects((current) => {
      const keep = current.filter((s) => s.cs.classId !== targetClassId);
      const byId = new Map<string, SubjectSelection>();
      for (const cs of list) byId.set(cs.id, { cs, maxMarks: "100", passMarks: "50" });
      for (const s of current) if (s.cs.classId === targetClassId) byId.set(s.cs.id, s);
      return [...keep, ...Array.from(byId.values())];
    });
  }

  function toggleSubject(cs: ApiClassSubject, checked: boolean) {
    setSubjects((current) => {
      if (checked) {
        if (current.some((s) => s.cs.id === cs.id)) return current;
        return [...current, { cs, maxMarks: "100", passMarks: "50" }];
      }
      clearSubjectPreview(cs.id);
      return current.filter((s) => s.cs.id !== cs.id);
    });
  }

  function toggleAllSubjects(checked: boolean) {
    if (!checked) {
      for (const s of subjects) clearSubjectPreview(s.cs.id);
      setSubjects([]);
      return;
    }
    setSubjects(
      classSubjects
        .filter((cs) => cs.subject)
        .map((cs) => ({ cs, maxMarks: "100", passMarks: "50" })),
    );
  }

  function updateSubject(csId: string, patch: Partial<Pick<SubjectSelection, "maxMarks" | "passMarks">>) {
    setSubjects((current) => current.map((s) => (s.cs.id === csId ? { ...s, ...patch } : s)));
  }

  function toggleRoom(roomId: string, checked: boolean) {
    setSelectedRoomIds((current) =>
      checked ? [...current, roomId] : current.filter((id) => id !== roomId),
    );
  }

  async function attachSubjectPreview(cs: ApiClassSubject, file: File) {
    setPreviewFiles((current) => ({ ...current, [cs.id]: file }));
    setPreviewError((current) => ({ ...current, [cs.id]: "" }));
    setPreviewBusy((current) => ({ ...current, [cs.id]: true }));
    try {
      const previous = previewStaged[cs.id];
      if (previous) void deleteStagedFile(previous.objectKey).catch(() => undefined);
      const staged = await uploadExamSample({ file, draftId: crypto.randomUUID() });
      setPreviewStaged((current) => ({ ...current, [cs.id]: staged }));
    } catch (cause) {
      setPreviewFiles((current) => ({ ...current, [cs.id]: null }));
      setPreviewError((current) => ({
        ...current,
        [cs.id]: academicErrorMessage(cause, "Unable to upload sample."),
      }));
    } finally {
      setPreviewBusy((current) => ({ ...current, [cs.id]: false }));
    }
  }

  function clearSubjectPreview(csId: string) {
    const staged = previewStaged[csId];
    if (staged) void deleteStagedFile(staged.objectKey).catch(() => undefined);
    setPreviewFiles((current) => ({ ...current, [csId]: null }));
    setPreviewStaged((current) => {
      const next = { ...current };
      delete next[csId];
      return next;
    });
    setPreviewError((current) => ({ ...current, [csId]: "" }));
  }

  function validateDetails(): boolean | string {
    const v = cascade.validate();
    if (v) return v;
    if (!name.trim()) return "Exam name is required.";
    if (!currentYear) return "No academic year available.";
    if (!classId) return "Please select a class.";
    return true;
  }

  function validateSubjects(): boolean | string {
    if (subjects.length === 0) return "Select at least one subject.";
    for (const s of subjects) {
      const max = Number(s.maxMarks);
      const pass = s.passMarks.trim() === "" ? null : Number(s.passMarks);
      if (!Number.isFinite(max) || max <= 0) return `Max marks must be positive for ${s.cs.subject?.name ?? "subject"}.`;
      if (pass != null && (!Number.isFinite(pass) || pass < 0)) return `Pass marks invalid for ${s.cs.subject?.name ?? "subject"}.`;
      if (pass != null && pass > max) return `Pass marks cannot exceed max marks for ${s.cs.subject?.name ?? "subject"}.`;
    }
    return true;
  }

  async function handleSubmit() {
    const dv = validateDetails();
    if (dv !== true) { setFormError(typeof dv === "string" ? dv : "Fix the details."); return; }
    const sv = validateSubjects();
    if (sv !== true) { setFormError(typeof sv === "string" ? sv : "Fix the subjects."); return; }
    setPending(true);
    setFormError("");
    try {
      const created = await createExam({
        name: name.trim(),
        academicYearId: currentYear!.id,
        classIds: subjectSourceClasses.map((c) => c.id),
        subjects: subjects.map((s) => ({
          classSubjectId: s.cs.id,
          maxMarks: Number(s.maxMarks),
          ...(s.passMarks.trim() !== "" ? { passingMarks: Number(s.passMarks) } : {}),
          ...(previewStaged[s.cs.id] ? { sample: previewStaged[s.cs.id] } : {}),
        })),
      });
      const createdExam = Array.isArray(created) ? created[0] : created;
      for (const hallId of selectedRoomIds) {
        await assignExamRoom(createdExam.id, { hallId }).catch(() => undefined);
      }
      router.push(`/exams/${createdExam.id}`);
    } catch (cause) {
      setFormError(academicErrorMessage(cause, "Unable to create exam."));
      setPending(false);
    }
  }

  if (loadError) {
    return (
      <div role="alert" className="rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
        {loadError}
      </div>
    );
  }

  const anyPreviewBusy = Object.values(previewBusy).some(Boolean);
  const submitting = pending || anyPreviewBusy;

  const isSecondary = cascade.educationLevel === "SECONDARY";

  const steps: StepDef[] = [
    { id: "details", label: "Details", description: "Exam name, type, level, grade, class.", validate: validateDetails },
    { id: "subjects", label: "Subjects", description: "Subjects, max/pass marks, sample PDF.", validate: validateSubjects },
    { id: "timetable", label: "Timetable", description: "Build the exam timetable by date." },
    { id: "studentsrooms", label: "Students & Rooms", description: "Included/excluded students and room seating." },
    { id: "review", label: "Review & create", description: "Review and create the exam." },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Exams</p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight">Create exam</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          A stepper wizard: details, subjects, rooms, then review and create.
        </p>
      </div>

      <Stepper
        steps={steps}
        active={activeStep}
        onStepChange={setActiveStep}
        onComplete={() => void handleSubmit()}
      >
        {(step) => {
          if (step === 0) {
            return (
              <Card>
                <CardHeader>
                  <CardTitle>1. Details</CardTitle>
                  <CardDescription>Exam name, type, academic placement.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="exam-name">Exam name</Label>
                    <Input
                      id="exam-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Mid-term Examination"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Exam type</Label>
                    <Select value={examType} onValueChange={(v) => setExamType(v as "REGULAR" | "BACKLOG")}>
                      <SelectTrigger aria-label="Exam type"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="REGULAR">Regular</SelectItem>
                        {isSecondary ? <SelectItem value="BACKLOG">Backlog exam</SelectItem> : null}
                      </SelectContent>
                    </Select>
                    {isSecondary ? (
                      <p className="text-xs text-muted-foreground">Backlog exam is available for secondary level only.</p>
                    ) : null}
                  </div>
                  <div className="space-y-2">
                    <Label>Level</Label>
                    <Select value={cascade.educationLevel} onValueChange={(v) => cascade.setEducationLevel(v as EducationLevel)}>
                      <SelectTrigger aria-label="Educational level"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {EDUCATION_LEVELS.map((level) => (
                          <SelectItem key={level} value={level}>
                            {level === "SECONDARY" ? "Secondary" : "Intermediate"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Grade</Label>
                    <Select value={cascade.grade} onValueChange={(v) => cascade.setGrade(v)}>
                      <SelectTrigger aria-label="Grade"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {cascade.grades.map((g) => (
                          <SelectItem key={g} value={g}>
                            {GRADE_LABELS[g as keyof typeof GRADE_LABELS] ?? g}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {cascade.needsTrack ? (
                    <div className="space-y-2">
                      <Label>Track</Label>
                      <Select value={cascade.track ?? ""} onValueChange={(v) => cascade.setTrack(v)}>
                        <SelectTrigger aria-label="Track"><SelectValue placeholder="Select track" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ART">Art</SelectItem>
                          <SelectItem value="SCIENCE">Science</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  ) : null}
                  <div className="space-y-2">
                    <Label>Class</Label>
                    {availableClasses.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No classes available.</p>
                    ) : (
                      <Select value={classId} onValueChange={setClassId}>
                        <SelectTrigger aria-label="Class">
                          <SelectValue placeholder={availableClasses.length === 1 ? "All classes" : "Select class"} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">All classes of this grade</SelectItem>
                          {availableClasses.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.className}
                              {trackLabel(c)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          }
          if (step === 1) {
            return (
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle>2. Subjects</CardTitle>
                      <CardDescription>
                        Subjects of the selected grade with max and pass marks.
                      </CardDescription>
                    </div>
                    <label className="flex items-center gap-2 text-sm font-medium">
                      <input
                        type="checkbox"
                        className="size-4 rounded border"
                        checked={allSelected}
                        onChange={(e) => toggleAllSubjects(e.target.checked)}
                        disabled={classSubjects.length === 0}
                      />
                      Select all
                    </label>
                  </div>
                </CardHeader>
                <CardContent className="space-y-5">
                  {classSubjects.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      {classId ? "No subjects for this class." : "Pick a class first."}
                    </p>
                  ) : (
                    subjectSourceClasses.map((c) => {
                      const list = subjectsByClass[c.id] ?? [];
                      if (list.length === 0) return null;
                      const sectionSelected = list.length > 0 && list.every((cs) => subjects.some((s) => s.cs.id === cs.id));
                      const selectedCount = list.filter((cs) => subjects.some((s) => s.cs.id === cs.id)).length;
                      return (
                        <section key={c.id} className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-1.5">
                            <h3 className="flex flex-wrap items-baseline gap-2 text-sm font-semibold">
                              {c.className}
                              {trackLabel(c)}
                              <span className="text-xs font-normal text-muted-foreground">
                                {selectedCount}/{list.length} selected
                              </span>
                            </h3>
                            <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                              <input
                                type="checkbox"
                                className="size-3.5 rounded border"
                                checked={sectionSelected}
                                onChange={(e) => toggleClassSubjects(c.id, e.target.checked)}
                              />
                              Select all in class
                            </label>
                          </div>
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-7">
                            {list.map((cs) => {
                              const selected = subjects.find((s) => s.cs.id === cs.id);
                              return (
                                <div
                                  key={cs.id}
                                  className={selected ? "rounded-lg border-2 border-primary bg-primary/5 p-2.5" : "rounded-lg border p-2.5"}
                                >
                                  <label className="flex min-h-9 items-start gap-2 text-sm font-medium" title={cs.subject?.name ?? undefined}>
                                    <input
                                      type="checkbox"
                                      className="mt-0.5 size-4 shrink-0 rounded border"
                                      checked={!!selected}
                                      onChange={(e) => toggleSubject(cs, e.target.checked)}
                                      aria-label={cs.subject?.name ?? "Subject"}
                                    />
                                    <span className="min-w-0 text-[13px] leading-snug">{cs.subject?.name ?? cs.subjectId}</span>
                                  </label>
                                  <p className="ms-6 flex items-center gap-1 text-[11px] text-muted-foreground">
                                    <UserRound size={11} aria-hidden />
                                    {teacherDisplayName(cs) || "No teacher"}
                                  </p>
                                  {selected ? (
                                    <div className="mt-2 space-y-2">
                                      <div className="grid grid-cols-2 gap-1.5">
                                        <div>
                                          <label htmlFor={`max-${cs.id}`} className="mb-0.5 block text-[10px] font-medium text-muted-foreground">
                                            Max
                                          </label>
                                          <Input
                                            id={`max-${cs.id}`}
                                            inputMode="numeric"
                                            value={selected.maxMarks}
                                            onChange={(e) => updateSubject(cs.id, { maxMarks: e.target.value })}
                                            className="h-7 px-2 text-xs"
                                          />
                                        </div>
                                        <div>
                                          <label htmlFor={`pass-${cs.id}`} className="mb-0.5 block text-[10px] font-medium text-muted-foreground">
                                            Pass
                                          </label>
                                          <Input
                                            id={`pass-${cs.id}`}
                                            inputMode="numeric"
                                            value={selected.passMarks}
                                            onChange={(e) => updateSubject(cs.id, { passMarks: e.target.value })}
                                            className="h-7 px-2 text-xs"
                                          />
                                        </div>
                                      </div>
                                      <div className="border-t pt-1.5">
                                        {previewBusy[cs.id] ? (
                                          <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                                            <Loader2 size={11} className="animate-spin" aria-hidden /> Uploading…
                                          </p>
                                        ) : previewFiles[cs.id] ? (
                                          <p className="flex min-w-0 items-center gap-1 text-[11px]">
                                            <Paperclip size={11} className="shrink-0 text-muted-foreground" aria-hidden />
                                            <span className="min-w-0 truncate">{previewFiles[cs.id]!.name}</span>
                                            <button
                                              type="button"
                                              className="ms-auto shrink-0 text-muted-foreground hover:text-destructive"
                                              onClick={() => clearSubjectPreview(cs.id)}
                                              aria-label="Remove sample"
                                            >
                                              <X size={11} />
                                            </button>
                                          </p>
                                        ) : (
                                          <>
                                            <label
                                              htmlFor={`preview-${cs.id}`}
                                              className="inline-flex cursor-pointer items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium hover:bg-muted/50"
                                            >
                                              <Upload size={11} aria-hidden /> Sample PDF
                                            </label>
                                            <input
                                              id={`preview-${cs.id}`}
                                              type="file"
                                              accept="application/pdf,image/*"
                                              className="sr-only"
                                              onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                e.target.value = "";
                                                if (file) void attachSubjectPreview(cs, file);
                                              }}
                                            />
                                          </>
                                        )}
                                        {previewError[cs.id] ? (
                                          <p role="alert" className="mt-1 text-[10px] text-destructive">
                                            {previewError[cs.id]}
                                          </p>
                                        ) : null}
                                      </div>
                                    </div>
                                  ) : null}
                                </div>
                              );
                            })}
                          </div>
                        </section>
                      );
                    })
                  )}
                </CardContent>
              </Card>
            );
          }
          if (step === 2) {
            return (
              <Card>
                <CardHeader>
                  <CardTitle>3. Timetable</CardTitle>
                  <CardDescription>Build the exam timetable by date. Add subjects per day with start/end times; duration is calculated automatically.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Timetable sessions are managed in the exam detail page after creation. Add exam days and assign subjects with start/end times there; the system validates overlaps and calculates duration automatically.
                  </p>
                  <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                    <p className="font-medium">No sessions yet</p>
                    <p className="mt-1">Create the exam first, then build the timetable by date in the exam detail page.</p>
                  </div>
                </CardContent>
              </Card>
            );
          }
          if (step === 3) {
            return (
              <Card>
                <CardHeader>
                  <CardTitle>4. Students &amp; Rooms</CardTitle>
                  <CardDescription>Included/excluded students and room seating assignment.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-lg border p-3 text-sm">
                    <p className="font-medium">Included students</p>
                    <p className="text-muted-foreground mt-1">
                      All students of the selected grade and class are automatically included if their fees are cleared. Students with incomplete installment fees are excluded unless the Financial Affairs portal granted a manual exception.
                    </p>
                  </div>
                  <div className="rounded-lg border p-3 text-sm">
                    <p className="font-medium">Excluded students</p>
                    <p className="text-muted-foreground mt-1">
                      Excluded students appear with the reason (e.g. overdue installment) and an "Exception granted" badge when approved. Manage exceptions in the Financial Affairs portal.
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-2">Choose exam rooms (optional)</p>
                    {rooms.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No rooms available. Create rooms in Settings first.</p>
                    ) : (
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {rooms.map((r) => (
                          <label
                            key={r.id}
                            className="flex items-center gap-2 rounded-lg border p-3 text-sm font-medium"
                          >
                            <input
                              type="checkbox"
                              className="size-4 rounded border"
                              checked={selectedRoomIds.includes(r.id)}
                              onChange={(e) => toggleRoom(r.id, e.target.checked)}
                            />
                            <span className="truncate">
                              {r.name}
                              {r.roomNumber ? <span className="text-muted-foreground"> · №{r.roomNumber}</span> : null}
                            </span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Room seating assignment and the seating preview (alternating grades) are managed in the exam detail page after creation. The system prevents assigning a student twice in the same or another room.
                  </p>
                </CardContent>
              </Card>
            );
          }
          // step === 4 Review
          return (
            <Card>
              <CardHeader>
                <CardTitle>5. Review &amp; create</CardTitle>
                <CardDescription>Review the exam details before creating.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <dl className="grid gap-2 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-muted-foreground">Name</dt>
                    <dd className="font-medium">{name || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Type</dt>
                    <dd className="font-medium">{examType === "BACKLOG" ? "Backlog exam" : "Regular"}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Level</dt>
                    <dd className="font-medium">{cascade.educationLevel}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Grade</dt>
                    <dd className="font-medium">{cascade.grade}</dd>
                  </div>
                  {cascade.needsTrack ? (
                    <div>
                      <dt className="text-muted-foreground">Track</dt>
                      <dd className="font-medium">{cascade.track ?? "—"}</dd>
                    </div>
                  ) : null}
                  <div>
                    <dt className="text-muted-foreground">Class</dt>
                    <dd className="font-medium">{classId === "none" || !classId ? "All classes of this grade" : availableClasses.find((c) => c.id === classId)?.className ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Subjects</dt>
                    <dd className="font-medium">{subjects.length}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Rooms</dt>
                    <dd className="font-medium">{selectedRoomIds.length}</dd>
                  </div>
                </dl>
                {formError ? (
                  <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                    {formError}
                  </p>
                ) : null}
                <p className="text-xs text-muted-foreground">
                  Clicking "Create exam" will create the exam and assign the selected rooms. Timetable by date and student/room seating are managed in the exam detail page after creation.
                </p>
              </CardContent>
            </Card>
          );
        }}
      </Stepper>

      {submitting ? (
        <p role="status" className="text-xs text-muted-foreground">Working…</p>
      ) : null}
    </div>
  );
}
