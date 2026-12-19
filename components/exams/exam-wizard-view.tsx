"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CalendarRange,
  ClipboardCheck,
  DoorOpen,
  Eye,
  Plus,
  SquareStack,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { listExams } from "@/lib/api/exams";
import type { ApiExam } from "@/lib/api/types";
import { academicErrorMessage } from "@/components/academics/academic-utils";
import { useI18n } from "@/lib/i18n/locale-provider";

function examDate(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${String(d.getUTCDate()).padStart(2, "0")}`;
}

function examStatus(e: ApiExam): string {
  const s = e.status.toLowerCase().replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function statusVariant(status: string): "outline" | "secondary" | "success" | "muted" | "destructive" {
  const s = status.toUpperCase();
  if (s === "PUBLISHED" || s === "COMPLETED" || s === "SCHEDULED") return "success";
  if (s === "DRAFT") return "muted";
  if (s === "ONGOING") return "secondary";
  if (s === "CANCELLED") return "destructive";
  return "outline";
}

function classesLabel(exam: ApiExam): string {
  const names = Array.from(
    new Set(
      (exam.examSubjects ?? [])
        .map((s) => s.classSubject?.schoolClass?.className)
        .filter(Boolean) as string[],
    ),
  );
  return names.length > 0 ? names.join(", ") : "—";
}

function studentsCount(exam: ApiExam): string {
  const rooms = exam.examRoomAssignments ?? [];
  const total = rooms.reduce((sum, r) => sum + (r._count?.students ?? r.students?.length ?? 0), 0);
  return total > 0 ? String(total) : "—";
}

function roomsCount(exam: ApiExam): string {
  const n = exam._count?.examRoomAssignments ?? exam.examRoomAssignments?.length ?? 0;
  return n > 0 ? String(n) : "—";
}

function subjectsCount(exam: ApiExam): string {
  const n = exam._count?.examSubjects ?? exam.examSubjects?.length ?? 0;
  return n > 0 ? String(n) : "0";
}

export function ExamWizardView() {
  const router = useRouter();
  const { t } = useI18n();
  const [exams, setExams] = React.useState<ApiExam[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    listExams({ page: 1, limit: 100 })
      .then((res) => setExams(res.data))
      .catch((cause) => setError(academicErrorMessage(cause, "Unable to load exams")))
      .finally(() => setLoading(false));
  }, []);

  const wizards = [
    { href: "/exams/create", title: "Create exam", description: "Start a new exam with subjects and rooms.", icon: ClipboardCheck },
    { href: "/exams/rooms", title: "Exam rooms", description: "Manage exam rooms and seating.", icon: DoorOpen },
    { href: "/exams/results", title: "Results", description: "Enter and publish results.", icon: SquareStack },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Exams</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">Exams</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage exam instances, subjects, rooms and results.
          </p>
        </div>
        <Button type="button" onClick={() => router.push("/exams/create")}>
          <Plus size={16} /> Create exam
        </Button>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        {wizards.map((w) => {
          const Icon = w.icon;
          return (
            <Link
              key={w.href}
              href={w.href}
              className="group rounded-lg border bg-background p-4 transition-colors hover:bg-muted/50"
            >
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon size={16} aria-hidden />
              </span>
              <p className="mt-3 text-sm font-semibold">{w.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">{w.description}</p>
            </Link>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-sm">Exams list</CardTitle>
              <CardDescription>All exams in the selected academic context.</CardDescription>
            </div>
            <Button type="button" size="sm" onClick={() => router.push("/exams/create")}>
              <Plus size={14} /> Create exam
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {error ? (
            <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </p>
          ) : loading ? (
            <div className="space-y-2" aria-busy="true">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : exams.length === 0 ? (
            <EmptyState
              title="No exams yet"
              description="Create your first exam with subjects, rooms and timetable."
              action={{ label: "Create exam", onClick: () => router.push("/exams/create") }}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-start text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-2 pe-3 text-start font-medium">Exam name</th>
                    <th className="py-2 pe-3 text-start font-medium">Grade</th>
                    <th className="py-2 pe-3 text-start font-medium">Classes</th>
                    <th className="py-2 pe-3 text-start font-medium">Subjects</th>
                    <th className="py-2 pe-3 text-start font-medium">Start date</th>
                    <th className="py-2 pe-3 text-start font-medium">End date</th>
                    <th className="py-2 pe-3 text-start font-medium">Status</th>
                    <th className="py-2 pe-3 text-start font-medium">Students</th>
                    <th className="py-2 pe-3 text-start font-medium">Rooms</th>
                    <th className="py-2 text-start font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {exams.map((exam) => (
                    <tr key={exam.id} className="border-b last:border-0 hover:bg-muted/40">
                      <td className="py-2 pe-3">
                        <Link
                          href={`/exams/${exam.id}`}
                          className="font-medium hover:underline"
                        >
                          {exam.name}
                        </Link>
                      </td>
                      <td className="py-2 pe-3 text-muted-foreground">—</td>
                      <td className="py-2 pe-3 text-muted-foreground">{classesLabel(exam)}</td>
                      <td className="py-2 pe-3">
                        <Badge variant="outline">{subjectsCount(exam)}</Badge>
                      </td>
                      <td className="py-2 pe-3 tabular-nums">{examDate(exam.startsOn)}</td>
                      <td className="py-2 pe-3 tabular-nums">{examDate(exam.endsOn)}</td>
                      <td className="py-2 pe-3">
                        <Badge variant={statusVariant(exam.status)}>{examStatus(exam)}</Badge>
                      </td>
                      <td className="py-2 pe-3">
                        <Badge variant="outline">{studentsCount(exam)}</Badge>
                      </td>
                      <td className="py-2 pe-3">
                        <Badge variant="outline">{roomsCount(exam)}</Badge>
                      </td>
                      <td className="py-2">
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => router.push(`/exams/${exam.id}`)}
                          >
                            <Eye size={12} /> View
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => router.push(`/exams/${exam.id}`)}
                          >
                            Edit
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
