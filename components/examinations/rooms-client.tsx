"use client";

import * as React from "react";
import Link from "next/link";
import { DoorOpen, Settings, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { deleteHall, listHalls } from "@/lib/api/halls";
import { listExams } from "@/lib/api/exams";
import type { ApiExam, ApiHall } from "@/lib/api/types";
import { academicErrorMessage } from "@/components/academics/academic-utils";

function roomNumberOf(hallName: string): number | null {
  const match = hallName.match(/ Room (\d+)$/);
  const n = match ? Number(match[1]) : NaN;
  return Number.isInteger(n) ? n : null;
}

function classOfRoom(hallName: string): string {
  return hallName.replace(/ Room \d+$/, "") || hallName;
}

export function RoomsClient() {
  const [rooms, setRooms] = React.useState<ApiHall[]>([]);
  const [exams, setExams] = React.useState<ApiExam[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [deleteTarget, setDeleteTarget] = React.useState<ApiHall | null>(null);
  const [pending, setPending] = React.useState(false);

  React.useEffect(() => {
    Promise.all([listHalls(), listExams({ page: 1, limit: 100 })])
      .then(([r, ex]) => {
        setRooms(r);
        setExams(ex.data);
      })
      .catch((cause) => setError(academicErrorMessage(cause, "Unable to load rooms")))
      .finally(() => setLoading(false));
  }, []);

  async function handleDelete() {
    if (!deleteTarget) return;
    setPending(true);
    try {
      await deleteHall(deleteTarget.id);
      setRooms((current) => current.filter((h) => h.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (cause) {
      setError(academicErrorMessage(cause, "Unable to delete room"));
      setDeleteTarget(null);
    } finally {
      setPending(false);
    }
  }

  const assignedExams = exams.filter((e) => (e._count?.examRoomAssignments ?? 0) > 0);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Examination Center · Rooms
        </p>
        <h1 className="text-xl font-semibold tracking-tight mt-1">Rooms</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Room registry — rooms are created and configured in Settings → Exam Rooms. Open a room to seat students for its exam.
        </p>
      </div>

      {error ? (
        <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap gap-3 justify-between items-center">
            <CardTitle className="text-sm flex items-center gap-2">
              <DoorOpen size={14} className="text-muted-foreground" aria-hidden />
              Rooms
            </CardTitle>
            <Link href="/settings?section=EXAM_ROOMS" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
              <Settings size={14} /> Manage rooms in Settings
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3" aria-busy="true">
              <Skeleton className="h-12 w-full" />
            </div>
          ) : rooms.length === 0 ? (
            <EmptyState
              title="No rooms yet"
              description="Create the first exam room in Settings → Exam Rooms. Use the link above to open Settings."
            />
          ) : (
            <div className="space-y-2">
              {rooms.map((h) => {
                const cls = classOfRoom(h.name);
                const roomNo = roomNumberOf(h.name);
                const classScoped = roomNo !== null;
                return (
                  <div key={h.id} className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
                    <div className="flex-1 min-w-0">
                      {classScoped ? (
                        <div className="flex items-center gap-2">
                          <Badge variant="muted">{cls}</Badge>
                          <Link href={`/examinations/rooms/${h.id}`} className="text-sm font-medium hover:underline">
                            Room {roomNo}
                          </Link>
                        </div>
                      ) : (
                        <Link href={`/examinations/rooms/${h.id}`} className="text-sm font-medium hover:underline">
                          {h.name}
                        </Link>
                      )}
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Capacity {h.capacity} · {h.type}{classScoped ? ` · ${cls}` : ""}
                      </p>
                    </div>
                      <Link
                      href={`/examinations/rooms/${h.id}`}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Manage seating →
                    </Link>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => { if (!pending) setDeleteTarget(h); }}
                      aria-label={`Delete ${h.name}`}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Assignments by exam</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3" aria-busy="true">
              <Skeleton className="h-12 w-full" />
            </div>
          ) : assignedExams.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No rooms assigned yet. Open an exam to assign its first room.
            </p>
          ) : (
            <div className="space-y-2">
              {assignedExams.map((e) => (
                <div key={e.id} className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
                  <div className="flex-1 min-w-0">
                    <Link href={`/examinations/exam-setup/${e.id}`} className="text-sm font-medium hover:underline">
                      {e.name}
                    </Link>
                  </div>
                  <Badge variant="outline">
                    {e._count?.examRoomAssignments ?? 0} room{(e._count?.examRoomAssignments ?? 0) === 1 ? "" : "s"}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !pending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete room?</AlertDialogTitle>
            <AlertDialogDescription>
              Rooms with exam assignments cannot be deleted — remove the assignments first.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteTarget(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleDelete()}>
              {pending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
