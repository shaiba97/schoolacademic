"use client";

import * as React from "react";
import type { ApiExam, ApiRoomAssignment, ApiRoomStudent, ApiTimetableSlot } from "@/lib/api/types";

const EDUCATION_PALETTES: Record<string, { text: string; bg: string; accent: string; soft: string }> = {
  SECONDARY: { text: "#5C1A1B", bg: "#F5EFE6", accent: "#B8860B", soft: "#EFE6D8" },
  INTERMEDIATE: { text: "#1F3864", bg: "#EEF3FA", accent: "#B8860B", soft: "#E4ECF7" },
};

function paletteFor(level: string | null | undefined) {
  return EDUCATION_PALETTES[level ?? "SECONDARY"] ?? EDUCATION_PALETTES.SECONDARY;
}

function formatDuration(start: string, end: string): string {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  const mins = eh * 60 + em - (sh * 60 + sm);
  if (mins <= 0) return "—";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function HallTicketPrint({
  exam,
  room,
  student,
  slots = [],
  mode = "rgb",
  schoolName = "Comboni Secondary School",
}: {
  exam: ApiExam;
  room: ApiRoomAssignment;
  student: ApiRoomStudent;
  slots?: ApiTimetableSlot[];
  mode?: "rgb" | "cmyk";
  schoolName?: string | null;
}) {
  const palette = paletteFor(null);
  const name = student.student ? `${student.student.firstName} ${student.student.lastName ?? ""}`.trim() : student.studentId.slice(0, 8);
  const roll = student.student?.roleNumber ?? "—";
  const seat = student.seatOrder;
  const hallName = room.hall?.name ?? "Hall";
  const examName = exam.name;
  const cmkyFilter = mode === "cmyk" ? "saturate(0.82) brightness(1.03)" : "none";

  const text = palette.text;
  const accent = palette.accent;
  const soft = palette.soft;

  return (
    <div
      className="mx-auto bg-white text-black relative"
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
        className="absolute pointer-events-none"
        style={{ border: `1.5px solid ${accent}`, margin: "8mm", inset: "8mm", borderRadius: "2px" }}
      />

      {/* Faint watermark */}
      <div
        className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-[0.04]"
        style={{ fontSize: "60px", fontWeight: 700, color: accent, transform: "rotate(-30deg)" }}
      >
        {schoolName}
      </div>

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
              <p className="text-[11px] uppercase tracking-[0.18em] font-semibold" style={{ color: text }}>
                {schoolName}
              </p>
              <p className="text-[10px] text-neutral-500" dir="rtl">
                مدرسة كومبوني الثانوية
              </p>
            </div>
          </div>
          <div className="text-end">
            <p className="text-[10px] uppercase tracking-widest text-neutral-500">Academic Affairs</p>
            <p className="text-[10px] text-neutral-500">Examination Center</p>
          </div>
        </div>

        {/* Title */}
        <div className="mt-4 text-center">
          <h1 className="text-xl font-semibold tracking-wide" style={{ color: text }}>
            Examination Hall Ticket
          </h1>
          <p className="mt-1 text-[11px] text-neutral-500">
            {examName}
          </p>
          <div className="mx-auto mt-2 h-0.5 w-24" style={{ background: accent }} />
        </div>

        {/* Student + room info */}
        <div className="mt-5 grid grid-cols-[auto_1fr] gap-5">
          <div
            className="flex size-[32mm] items-center justify-center border text-[10px] text-neutral-400"
            style={{ borderColor: accent, background: soft }}
          >
            Photo
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
            <span className="font-medium uppercase text-neutral-500">Student Name</span>
            <span className="font-semibold">{name}</span>
            <span className="font-medium uppercase text-neutral-500">Student ID</span>
            <span className="font-mono">{roll}</span>
            <span className="font-medium uppercase text-neutral-500">Room</span>
            <span>{hallName}</span>
            <span className="font-medium uppercase text-neutral-500">Seat Number</span>
            <span className="font-mono font-semibold">{seat}</span>
            <span className="font-medium uppercase text-neutral-500">Exam Dates</span>
            <span className="font-mono text-[10px]">
              {exam.startsOn?.slice(0, 10) ?? "—"} → {exam.endsOn?.slice(0, 10) ?? "—"}
            </span>
          </div>
        </div>

        {/* Subjects table */}
        <div className="mt-5">
          <h2 className="text-[12px] font-semibold uppercase tracking-wide mb-2" style={{ color: text }}>
            Subjects Schedule
          </h2>
          {slots.length === 0 ? (
            <p className="text-[11px] text-neutral-500">No subjects scheduled.</p>
          ) : (
            <table className="w-full text-[10px] border-collapse">
              <thead>
                <tr style={{ background: soft }}>
                  <th className="border px-2 py-1 text-start" style={{ borderColor: accent }}>Date</th>
                  <th className="border px-2 py-1 text-start" style={{ borderColor: accent }}>Subject</th>
                  <th className="border px-2 py-1 text-center" style={{ borderColor: accent }}>Start</th>
                  <th className="border px-2 py-1 text-center" style={{ borderColor: accent }}>End</th>
                  <th className="border px-2 py-1 text-center" style={{ borderColor: accent }}>Duration</th>
                </tr>
              </thead>
              <tbody>
                {slots.map((slot) => (
                  <tr key={slot.id}>
                    <td className="border px-2 py-1 font-mono" style={{ borderColor: accent }}>{slot.date.slice(0, 10)}</td>
                    <td className="border px-2 py-1">{slot.examSubject?.classSubject?.subject?.name ?? "Subject"}</td>
                    <td className="border px-2 py-1 text-center font-mono">{slot.startTime}</td>
                    <td className="border px-2 py-1 text-center font-mono">{slot.endTime}</td>
                    <td className="border px-2 py-1 text-center font-mono">{formatDuration(slot.startTime, slot.endTime)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Instructions */}
        <div className="mt-5">
          <h2 className="text-[12px] font-semibold uppercase tracking-wide mb-1" style={{ color: text }}>
            Instructions
          </h2>
          <ul className="text-[10px] text-neutral-700 space-y-0.5 list-disc ps-4">
            <li>Bring this hall ticket to every examination session.</li>
            <li>Arrive at the examination hall at least 15 minutes before the start time.</li>
            <li>No electronic devices, notes, or unauthorized materials are allowed.</li>
            <li>Present your student ID along with this hall ticket for verification.</li>
          </ul>
        </div>

        {/* Signatures */}
        <div className="mt-8 grid grid-cols-2 gap-6 text-[10px]">
          <div className="text-center">
            <div className="border-t pt-1" style={{ borderColor: accent }} />
            <p className="mt-1 text-neutral-500">Invigilator Signature</p>
          </div>
          <div className="text-center">
            <div className="border-t pt-1" style={{ borderColor: accent }} />
            <p className="mt-1 text-neutral-500">Principal Signature &amp; Stamp</p>
          </div>
        </div>

        {/* Circular stamp area */}
        <div className="mt-4 flex justify-center">
          <div
            className="flex size-20 items-center justify-center rounded-full border-2 text-[8px] text-center text-neutral-400"
            style={{ borderColor: accent, color: text }}
          >
            SCHOOL STAMP
          </div>
        </div>

        {/* QR code placeholder */}
        <div className="mt-4 flex items-center justify-between text-[9px] text-neutral-500">
          <div
            className="flex size-16 items-center justify-center border text-[8px] text-neutral-400"
            style={{ borderColor: accent }}
          >
            QR
          </div>
          <div className="text-end">
            <p>{schoolName} · Academic Affairs Department</p>
            <p>Generated on {new Date().toLocaleDateString()}</p>
          </div>
        </div>
      </div>
    </div>
  );
}