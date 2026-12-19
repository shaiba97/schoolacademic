"use client";

import * as React from "react";
import { Printer, Ticket } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { getExam, listExams, listExamRooms } from "@/lib/api/exams";
import { listExamSlots } from "@/lib/api/scheduling";
import type { ApiExam, ApiRoomAssignment, ApiTimetableSlot } from "@/lib/api/types";
import { HallTicketPrint } from "@/components/print/hall-ticket-print";
import { academicErrorMessage } from "@/components/academics/academic-utils";

export function HallTicketsClient() {
  const [exams, setExams] = React.useState<ApiExam[]>([]);
  const [examId, setExamId] = React.useState("");
  const [examName, setExamName] = React.useState("");
  const [rooms, setRooms] = React.useState<ApiRoomAssignment[]>([]);
  const [slots, setSlots] = React.useState<ApiTimetableSlot[]>([]);
  const [roomId, setRoomId] = React.useState("");
  const [mode, setMode] = React.useState<"rgb" | "cmyk">("rgb");
  const [loading, setLoading] = React.useState(true);
  const [roomsLoading, setRoomsLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    listExams({ page: 1, limit: 100 })
      .then((res) => setExams(res.data))
      .catch((cause) => setError(academicErrorMessage(cause, "Unable to load exams")))
      .finally(() => setLoading(false));
  }, []);

  async function handleExamChange(id: string) {
    setExamId(id);
    setRoomId("");
    setRooms([]);
    const exam = exams.find((e) => e.id === id);
    setExamName(exam?.name ?? "");
    if (!id) return;
    setRoomsLoading(true);
    try {
      const [full, assigned, slotList] = await Promise.all([getExam(id), listExamRooms(id), listExamSlots(id).catch(() => [] as ApiTimetableSlot[])]);
      setExamName(full.name);
      setRooms(assigned);
      setSlots(slotList);
      if (assigned.length === 1) setRoomId(assigned[0].id);
    } catch (cause) {
      setError(academicErrorMessage(cause, "Unable to load rooms"));
    } finally {
      setRoomsLoading(false);
    }
  }

  const room = rooms.find((r) => r.id === roomId);
  const students = React.useMemo(() => [...(room?.students ?? [])], [room]);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Examination Center · Room Tickets
        </p>
        <h1 className="text-xl font-semibold tracking-tight mt-1">Hall Tickets</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Tickets generate only for seated students. Pick an exam and a room, then print.
        </p>
      </div>

      {error ? (
        <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-12 w-full" />
        </div>
      ) : exams.length === 0 ? (
        <EmptyState
          title="No exams yet"
          description="Create an exam and assign rooms before generating hall tickets."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 print:hidden">
<div className="space-y-2">
              <span className="text-sm font-medium">Exam</span>
              <Select value={examId} onValueChange={(v) => void handleExamChange(v)}>
                <SelectTrigger><SelectValue placeholder="Select an exam…" /></SelectTrigger>
                <SelectContent>
                  {exams.map((e) => (
                    <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {examId && (
                <p className="text-sm text-muted-foreground mt-1">
                  Selected: {exams.find((e) => e.id === examId)?.name ?? "—"}
                </p>
              )}
            </div>
          <div className="space-y-2">
            <span className="text-sm font-medium">Room</span>
            {!examId || roomsLoading ? (
              <div className="flex h-9 w-full items-center rounded-lg border border-input bg-muted px-3 py-1 text-sm text-muted-foreground">
                {!examId ? "Select an exam first" : "Loading…"}
              </div>
            ) : (
              <Select value={roomId} onValueChange={setRoomId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a room…" />
                </SelectTrigger>
                <SelectContent>
                  {rooms.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.hall?.name ?? "Hall"} · {r.students?.length ?? 0} seated
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>
      )}

      {examId && !roomsLoading && rooms.length === 0 ? (
        <EmptyState
          title="No rooms assigned"
          description="Assign at least one hall on the exam page before generating tickets."
        />
      ) : null}

      {room ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap gap-3 justify-between items-center print:hidden">
              <CardTitle className="text-sm flex items-center gap-2">
                <Ticket size={14} className="text-muted-foreground" aria-hidden />
                {examName} · {room.hall?.name ?? "Hall"} · {students.length} ticket{students.length === 1 ? "" : "s"}
              </CardTitle>
              <Button type="button" size="sm" onClick={() => window.print()}>
                <Printer size={14} /> Print all
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {students.length === 0 ? (
              <p className="text-sm text-muted-foreground">No students seated in this room.</p>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2 mb-3">
                  {room && students.length > 0 ? (
                    <div className="sm:col-span-2 flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">Preview:</span>
                      <button
                        type="button"
                        className="inline-flex items-center gap-0.5 rounded-md border bg-muted px-1.5 py-0.5 text-foreground text-xs font-medium whitespace-nowrap"
                        onClick={() => setMode((m) => (m === "rgb" ? "cmyk" : "rgb"))}
                      >
                        <span className={mode === "rgb" ? "font-medium text-foreground" : "text-muted-foreground"}>RGB</span>
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 4h16v16H4z"/><path d="M4 10h16M10 4v16"/></svg>
                        <span className={mode === "cmyk" ? "font-medium text-foreground" : "text-muted-foreground"}>CMYK</span>
                      </button>
                    </div>
                  ) : null}
                </div>
                <div className="grid gap-3 sm:grid-cols-2 print:grid-cols-2 print:gap-4">
                  {students.map((s) => (
                    <div key={s.studentId} className="rounded-lg border p-4 space-y-1.5 break-inside-avoid">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold truncate">
                          {s.student ? `${s.student.firstName} ${s.student.lastName ?? ""}`.trim() : s.studentId.slice(0, 8)}
                        </p>
                        <Badge variant="secondary" className="font-mono">Seat {s.seatOrder}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground font-mono">
                        {s.student?.roleNumber ?? "—"}
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1 text-xs">
                        <Badge variant="outline">{examName}</Badge>
                        <Badge variant="outline">{room.hall?.name ?? "Hall"}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* Print-only A4 hall tickets */}
      <div className="hidden print:block">
        {room
          ? students.map((s) => (
              <div key={s.studentId} className="break-after-page">
                <HallTicketPrint exam={exams.find((e) => e.id === examId) ?? ({ id: examId, name: examName } as ApiExam)} room={room} student={s} slots={slots} mode={mode} />
              </div>
            ))
          : null}
      </div>
    </div>
  );
}
