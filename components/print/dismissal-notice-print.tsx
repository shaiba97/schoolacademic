"use client";

import * as React from "react";
import { studentFullName } from "@/lib/api/mappers";
import type { ApiStudent } from "@/lib/api/types";
import { formatAcademicDate } from "@/components/academics/academic-utils";

const EDUCATION_PALETTES: Record<string, { text: string; bg: string; accent: string; soft: string }> = {
  SECONDARY: { text: "#5C1A1B", bg: "#F5EFE6", accent: "#B8860B", soft: "#EFE6D8" },
  INTERMEDIATE: { text: "#1F3864", bg: "#EEF3FA", accent: "#B8860B", soft: "#E4ECF7" },
};

function paletteFor(level: string | null | undefined) {
  return EDUCATION_PALETTES[level ?? "SECONDARY"] ?? EDUCATION_PALETTES.SECONDARY;
}

export function DismissalNoticePrint({
  student,
  reason = "disciplinary",
  effectiveDate,
  remarks,
  mode = "rgb",
  schoolName = "Comboni Secondary School",
}: {
  student: ApiStudent;
  reason?: "disciplinary" | "academic" | "financial" | "other";
  effectiveDate?: string;
  remarks?: string;
  mode?: "rgb" | "cmyk";
  schoolName?: string | null;
}) {
  const palette = paletteFor(student.educationLevel);
  const name = studentFullName(student);
  const roll = student.roleNumber ?? "—";
  const level = student.educationLevel ? student.educationLevel.charAt(0).toUpperCase() + student.educationLevel.slice(1) : "—";
  const grade = student.grade != null ? (student.grade as any) : "—";
  const cls = (student as any).currentEnrollment?.schoolClass?.className ?? "—";
  const issuedAt = formatAcademicDate(new Date().toISOString());
  const guardian = student.guardians?.[0]?.guardian;
  const guardianName = guardian ? `${guardian.firstName ?? ""} ${guardian.lastName ?? ""}`.trim() ?? "—" : "—";

  const cmkyFilter = mode === "cmyk" ? "saturate(0.82) brightness(1.03)" : "none";

  const text = palette.text;
  const bg = palette.bg;
  const accent = palette.accent;
  const soft = palette.soft;

  const reasonLabels: Record<string, string> = {
    disciplinary: "Disciplinary Dismissal",
    academic: "Academic Dismissal",
    financial: "Financial Dismissal",
    other: "Other",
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
            <p className="text-[10px] text-neutral-500">Discipline Office</p>
          </div>
        </div>

        {/* Title */}
        <div className="mt-4 text-center">
          <h1 className="text-xl font-semibold tracking-wide" style={{ color: text }}>
            Dismissal Notice
          </h1>
          <p className="mt-1 text-[11px] text-neutral-500">
            {reasonLabels[reason]}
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
            <span className="font-medium uppercase text-neutral-500">Class</span>
            <span>{cls}</span>
          </div>
        </div>

        {/* Reason and effective date */}
        <div className="mt-4">
          <h2 className="text-[12px] font-semibold uppercase tracking-wide" style={{ color: text }}>
            Reason
          </h2>
          <p className="mt-1 text-[11px] text-neutral-700">
            {reasonLabels[reason]}
          </p>
        </div>

        {effectiveDate && (
          <div className="mt-3">
            <h2 className="text-[12px] font-semibold uppercase tracking-wide" style={{ color: text }}>
              Effective Date
            </h2>
            <p className="mt-1 text-[11px] text-neutral-700">
              {formatAcademicDate(effectiveDate)}
            </p>
          </div>
        )}

        {remarks && (
          <div className="mt-3">
            <h2 className="text-[12px] font-semibold uppercase tracking-wide" style={{ color: text }}>
              Remarks
            </h2>
            <p className="mt-1 text-[11px] text-neutral-700">
              {remarks}
            </p>
          </div>
        )}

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

        {/* Footer */}
        <div className="mt-3 border-t pt-2 text-center text-[9px] text-neutral-500" style={{ borderColor: soft }}>
          <p>{schoolName} · Academic Affairs Department</p>
          <p>Address line · Phone · Email · www.school.example</p>
        </div>
      </div>
    </div>
  );
}