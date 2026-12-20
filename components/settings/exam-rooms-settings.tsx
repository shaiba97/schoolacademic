/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import * as React from "react";
import { DoorOpen, Pencil, Plus, Printer, Shuffle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { useI18n } from "@/lib/i18n/locale-provider";
import { createHall, deleteHall, listHalls, updateHall } from "@/lib/api/halls";
import { listClasses } from "@/lib/api/classes";
import { generateRoomSeating, listExamRooms, listExams, type RoomSeatingResult } from "@/lib/api/exams";
import type { ApiExam, ApiHall, ApiRoomAssignment, ApiSchoolClass } from "@/lib/api/types";
import { academicErrorMessage } from "@/components/academics/academic-utils";
import { cn } from "@/lib/utils";

function deriveGrid(seats: number) {
  const count = Math.max(1, Math.floor(seats));
  const columns = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / columns);
  return { rows, columns };
}

function groupColor(group: string): { bg: string; border: string } {
  let hash = 0;
  for (let i = 0; i < group.length; i += 1) hash = (hash * 31 + group.charCodeAt(i)) >>> 0;
  const hue = hash % 360;
  return {
    bg: `hsl(${hue} 70% 92%)`,
    border: `hsl(${hue} 55% 55%)`,
  };
}

function shortName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 1) return name;
  return `${parts[0]} ${parts[parts.length - 1][0] ?? ""}.`;
}

type RoomForm = {
  id: string | null;
  classroomId: string;
  name: string;
  seatsPerExam: string;
  rows: string;
  columns: string;
};

