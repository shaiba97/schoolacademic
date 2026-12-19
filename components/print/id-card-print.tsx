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

export type IdCardVariant = "front" | "back";

function idCardVariantTitle(variant: IdCardVariant) {
  return variant === "front" ? "Student ID Card - Front" : "Student ID Card - Back";
}

export function IdCardPrint({
  student,
  variant = "front",
  mode = "rgb",
  schoolName = "Comboni Secondary School",
}: {
  student: ApiStudent;
  variant?: IdCardVariant;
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
  const joined = formatAcademicDate(student.admissionDate ?? student.createdAt ?? new Date().toISOString());
  const guardian = student.guardians?.[0]?.guardian;
  const guardianName = guardian ? `${guardian.firstName ?? ""} ${guardian.lastName ?? ""}`.trim() ?? "—" : "—";
  const guardianPhone = guardian?.phone ?? "—";
  const isTransferred = !!student.isTransferred;

  const cmkyFilter = mode === "cmyk" ? "saturate(0.82) brightness(1.03)" : "none";

  const text = palette.text;
  const bg = palette.bg;
  const accent = palette.accent;
  const soft = palette.soft;

  const front = (
    <div
      className="mx-auto bg-white text-black"
      style={{
        width: "85.6mm",
        height: "54mm",
        padding: "6mm",
        boxSizing: "border-box",
        filter: cmkyFilter,
        fontFamily: "IBM Plex Sans, Inter, system-ui, sans-serif",
        borderRadius: "2px",
      }}
    >
      <div
        className="absolute inset-0 pointer-events-none rounded-2xl"
        style={{ border: `1.5px solid ${accent}`, background: "url('/images/school-logo.svg') center/contain no-repeat" }}
      />

      {/* Photo area */}
      <div
        className="rounded-2xl bg-neutral-200 p-2 mb-3"
        style={{ width: "32mm", height: "32mm", border: `1px solid ${accent}` }}
      >
        <span className="text-[9px] text-neutral-400">Photo 40×54</span>
      </div>

      {/* Key details grid */}
      <div className="grid grid-cols-2 gap-2 text-[9px] text-neutral-600">
        <div>
          <span className="uppercase tracking-widest text-neutral-500">Name</span>
          <span className="font-medium">{name}</span>
        </div>
        <div>
          <span className="uppercase tracking-widest text-neutral-500">ID</span>
          <span className="font-mono font-medium">{roll}</span>
        </div>
        <div>
          <span className="uppercase tracking-widest text-neutral-500">Level</span>
          <span>{level}</span>
        </div>
        <div>
          <span className="uppercase tracking-widest text-neutral-500">Grade</span>
          <span>{grade}</span>
        </div>
        <div>
          <span className="uppercase tracking-widest text-neutral-500">Class</span>
          <span>{cls}</span>
        </div>
        <div>
          <span className="uppercase tracking-widest text-neutral-500">DOB</span>
          <span>{dob}</span>
        </div>
      </div>

      {/* Guardian info */}
      <div className="mt-3 grid grid-cols-2 gap-1 text-[8px]">
        <div>
          <span className="uppercase text-neutral-500">Guardian</span>
          <span>{guardianName}</span>
        </div>
        <div>
          <span className="uppercase text-neutral-500">Phone</span>
          <span className="font-mono">{guardianPhone}</span>
        </div>
      </div>

      {/* School name */}
      <div className="mt-3 text-center text-[8px] text-neutral-500">
        {schoolName}
      </div>

      {/* QR / barcode */}
      <div className="mt-3 flex justify-center">
        <span className="text-[7px] text-neutral-500">QR / {roll}</span>
      </div>

      {/* Validity */}
      <div className="mt-3 text-center text-[7px] text-neutral-500">
        Valid until: {formatAcademicDate(new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString())}
      </div>
    </div>
  );

  const back = (
    <div
      className="mx-auto bg-white text-black"
      style={{
        width: "85.6mm",
        height: "54mm",
        padding: "6mm",
        boxSizing: "border-box",
        filter: cmkyFilter,
        fontFamily: "IBM Plex Sans, Inter, system-ui, sans-serif",
        borderRadius: "2px",
        direction: "rtl",
      }}
    >
      <div
        className="absolute inset-0 pointer-events-none rounded-2xl"
        style={{ border: `1.5px solid ${accent}`, background: "url('/images/school-logo.svg') center/contain no-repeat" }}
      />

      {/* Emergency contact */}
      <div className="mt-3 grid grid-cols-2 gap-2 text-[8px]">
        <div>
          <span className="uppercase text-neutral-500">Emergency</span>
          <span>+249 91 234 5678</span>
        </div>
        <div>
          <span className="uppercase text-neutral-500">Relationship</span>
          <span>Guardian</span>
        </div>
      </div>

      {/* Return address */}
      <div className="mt-3 text-center text-[7px] text-neutral-500">
        Comboni Secondary School<br/>
        P.O. Box 1234<br/>
        Khartoum, Sudan
      </div>

      {/* School logo placeholder */}
      <div className="mt-3 flex justify-center">
        <span className="text-[7px] text-neutral-500">School Stamp</span>
      </div>
    </div>
  );

  return variant === "front" ? front : back;
}