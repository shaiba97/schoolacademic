"use client";

import * as React from "react";
import { studentFullName } from "@/lib/api/mappers";
import type { ApiStudent } from "@/lib/api/types";
import { formatAcademicDate } from "@/components/academics/academic-utils";
import { GRADE_LABELS } from "@/components/academics/use-level-grade-track";

const GRADE_NAME_BY_NUMBER: Record<number, string> = {
  1: "FIRST", 2: "SECOND", 3: "THIRD", 6: "SIXTH", 7: "SEVENTH", 8: "EIGHTH", 9: "NINTH",
};

export type AdmissionVariant = "fresh" | "transfer" | "repeating" | "promoted";

export type PrintMode = "rgb" | "cmyk";

type LevelPalette = { text: string; bg: string; accent: string; soft: string };

const PALETTES: Record<string, LevelPalette> = {
  SECONDARY: { text: "#5C1A1B", bg: "#F5EFE6", accent: "#B8860B", soft: "#EFE6D8" },
  INTERMEDIATE: { text: "#1F3864", bg: "#EEF3FA", accent: "#B8860B", soft: "#E4ECF7" },
};

function paletteFor(level: string | null | undefined): LevelPalette {
  return PALETTES[level ?? "SECONDARY"] ?? PALETTES.SECONDARY;
}

function gradeLabel(student: ApiStudent) {
  const name = student.grade != null ? GRADE_NAME_BY_NUMBER[student.grade] : undefined;
  if (name) {
    const lbl = GRADE_LABELS[name as keyof typeof GRADE_LABELS];
    if (lbl) return lbl;
  }
  return student.grade != null ? `Grade ${student.grade}` : "—";
}

function levelLabel(level: string | null | undefined) {
  if (level === "SECONDARY") return "Secondary";
  if (level === "INTERMEDIATE") return "Intermediate";
  return level ?? "—";
}

const VARIANT_TITLE: Record<AdmissionVariant, string> = {
  fresh: "Admission Record",
  transfer: "Transfer Admission Record",
  repeating: "Repeating Grade — Admission Record",
  promoted: "Promotion — Admission Record",
};

const VARIANT_SUBTITLE: Record<AdmissionVariant, string> = {
  fresh: "Official admission of a new student",
  transfer: "Admission of a student transferred from another school",
  repeating: "Admission of a student repeating the same grade",
  promoted: "Admission of a student promoted to the next grade",
};