export function ExamRoomsSettings() {
  const { t } = useI18n();
  const [halls, setHalls] = React.useState<ApiHall[]>([]);
  const [classes, setClasses] = React.useState<ApiSchoolClass[]>([]);
  const [exams, setExams] = React.useState<ApiExam[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");
  const [form, setForm] = React.useState<RoomForm | null>(null);
  const [formError, setFormError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<ApiHall | null>(null);

  // Seating preview state
  const [examId, setExamId] = React.useState("");
  const [rooms, setRooms] = React.useState<ApiRoomAssignment[]>([]);
  const [roomId, setRoomId] = React.useState("");
  const [seating, setSeating] = React.useState<RoomSeatingResult | null>(null);
  const [seatingBusy, setSeatingBusy] = React.useState(false);
  const [seatingError, setSeatingError] = React.useState("");
  const [roomsLoading, setRoomsLoading] = React.useState(false);

  const load = React.useCallback(async () => {
    try {
      const [h, c, e] = await Promise.all([
        listHalls(),
        listClasses({ page: 1, limit: 100 }),
        listExams({ page: 1, limit: 100 }),
      ]);
      setHalls(h);
      setClasses(c.data);
      setExams(e.data);
    } catch (cause) {
      setError(academicErrorMessage(cause, t("settings.tpl.loadFailed")));
    } finally {
      setLoading(false);
    }
  }, [t]);

  React.useEffect(() => {
    void load();
  }, [load]);

  React.useEffect(() => {
    if (!examId) {
      setRooms([]);
      setRoomId("");
      setSeating(null);
      setSeatingError("");
      return;
    }
    setRoomsLoading(true);
    setSeating(null);
    setSeatingError("");
    listExamRooms(examId)
      .then((list) => {
        setRooms(list);
        setRoomId(list[0]?.id ?? "");
      })
      .catch((cause) => setSeatingError(academicErrorMessage(cause, t("settings.tpl.loadFailed"))))
      .finally(() => setRoomsLoading(false));
  }, [examId, t]);

  const classroomOf = (hall: ApiHall) => classes.find((c) => c.id === hall.classroomId) ?? null;

  function openCreate() {
    setFormError("");
    setNotice("");
    setForm({ id: null, classroomId: "", name: "", seatsPerExam: "", rows: "", columns: "" });
  }

  function openEdit(hall: ApiHall) {
    setFormError("");
    setNotice("");
    const seats = hall.seatsPerExam ?? hall.capacity;
    const grid = hall.rows && hall.columns ? { rows: hall.rows, columns: hall.columns } : deriveGrid(seats);
    setForm({
      id: hall.id,
      classroomId: hall.classroomId ?? "",
      name: hall.name,
      seatsPerExam: String(seats),
      rows: String(grid.rows),
      columns: String(grid.columns),
    });
  }

  const selectedClass = form ? classes.find((c) => c.id === form.classroomId) ?? null : null;

  function onClassroomChange(classId: string) {
    if (!form) return;
    const classroom = classes.find((c) => c.id === classId) ?? null;
    const capacity = classroom?.capacity ?? undefined;
    const seats = capacity ?? (Number(form.seatsPerExam) || 30);
    const grid = deriveGrid(seats);
    setForm({
      ...form,
      classroomId: classId,
      name: form.name || (classroom ? `${classroom.className} Exam Room` : ""),
      seatsPerExam: String(seats),
      rows: String(grid.rows),
      columns: String(grid.columns),
    });
  }

  const formSeats = form ? Number(form.seatsPerExam) : 0;
  const formRows = form ? Number(form.rows) : 0;
  const formColumns = form ? Number(form.columns) : 0;
  const classCapacity = selectedClass?.capacity ?? null;

  function validateForm(): string {
    if (!form) return "";
    if (!form.classroomId || !selectedClass) return t("settings.tpl.examRooms.classroomRequired");
    if (!form.name.trim()) return t("settings.tpl.examRooms.nameRequired");
    if (!Number.isInteger(formSeats) || formSeats < 1) return t("settings.tpl.examRooms.seatsRange", { capacity: classCapacity ?? 999 });
    if (classCapacity != null && formSeats > classCapacity) {
      return t("settings.tpl.examRooms.seatsRange", { capacity: classCapacity });
    }
    if (!Number.isInteger(formRows) || formRows < 1 || !Number.isInteger(formColumns) || formColumns < 1) {
      return t("settings.tpl.examRooms.gridTooSmall", { seats: formSeats });
    }
    if (formRows * formColumns < formSeats) {
      return t("settings.tpl.examRooms.gridTooSmall", { seats: formSeats });
    }
    return "";
  }

  async function saveRoom(event: React.FormEvent) {
    event.preventDefault();
    if (!form) return;
    const validation = validateForm();
    if (validation) {
      setFormError(validation);
      return;
    }
    setBusy(true);
    setFormError("");
    try {
      const payload = {
        name: form.name.trim(),
        capacity: classCapacity ?? formSeats,
        classroomId: form.classroomId,
        seatsPerExam: formSeats,
        rows: formRows,
        columns: formColumns,
      };
      const saved = form.id ? await updateHall(form.id, payload) : await createHall(payload);
      setHalls((current) =>
        form.id ? current.map((h) => (h.id === saved.id ? saved : h)) : [...current, saved],
      );
      setForm(null);
      setNotice(t("settings.tpl.examRooms.saved"));
    } catch (cause) {
      setFormError(academicErrorMessage(cause, t("settings.tpl.examRooms.saveFailed")));
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    setError("");
    try {
      await deleteHall(deleteTarget.id);
      setHalls((current) => current.filter((h) => h.id !== deleteTarget.id));
      setNotice(t("settings.tpl.examRooms.deleted"));
      setDeleteTarget(null);
    } catch (cause) {
      setError(academicErrorMessage(cause, t("settings.tpl.examRooms.deleteFailed")));
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  }

  async function runSeating(seed?: number) {
    if (!examId || !roomId) {
      setSeatingError(t("settings.tpl.seating.selectFirst"));
      return;
    }
    setSeatingBusy(true);
    setSeatingError("");
    try {
      const result = await generateRoomSeating(examId, roomId, seed !== undefined ? { seed } : {});
      setSeating(result);
    } catch (cause) {
      setSeatingError(academicErrorMessage(cause, t("settings.tpl.seating.failedToGenerate")));
    } finally {
      setSeatingBusy(false);
    }
  }

  function printSeating() {
    if (!seating) return;
    const exam = exams.find((e) => e.id === examId);
    const room = rooms.find((r) => r.id === roomId);
    const rows = seating.seats
      .filter((cell): cell is NonNullable<typeof cell> => cell !== null)
      .map(
        (cell) =>
          `<tr><td>${cell.row}</td><td>${cell.column}</td><td>${escape(cell.studentName)}</td><td>${escape(cell.group)}</td></tr>`,
      )
      .join("");
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escape(t("settings.tpl.seating.printTitle"))}</title>
      <style>
        @page { size: A4 portrait; margin: 14mm; }
        body { font-family: "IBM Plex Sans", Arial, sans-serif; color: #111; }
        h1 { font-size: 18px; margin: 0 0 4px; }
        p { margin: 0 0 10px; color: #444; font-size: 12px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        th, td { border: 1px solid #999; padding: 5px 6px; text-align: start; }
        th { background: #f1f1f1; }
      </style></head><body>
      <h1>${escape(t("settings.tpl.seating.printTitle"))}</h1>
      <p>${escape(exam?.name ?? "")} · ${escape(room?.hall?.name ?? seating.roomName)} · ${escape(t("settings.tpl.seating.seed"))}: ${seating.seed}</p>
      <table><thead><tr><th>${escape(t("settings.tpl.seating.row"))}</th><th>${escape(t("settings.tpl.seating.seat"))}</th><th>${escape(t("settings.tpl.seating.student"))}</th><th>${escape(t("settings.tpl.seating.group"))}</th></tr></thead><tbody>${rows}</tbody></table>
      </body></html>`;
    const win = window.open("", "_blank", "noopener,noreferrer,width=900,height=700");
    if (!win) return;
    win.document.write(html);
    win.document.close();
    win.focus();
    win.print();
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">{t("settings.tpl.loading")}</p>;
  }

  const groups = seating ? [...new Set(seating.assignments.map((a) => a.group))] : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">{t("settings.tpl.examRooms.title")}</h3>
          <p className="text-sm text-muted-foreground">{t("settings.tpl.examRooms.desc")}</p>
        </div>
        <Button type="button" onClick={openCreate}>
          <Plus className="size-4" />
          {t("settings.tpl.examRooms.create")}
        </Button>
      </div>

      {error ? (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? <p className="text-sm text-success">{notice}</p> : null}

      {halls.length === 0 ? (
        <div className="rounded-lg border bg-card p-6 text-center text-sm text-muted-foreground">
          <DoorOpen className="mx-auto mb-2 size-6" />
          {t("settings.tpl.examRooms.noRooms")}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-start">{t("settings.tpl.examRooms.roomName")}</th>
                <th className="px-3 py-2 text-start">{t("settings.tpl.examRooms.classCol")}</th>
                <th className="px-3 py-2 text-start">{t("settings.tpl.examRooms.seatsCol")}</th>
                <th className="px-3 py-2 text-start">{t("settings.tpl.examRooms.gridCol")}</th>
                <th className="px-3 py-2 text-end">{t("common.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {halls.map((hall) => {
                const classroom = classroomOf(hall);
                const seats = hall.seatsPerExam ?? hall.capacity;
                const grid =
                  hall.rows && hall.columns ? `${hall.rows} × ${hall.columns}` : deriveGrid(seats);
                return (
                  <tr key={hall.id}>
                    <td className="px-3 py-2 font-medium">{hall.name}</td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {classroom ? classroom.className : "—"}
                      {classroom?.capacity != null ? ` (${classroom.capacity})` : ""}
                    </td>
                    <td className="px-3 py-2 tabular-nums">{seats}</td>
                    <td className="px-3 py-2 tabular-nums">
                      {typeof grid === "string" ? grid : `${grid.rows} × ${grid.columns}`}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex justify-end gap-1">
                        <Button type="button" size="icon-sm" variant="ghost" onClick={() => openEdit(hall)} aria-label={t("settings.tpl.examRooms.edit")}>
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button type="button" size="icon-sm" variant="ghost" onClick={() => setDeleteTarget(hall)} aria-label={t("settings.tpl.examRooms.delete")}>
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {deleteTarget ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
          <p>{t("settings.tpl.examRooms.deleteConfirm")}</p>
          <p className="mt-1 font-medium">{deleteTarget.name}</p>
          <div className="mt-3 flex gap-2">
            <Button type="button" variant="destructive" size="sm" disabled={busy} onClick={() => void confirmDelete()}>
              {t("common.delete")}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setDeleteTarget(null)}>
              {t("common.cancel")}
            </Button>
          </div>
        </div>
      ) : null}

      {form ? (
        <form onSubmit={(event) => void saveRoom(event)} className="space-y-3 rounded-lg border bg-card p-4">
          <h4 className="text-sm font-semibold">
            {form.id ? t("settings.tpl.examRooms.edit") : t("settings.tpl.examRooms.create")}
          </h4>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="room-classroom">{t("settings.tpl.examRooms.classroom")}</Label>
              <NativeSelect
                id="room-classroom"
                value={form.classroomId}
                onChange={(event) => onClassroomChange(event.target.value)}
              >
                <option value="">{t("settings.tpl.examRooms.selectClassroom")}</option>
                {classes.map((classroom) => (
                  <option key={classroom.id} value={classroom.id}>
                    {classroom.className} —{" "}
                    {classroom.capacity != null
                      ? t("settings.tpl.examRooms.classroomCapacity", { capacity: classroom.capacity })
                      : t("settings.tpl.examRooms.noCapacity")}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="room-name">{t("settings.tpl.examRooms.roomName")}</Label>
              <Input
                id="room-name"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Grade 1 Exam Room"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="room-seats">{t("settings.tpl.examRooms.seatsPerExam")}</Label>
              <Input
                id="room-seats"
                type="number"
                min={1}
                max={classCapacity ?? undefined}
                value={form.seatsPerExam}
                onChange={(event) => setForm({ ...form, seatsPerExam: event.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="room-rows">{t("settings.tpl.examRooms.rows")}</Label>
              <Input
                id="room-rows"
                type="number"
                min={1}
                max={60}
                value={form.rows}
                onChange={(event) => setForm({ ...form, rows: event.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="room-cols">{t("settings.tpl.examRooms.columns")}</Label>
              <Input
                id="room-cols"
                type="number"
                min={1}
                max={60}
                value={form.columns}
                onChange={(event) => setForm({ ...form, columns: event.target.value })}
              />
            </div>
            <div className="flex items-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const grid = deriveGrid(Number(form.seatsPerExam) || 1);
                  setForm({ ...form, rows: String(grid.rows), columns: String(grid.columns) });
                }}
              >
                {t("settings.tpl.examRooms.deriveGrid")}
              </Button>
            </div>
          </div>
          {classCapacity != null ? (
            <p className="text-xs text-muted-foreground">
              {t("settings.tpl.examRooms.seatsHint", { capacity: classCapacity })}
            </p>
          ) : null}
          <p className="text-xs text-muted-foreground">
            {t("settings.tpl.examRooms.gridHint", { seats: formSeats || 0 })}
          </p>
          {formError ? (
            <p className="text-sm text-destructive" role="alert">
              {formError}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy}>
              {busy ? t("settings.tpl.saving") : t("settings.tpl.save")}
            </Button>
            <Button type="button" variant="outline" onClick={() => setForm(null)}>
              {t("common.cancel")}
            </Button>
          </div>
        </form>
      ) : null}

      {/* Seating randomizer */}
      <div className="space-y-4 rounded-lg border bg-card p-4">
        <div>
          <h3 className="text-base font-semibold">{t("settings.tpl.seating.title")}</h3>
          <p className="text-sm text-muted-foreground">{t("settings.tpl.seating.desc")}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto]">
          <div className="space-y-1.5">
            <Label htmlFor="seating-exam">{t("settings.tpl.seating.exam")}</Label>
            <NativeSelect id="seating-exam" value={examId} onChange={(event) => setExamId(event.target.value)}>
              <option value="">{t("settings.tpl.seating.selectExam")}</option>
              {exams.map((exam) => (
                <option key={exam.id} value={exam.id}>
                  {exam.name}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="seating-room">{t("settings.tpl.seating.room")}</Label>
            <NativeSelect
              id="seating-room"
              value={roomId}
              disabled={!examId || roomsLoading || rooms.length === 0}
              onChange={(event) => {
                setRoomId(event.target.value);
                setSeating(null);
                setSeatingError("");
              }}
            >
              {rooms.length === 0 ? <option value="">{t("settings.tpl.seating.selectRoom")}</option> : null}
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.hall?.name ?? room.hallId} ({room.students?.length ?? 0})
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="flex items-end gap-2">
            <Button type="button" disabled={seatingBusy || !examId || !roomId} onClick={() => void runSeating()}>
              {t("settings.tpl.seating.generate")}
            </Button>
            {seating ? (
              <Button type="button" variant="outline" disabled={seatingBusy} onClick={() => void runSeating()}>
                <Shuffle className="size-4" />
                {t("settings.tpl.seating.reshuffle")}
              </Button>
            ) : null}
          </div>
        </div>
        {examId && !roomsLoading && rooms.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t("settings.tpl.seating.noExamRooms")}</p>
        ) : null}
        {seatingError ? (
          <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
            {seatingError}
          </p>
        ) : null}

        {seating ? (
          <div className="space-y-3">
            {!seating.feasible ? (
              <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
                {t("settings.tpl.seating.infeasible", { reason: seating.error ?? "" })}
              </p>
            ) : !seating.ok ? (
              <p className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm" role="alert">
                {t("settings.tpl.seating.failed", { count: seating.violations.length })}
              </p>
            ) : (
              <p className="text-sm text-success">{t("settings.tpl.seating.valid")}</p>
            )}

            {seating.assignments.length > 0 ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>
                    {seating.roomName} · {seating.rows} × {seating.columns} · {t("settings.tpl.seating.seed")}:{" "}
                    <span className="font-mono">{seating.seed}</span> · {t("settings.tpl.seating.students")}:{" "}
                    {seating.assignments.length}
                  </span>
                  <Button type="button" size="sm" variant="outline" onClick={printSeating}>
                    <Printer className="size-3.5" />
                    {t("settings.tpl.seating.print")}
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  {groups.map((group) => {
                    const color = groupColor(group);
                    return (
                      <span
                        key={group}
                        className="inline-flex items-center gap-1.5 rounded-md border px-2 py-1"
                        style={{ background: color.bg, borderColor: color.border }}
                      >
                        <span className="font-medium">{group}</span>
                      </span>
                    );
                  })}
                </div>
                <div className="overflow-x-auto rounded-lg border p-3">
                  <div
                    className="grid gap-1.5"
                    style={{ gridTemplateColumns: `repeat(${seating.columns}, minmax(72px, 1fr))` }}
                  >
                    {seating.seats.map((cell, index) => {
                      if (!cell) {
                        return (
                          <div
                            key={`empty-${index}`}
                            className="flex min-h-14 items-center justify-center rounded-md border border-dashed text-[10px] text-muted-foreground"
                          >
                            {t("settings.tpl.seating.emptySeat")}
                          </div>
                        );
                      }
                      const color = groupColor(cell.group);
                      const inConflict = seating.violations.some(
                        (v) => v.a.studentId === cell.studentId || v.b.studentId === cell.studentId,
                      );
                      return (
                        <div
                          key={cell.studentId}
                          className={cn(
                            "flex min-h-14 flex-col justify-center rounded-md border px-1.5 py-1 text-[11px] leading-tight",
                            inConflict && "ring-2 ring-destructive",
                          )}
                          style={{ background: color.bg, borderColor: color.border }}
                          title={`${cell.studentName} · ${cell.group}`}
                        >
                          <span className="font-mono text-[9px] text-muted-foreground">
                            {cell.row}-{cell.column}
                          </span>
                          <span className="truncate font-medium">{shortName(cell.studentName)}</span>
                          <span className="truncate text-[9px] opacity-70">{cell.group}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                {seating.violations.length > 0 ? (
                  <ul className="space-y-1 text-xs text-destructive">
                    {seating.violations.map((v, index) => (
                      <li key={index}>
                        {v.a.studentName} ({v.a.row}-{v.a.column}) ↔ {v.b.studentName} ({v.b.row}-{v.b.column}) ·{" "}
                        {v.a.group}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function escape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
