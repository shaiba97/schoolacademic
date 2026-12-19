"use client";

import * as React from "react";
import { studentFullName } from "@/lib/api/mappers";
import type { ApiStudent } from "@/lib/api/types";
import { formatAcademicDate } from "@/components/academics/academic-utils";
import { GRADE_LABELS } from "@/components/academics/use-level-grade-track";

const GRADE_NAME_BY_NUMBER: Record<number, string> = {
  1: "FIRST", 2: "SECOND", 3: "THIRD", 6: "SIXTH", 7: "SEVENTH", 8: "EIGHTH", 9: "NINTH",
};

const EDUCATION_PALETTES: Record<string, { text: string; bg: string; accent: string; soft: string }> = {
  SECONDARY: { text: "#5C1A1B", bg: "#F5EFE6", accent: "#B8860B", soft: "#EFE6D8" },
  INTERMEDIATE: { text: "#1F3864", bg: "#EEF3FA", accent: "#B8860B", soft: "#E4ECF7" },
};

function paletteFor(level: string | null | undefined) {
  return EDUCATION_PALETTES[level ?? "SECONDARY"] ?? EDUCATION_PALETTES.SECONDARY;
}

export function BonafidePrint({
  student,
  purpose = "scholarship",
  mode = "rgb",
  schoolName = "Comboni Secondary School",
}: {
  student: ApiStudent;
  purpose?: "scholarship" | "visa" | "bank" | "transport";
  mode?: "rgb" | "cmyk";
  schoolName?: string | null;
}) {
  const palette = paletteFor(student.educationLevel);
  const name = studentFullName(student);
  const roll = student.roleNumber ?? "—";
  const dob = formatAcademicDate(student.dateOfBirth);
  const gender = student.gender ? student.gender.charAt(0) + student.gender.slice(1).toLowerCase() : "—";
  const level = student.educationLevel ? student.educationLevel.charAt(0).toUpperCase() + student.educationLevel.slice(1) : "—";
  const grade = student.grade != null ? (GRADE_LABELS[student.grade as unknown as keyof typeof GRADE_LABELS] ?? `Grade ${student.grade}`) : "—";
  const cls = (student as any).currentEnrollment?.schoolClass?.className ?? "—";
  const issuedAt = formatAcademicDate(new Date().toISOString());
  const guardian = student.guardians?.[0]?.guardian;
  const guardianName = guardian ? `${guardian.firstName ?? ""} ${guardian.lastName ?? ""}`.trim() ?? "—" : "—";

  const cmkyFilter = mode === "cmyk" ? "saturate(0.82) brightness(1.03)" : "none";

  const text = palette.text;
  const bg = palette.bg;
  const accent = palette.accent;
  const soft = palette.soft;

  const purposeLabels: Record<string, string> = {
    scholarship: "Scholarship Application",
    visa: "Visa Application",
    bank: "Bank Account Opening",
    transport: "Transport Concession",
  };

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
            <p className="text-[10px] text-neutral-500">Verification Office</p>
          </div>
        </div>

        {/* Certificate title */}
        <div className="mt-4 text-center">
          <h1 className="text-xl font-semibold tracking-wide" style={{ color: text }}>
            Bonafide Certificate
          </h1>
          <p className="mt-1 text-[11px] text-neutral-500">
            {purposeLabels[purpose]}
          </p>
          <div className="mx-auto mt-2 h-0.5 w-24" style={{ background: accent }} />
        </div>

        {/* Student details */}
        <div className="mt-5 grid grid-cols-[auto_1fr] gap-5">
          <div
            className="flex size-[600px] max-h-[32mm] max-w-[32mm] items-center justify-center border text-[10px] text-neutral-400"
            style={{ borderColor: accent, background: soft }}
          >
            <span>Photo 600×600</span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
            <span className="font-medium uppercase text-neutral-500">Name</span>
            <span>{name}</span>
            <span className="font-medium uppercase text-neutral-500">Roll</span>
            <span>{roll}</span>
            <span className="font-medium uppercase text-neutral-500">Level</span>
            <span>{level}</span>
            <span className="font-medium uppercase text-neutral-500">Grade</span>
            <span>{grade}</span>
            <span className="font-medium uppercase text-neutral-500">Gender</span>
            <span>{gender}</span>
          </div>
        </div>

        {/* Purpose */}
        <div className="mt-4">
          <h2 className="text-[12px] font-semibold uppercase tracking-wide" style={{ color: text }}>
            Purpose
          </h2>
          <p className="mt-1 text-[11px] text-neutral-700">
            {purposeLabels[purpose]}
          </p>
        </div>

        {/* Guardian */}
        <div className="mt-4">
          <h2 className="text-[12px] font-semibold uppercase tracking-wide" style={{ color: text }}>
            Guardian / Parent
          </h2>
          <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1 border-t pt-2 text-[11px]" style={{ borderColor: soft }}>
            <span className="font-medium">{guardianName}</span>
            <span className="font-mono">{guardian?.phone ?? "—"}</span>
          </div>
        </div>

        {/* School footer */}
        <div className="mt-3 border-t pt-2 text-center text-[9px] text-neutral-500" style={{ borderColor: soft }}>
          <p>{schoolName} · Academic Affairs Department</p>
          <p>Address line · Phone · Email · www.school.example</p>
        </div>
      </div>
    </div>
  );
}