export function AdmissionPrint({
  student,
  variant = "fresh",
  mode = "rgb",
  schoolName = "Comboni Secondary School",
}: {
  student: ApiStudent;
  variant?: AdmissionVariant;
  mode?: PrintMode;
  schoolName?: string | null;
}) {
  const palette = paletteFor(student.educationLevel);
  const name = studentFullName(student);
  const roll = student.roleNumber ?? "—";
  const dob = formatAcademicDate(student.dateOfBirth);
  const gender = student.gender ? student.gender.charAt(0) + student.gender.slice(1).toLowerCase() : "—";
  const level = levelLabel(student.educationLevel);
  const grade = gradeLabel(student);
  const cls = (student as any).currentEnrollment?.schoolClass?.className ?? "—";
  const joined = formatAcademicDate(student.admissionDate ?? student.createdAt);
  const guardian = student.guardians?.[0]?.guardian;
  const guardianName = guardian ? [guardian.firstName, guardian.lastName].filter(Boolean).join(" ") : "—";
  const guardianPhone = guardian?.phone ?? "—";
  const isTransferred = !!student.isTransferred;

  const cmkyFilter = mode === "cmyk" ? "saturate(0.82) brightness(1.03)" : "none";

  const text = palette.text;
  const bg = palette.bg;
  const accent = palette.accent;
  const soft = palette.soft;

  return (
    <div
      className="mx-auto bg-white text-black"
      style={{
        width: "210mm",
        minHeight: "297mm",
        padding: "14mm",
        boxSizing: "border-box",
        filter: cmkyFilter,
        fontFamily: "IBM Plex Sans, Inter, system-ui, sans-serif",
      }}
    >
      {/* Ornamental border */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ border: `1.5px solid ${accent}`, margin: "8mm", borderRadius: "2px" }}
      />

      <div className="relative">
        {/* Header */}
        <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: accent }}>
          <div className="flex items-center gap-3">
            <div
              className="flex size-12 items-center justify-center rounded-full border-2 text-xs font-bold"
              style={{ borderColor: accent, color: text, background: soft }}
            >
              LOGO
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em]" style={{ color: text }}>
                {schoolName}
              </p>
              <p className="text-[10px] text-neutral-500" dir="rtl">
                مدرسة كومبوني الثانوية
              </p>
            </div>
          </div>
          <div className="text-end">
            <p className="text-[10px] uppercase tracking-widest text-neutral-500">Academic Affairs</p>
            <p className="text-[10px] text-neutral-500">Admissions Office</p>
          </div>
        </div>

        {/* Title */}
        <div className="mt-4 text-center">
          <h1 className="text-xl font-semibold tracking-wide" style={{ color: text }}>
            {VARIANT_TITLE[variant]}
          </h1>
          <p className="mt-1 text-[11px] text-neutral-500">{VARIANT_SUBTITLE[variant]}</p>
          <div className="mx-auto mt-2 h-0.5 w-24" style={{ background: accent }} />
        </div>

        {/* Photo + key details */}
        <div className="mt-5 grid grid-cols-[auto_1fr] gap-5">
          <div
            className="flex size-[600px] max-h-[32mm] max-w-[32mm] items-center justify-center border text-[10px] text-neutral-400"
            style={{ borderColor: accent, background: soft }}
          >
            <span>Photo 600×600</span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
            <Field label="Student name" value={name} />
            <Field label="Roll number" value={roll} mono />
            <Field label="Date of birth" value={dob} />
            <Field label="Gender" value={gender} />
            <Field label="Education level" value={level} />
            <Field label="Grade" value={grade} />
            <Field label="Class" value={cls} />
            <Field label="Admission date" value={joined} />
            <Field label="Enrollment type" value={isTransferred ? "Transfer" : "Regular"} />
            <Field label="Status" value={student.status} />
          </div>
        </div>

        {/* Guardian */}
        <div className="mt-4">
          <h2 className="text-[12px] font-semibold uppercase tracking-wide" style={{ color: text }}>
            Guardian / Parent
          </h2>
          <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1 border-t pt-2 text-[11px]" style={{ borderColor: soft }}>
            <Field label="Name" value={guardianName} />
            <Field label="Phone" value={guardianPhone} mono />
            <Field label="Relationship" value={student.guardians?.[0]?.relationship ?? "—"} />
            <Field label="Email" value={guardian?.email ?? "—"} />
          </div>
        </div>

        {/* Variant-specific block */}
        <div className="mt-4 rounded border p-3 text-[11px]" style={{ borderColor: soft, background: palette.bg }}>
          <h2 className="text-[12px] font-semibold" style={{ color: text }}>
            {variant === "fresh" && "Admission note"}
            {variant === "transfer" && "Transfer details"}
            {variant === "repeating" && "Repeating grade details"}
            {variant === "promoted" && "Promotion details"}
          </h2>
          <div className="mt-1 space-y-1 text-neutral-700">
            {variant === "fresh" && (
              <p>
                This certifies that {name} (roll number {roll}) has been admitted to {level} · {grade} at {schoolName},
                effective {joined}. All required documents have been received and verified.
              </p>
            )}
            {variant === "transfer" && (
              <>
                <p>Transferred from: {student.formerSchoolName ?? "—"}.</p>
                <p>Previous grade: {student.grade != null ? grade : "—"}.</p>
                <p>Transfer certificate received and filed.</p>
              </>
            )}
            {variant === "repeating" && (
              <p>
                {name} is repeating {grade} in {level}. Reason recorded on the student file. Teachers have been notified where assigned.
              </p>
            )}
            {variant === "promoted" && (
              <p>
                {name} has been promoted to {grade} in {level} following successful completion of the previous grade.
              </p>
            )}
          </div>
        </div>

        {/* Signatures */}
        <div className="mt-8 grid grid-cols-3 gap-4 text-[10px] text-neutral-600">
          <div className="text-center">
            <div className="mb-6 border-b border-neutral-400" />
            <p>Academic Affairs Officer</p>
          </div>
          <div className="flex items-center justify-center">
            <div
              className="flex size-20 items-center justify-center rounded-full border-2 border-dashed text-[9px] text-neutral-400"
              style={{ borderColor: accent }}
            >
              School Stamp
            </div>
          </div>
          <div className="text-center">
            <div className="mb-6 border-b border-neutral-400" />
            <p>Principal</p>
          </div>
        </div>

        {/* QR */}
        <div className="mt-4 flex items-center justify-between text-[9px] text-neutral-500">
          <div className="flex items-center gap-2">
            <div className="flex size-12 items-center justify-center border border-neutral-400 text-[8px] text-neutral-400">
              QR
            </div>
            <span>Verify: student:{roll}</span>
          </div>
          <p>Issued {formatAcademicDate(new Date().toISOString())}</p>
        </div>

        {/* Footer */}
        <div className="mt-3 border-t pt-2 text-center text-[9px] text-neutral-500" style={{ borderColor: soft }}>
          <p>{schoolName} · Academic Affairs Department</p>
          <p>Address line · Phone · Email · www.school.example</p>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex flex-col">
      <span className="text-[9px] uppercase tracking-wide text-neutral-500">{label}</span>
      <span className={mono ? "font-mono text-[11px]" : "text-[11px]"}>{value ?? "—"}</span>
    </div>
  );
}
