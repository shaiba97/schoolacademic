"use client";

import * as React from "react";
import {
  Eye,
  MoreHorizontal,
  Pencil,
  Plus,
  Printer,
  FileSpreadsheet,
  Search,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { StudentAvatar } from "@/components/students/student-avatar";
import { listStudents, getStudentReferenceData } from "@/lib/api/students";
import { getStaffProfile } from "@/lib/api/profile";
import type { ApiPaginated, ApiReferenceData, ApiStudent } from "@/lib/api/types";
import { currentEnrollment, studentFullName } from "@/lib/api/mappers";
import { GRADE_LABELS } from "@/components/academics/use-level-grade-track";
import { toTitleCase } from "@/lib/text";
import { formatAcademicDate } from "@/components/academics/academic-utils";
import { cn } from "@/lib/utils";
import { studentStatusBadgeVariant, useStudentActions } from "@/components/students/use-student-actions";
import { PrintPreviewDialog, type PrintDocumentType } from "@/components/print/print-preview-dialog";
import { useI18n } from "@/lib/i18n/locale-provider";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { IdCardPrint } from "@/components/print/id-card-print";

const GRADE_NAME_BY_NUMBER: Record<number, string> = {
  1: "FIRST",
  2: "SECOND",
  3: "THIRD",
  6: "SIXTH",
  7: "SEVENTH",
  8: "EIGHTH",
  9: "NINTH",
};

function MenuButton({
  label,
  icon,
  items,
}: {
  label: string;
  icon: React.ReactNode;
  items: Array<{ label: string; icon?: React.ReactNode; destructive?: boolean; onSelect: () => void }>;
}) {
  const [open, setOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const itemRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  function close(returnFocus = true) {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }

  React.useEffect(() => {
    if (!open) return;
    itemRefs.current[0]?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  function onItemKeyDown(event: React.KeyboardEvent, index: number, count: number) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      itemRefs.current[(index + 1) % count]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      itemRefs.current[(index - 1 + count) % count]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      itemRefs.current[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      itemRefs.current[count - 1]?.focus();
    }
  }

  return (
    <div className="relative inline-block">
      <Button
        ref={triggerRef}
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => (open ? close(false) : setOpen(true))}
      >
        {icon}
      </Button>
      {open ? (
        <>
          <div aria-hidden className="fixed inset-0 z-10 cursor-default" onClick={() => close(false)} />
          <div
            role="menu"
            aria-label={label}
            className="absolute end-0 z-20 mt-1 min-w-[200px] rounded-lg border bg-popover p-1 shadow-md rtl:absolute rtl:start-0"
          >
            {items.map((item, index) => (
              <button
                key={item.label}
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                type="button"
                role="menuitem"
                onClick={() => {
                  close(false);
                  item.onSelect();
                }}
                onKeyDown={(event) => onItemKeyDown(event, index, items.length)}
                className={cn(
                  "relative flex w-full items-center gap-2 rounded-md ps-2 py-1.5 text-sm outline-none hover:bg-muted focus:bg-muted rtl:pe-2",
                  item.destructive ? "text-destructive" : "",
                )}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

export function StudentsAllClient({
  initialData,
  initialError,
  initialSearch = "",
}: {
  initialData: ApiPaginated<ApiStudent>;
  initialError?: string;
  initialSearch?: string;
}) {
  const router = useRouter();
  const { t } = useI18n();
  const [data, setData] = React.useState(initialData);
  const [search, setSearch] = React.useState(initialSearch);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState(initialError ?? "");
  const [levelFilter, setLevelFilter] = React.useState("ALL");
  const [gradeFilter, setGradeFilter] = React.useState("ALL");
  const [classFilter, setClassFilter] = React.useState("ALL");
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [enrollmentFilter, setEnrollmentFilter] = React.useState("ALL");
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [reference, setReference] = React.useState<ApiReferenceData | null>(null);
  const [printing, setPrinting] = React.useState(false);
  const [printRows, setPrintRows] = React.useState<ApiStudent[]>([]);
  const [schoolName, setSchoolName] = React.useState<string | null>(null);
  const [printDocStudent, setPrintDocStudent] = React.useState<ApiStudent | null>(null);
  const [printDocType, setPrintDocType] = React.useState<PrintDocumentType>("admission");
  const [printDocOpen, setPrintDocOpen] = React.useState(false);
  const [bulkPrintOpen, setBulkPrintOpen] = React.useState(false);
  const [bulkPrintStudents, setBulkPrintStudents] = React.useState<ApiStudent[]>([]);

  const actions = useStudentActions({
    onChanged: (updated) =>
      setData((current) => ({
        ...current,
        data: current.data.map((s) => (s.id === updated.id ? updated : s)),
      })),
    onError: (message) => setError(message),
    onDeleted: (deletedId) =>
      setData((current) => ({
        ...current,
        total: current.total - 1,
        data: current.data.filter((s) => s.id !== deletedId),
      })),
  });

  React.useEffect(() => {
    getStudentReferenceData().then(setReference).catch(() => undefined);
  }, []);

  React.useEffect(() => {
    function onAfterPrint() {
      setPrinting(false);
      setPrintRows([]);
    }
    window.addEventListener("afterprint", onAfterPrint);
    return () => window.removeEventListener("afterprint", onAfterPrint);
  }, []);

  const availableGrades = React.useMemo(() => {
    if (levelFilter === "SECONDARY") return [1, 2, 3];
    if (levelFilter === "INTERMEDIATE") return [6, 7, 8, 9];
    return [1, 2, 3, 6, 7, 8, 9];
  }, [levelFilter]);

  const availableClasses = React.useMemo(() => {
    if (!reference) return [];
    return reference.classes.filter((c) => {
      if (levelFilter !== "ALL" && c.educationLevel !== levelFilter) return false;
      if (gradeFilter !== "ALL" && c.grade !== gradeFilter) return false;
      return true;
    });
  }, [reference, levelFilter, gradeFilter]);

  function gradeLabel(student: ApiStudent) {
    const name = student.grade != null ? GRADE_NAME_BY_NUMBER[student.grade] : undefined;
    if (name) {
      const lbl = GRADE_LABELS[name as keyof typeof GRADE_LABELS];
      if (lbl) return lbl;
    }
    return student.grade != null ? `Grade ${student.grade}` : "—";
  }

  function levelLabel(level: string | null | undefined) {
    if (level === "SECONDARY") return t("students.levelSecondary");
    if (level === "INTERMEDIATE") return t("students.levelIntermediate");
    return level ?? "—";
  }

  function guardianCell(student: ApiStudent) {
    const link = student.guardians?.[0];
    const g = link?.guardian;
    if (!g) return "—";
    const name = [g.firstName, g.lastName].filter(Boolean).join(" ");
    return (
      <div className="flex flex-col">
        <span className="text-sm">{name || "—"}</span>
        {g.phone ? <span className="text-xs text-muted-foreground">{g.phone}</span> : null}
      </div>
    );
  }

  function classCell(student: ApiStudent) {
    const schoolClass = currentEnrollment(student)?.schoolClass;
    if (!schoolClass) return "—";
    const showTrack =
      schoolClass.educationLevel === "SECONDARY" &&
      (schoolClass.grade === "SECOND" || schoolClass.grade === "THIRD") &&
      !!schoolClass.track;
    return (
      <span className="inline-flex items-center gap-1.5">
        <span className="text-sm">{schoolClass.className}</span>
        {showTrack ? (
          <Badge variant="outline">{schoolClass.track === "SCIENCE" ? t("students.trackScience") : t("students.trackArt")}</Badge>
        ) : null}
      </span>
    );
  }

  function statusDotClass(status: string) {
    switch (status) {
      case "ACTIVE":
        return "bg-success";
      case "GRADUATED":
        return "bg-foreground";
      case "TRANSFERRED":
        return "bg-info";
      case "PENDING_ADMISSION":
        return "bg-warning";
      case "POSTPONED":
        return "bg-warning";
      case "FIRED":
        return "bg-destructive";
      default:
        return "bg-muted-foreground";
    }
  }

  const STATUS_LABELS: Record<string, string> = {
    PENDING_ADMISSION: t("students.statusPendingAdmission"),
    ACTIVE: t("students.statusActive"),
    INACTIVE: t("students.statusInactive"),
    GRADUATED: t("students.statusGraduated"),
    TRANSFERRED: t("students.statusTransferred"),
    WITHDRAWN: t("students.statusWithdrawn"),
    POSTPONED: t("students.statusPostponed"),
    FIRED: t("students.statusFired"),
  };

  async function load(nextPage = page) {
    setLoading(true);
    setError("");
    try {
      const result = await listStudents({
        page: nextPage,
        limit: 50,
        search: search || undefined,
        status: statusFilter !== "ALL" ? statusFilter : undefined,
        educationLevel: levelFilter !== "ALL" ? levelFilter : undefined,
        grade: gradeFilter !== "ALL" ? Number(gradeFilter) : undefined,
        classId: classFilter !== "ALL" ? classFilter : undefined,
        isTransferred:
          enrollmentFilter === "REGULAR" ? false : enrollmentFilter === "TRANSFER" ? true : undefined,
      });
      setData(result);
      setPage(nextPage);
      setSelected(new Set());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("students.errorLoadFailed"));
    } finally {
      setLoading(false);
    }
  }

  async function handlePrintList() {
    setPrinting(true);
    setError("");
    try {
      const result = await listStudents({
        page: 1,
        limit: 999,
        search: search || undefined,
        status: statusFilter !== "ALL" ? statusFilter : undefined,
        educationLevel: levelFilter !== "ALL" ? levelFilter : undefined,
        grade: gradeFilter !== "ALL" ? Number(gradeFilter) : undefined,
        classId: classFilter !== "ALL" ? classFilter : undefined,
        isTransferred:
          enrollmentFilter === "REGULAR" ? false : enrollmentFilter === "TRANSFER" ? true : undefined,
      });
      setPrintRows(result.data);
      try {
        const profile = await getStaffProfile();
        setSchoolName(profile.tenant?.name ?? null);
      } catch {
        setSchoolName(null);
      }
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      window.print();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("students.errorLoadFailed"));
      setPrinting(false);
    }
  }

  async function handleBulkPrintIdCards() {
    const rows = data.data.filter((s) => selected.has(s.id));
    if (rows.length === 0) return;
    setBulkPrintStudents(rows);
    try {
      const profile = await getStaffProfile();
      setSchoolName(profile.tenant?.name ?? null);
    } catch {
      setSchoolName(null);
    }
    setBulkPrintOpen(true);
  }

  const filtered = data.data;
  const totalPages = Math.max(1, Math.ceil(data.total / data.limit));
  const from = data.total === 0 ? 0 : (page - 1) * data.limit + 1;
  const to = Math.min(page * data.limit, data.total);

  const allSelected = filtered.length > 0 && filtered.every((s) => selected.has(s.id));

  function toggleAll() {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((s) => s.id)));
    }
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="space-y-4 print:space-y-0">
      <div className="print:hidden space-y-4">
        <div className="flex flex-wrap gap-3 justify-between items-start">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{t("students.title")}</h1>
            <p className="text-sm text-muted-foreground">
              Manage student records, admissions, and academic status.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => void handlePrintList()} disabled={printing || loading}>
              <Printer size={16} /> {t("students.printList")}
            </Button>
            {selected.size > 0 ? (
              <Button variant="outline" onClick={() => void handleBulkPrintIdCards()}>
                <Printer size={16} /> {t("students.bulkPrintIdCards", { count: selected.size })}
              </Button>
            ) : null}
            <Button onClick={() => router.push("/students/admissions")}>
              <Plus size={16} /> {t("students.newAdmission")}
            </Button>
            <Button variant="outline" onClick={() => router.push("/students/import")}>
              <FileSpreadsheet size={16} /> Import
            </Button>

          </div>
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm text-muted-foreground">
          <span className="mt-0.5 inline-block size-2 shrink-0 rounded-full bg-info" aria-hidden />
          <p>
            <span className="font-medium text-foreground">Business rule:</span>{" "}
            {t("students.businessRuleBanner")}
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card p-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6">
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-xs font-medium text-muted-foreground">{t("students.searchLabel")}</span>
              <div className="relative">
                <Search size={16} className="absolute start-2.5 top-2.5 text-muted-foreground" aria-hidden />
                <Input
                  placeholder={t("students.searchPlaceholder")}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="ps-8"
                  aria-label={t("students.searchAria")}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void load(1);
                    }
                  }}
                />
              </div>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">{t("students.colEducationLevel")}</span>
              <select
                value={levelFilter}
                onChange={(event) => {
                  const v = event.target.value;
                  setLevelFilter(v);
                  setGradeFilter("ALL");
                  setClassFilter("ALL");
                  void load(1);
                }}
                className="h-[38px] rounded border border-input bg-background px-3 text-sm"
                aria-label={t("students.filterLevelAria")}
              >
                <option value="ALL">{t("students.filterAllLevels")}</option>
                <option value="SECONDARY">{t("students.levelSecondary")}</option>
                <option value="INTERMEDIATE">{t("students.levelIntermediate")}</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">{t("students.colGrade")}</span>
              <select
                value={gradeFilter}
                onChange={(event) => {
                  const v = event.target.value;
                  setGradeFilter(v);
                  setClassFilter("ALL");
                  void load(1);
                }}
                className="h-[38px] rounded border border-input bg-background px-3 text-sm"
                aria-label={t("students.filterGradeAria")}
              >
                <option value="ALL">{t("students.filterAllGrades")}</option>
                {availableGrades.map((g) => (
                  <option key={g} value={String(g)}>
                    {t("students.gradeLabel", { g })}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">{t("students.colClass")}</span>
              <select
                value={classFilter}
                onChange={(event) => {
                  const v = event.target.value;
                  setClassFilter(v);
                  void load(1);
                }}
                className="h-[38px] rounded border border-input bg-background px-3 text-sm"
              >
                <option value="ALL">{t("students.filterAllClasses")}</option>
                {availableClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.className}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">{t("students.colStatus")}</span>
              <select
                value={statusFilter}
                onChange={(event) => {
                  const v = event.target.value;
                  setStatusFilter(v);
                  void load(1);
                }}
                className="h-[38px] rounded border border-input bg-background px-3 text-sm"
                aria-label={t("students.filterStatusAria")}
              >
                <option value="ALL">{t("students.filterAllStatuses")}</option>
                {[
                  "PENDING_ADMISSION",
                  "ACTIVE",
                  "INACTIVE",
                  "GRADUATED",
                  "TRANSFERRED",
                  "WITHDRAWN",
                  "POSTPONED",
                  "FIRED",
                ].map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s] ?? s}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">{t("students.colEnrollmentType")}</span>
              <select
                value={enrollmentFilter}
                onChange={(event) => {
                  const v = event.target.value;
                  setEnrollmentFilter(v);
                  void load(1);
                }}
                className="h-[38px] rounded border border-input bg-background px-3 text-sm"
              >
                <option value="ALL">{t("students.filterAllTypes")}</option>
                <option value="REGULAR">{t("students.enrollmentRegular")}</option>
                <option value="TRANSFER">{t("students.enrollmentTransfer")}</option>
              </select>
            </label>
          </div>
          <div className="mt-2 flex items-center justify-end gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => void load(1)} disabled={loading}>
              {loading ? t("students.searching") : t("students.searchLabel")}
            </Button>
            {search || levelFilter !== "ALL" || gradeFilter !== "ALL" || classFilter !== "ALL" || statusFilter !== "ALL" || enrollmentFilter !== "ALL" ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setSearch("");
                  setLevelFilter("ALL");
                  setGradeFilter("ALL");
                  setClassFilter("ALL");
                  setStatusFilter("ALL");
                  setEnrollmentFilter("ALL");
                  void load(1);
                }}
              >
                {t("students.clear")}
              </Button>
            ) : null}
          </div>
        </div>

        {error ? (
          <div role="alert" className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        ) : null}

        {actions.actionPending ? (
          <p role="status" className="text-xs text-muted-foreground">{t("students.working")}</p>
        ) : null}

        {filtered.length === 0 && !loading ? (
          <EmptyState
            title={t("students.noStudentsTitle")}
            description={search ? t("students.noStudentsDescription") : t("students.noStudentsDescriptionDefault")}
            action={{ label: t("students.newAdmission"), onClick: () => router.push("/students/admissions") }}
          />
        ) : (
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="max-h-[560px] overflow-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 z-10 bg-muted/95 backdrop-blur">
                  <tr className="border-b border-border text-start text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    <th className="w-10 px-3 py-2">
                      <input
                        type="checkbox"
                        aria-label="Select all rows"
                        checked={allSelected}
                        onChange={toggleAll}
                      />
                    </th>
                    <th className="w-12 px-2 py-2">{t("students.colPhoto")}</th>
                    <th className="px-3 py-2 text-start">{t("students.colRollNo")}</th>
                    <th className="px-3 py-2 text-start">{t("students.colName")}</th>
                    <th className="px-3 py-2 text-start">{t("students.colEducationLevel")}</th>
                    <th className="px-3 py-2 text-start">{t("students.colGrade")}</th>
                    <th className="px-3 py-2 text-start">{t("students.colClass")}</th>
                    <th className="px-3 py-2 text-start">{t("students.colEnrollmentType")}</th>
                    <th className="px-3 py-2 text-start">{t("students.colStatus")}</th>
                    <th className="px-3 py-2 text-start">{t("students.colGuardian")}</th>
                    <th className="sticky end-0 bg-muted/95 px-3 py-2 text-end">{t("students.colActions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((student) => {
                    const isTransferred = !!student.isTransferred;
                    return (
                      <tr
                        key={student.id}
                        className="cursor-pointer hover:bg-muted/40"
                        onClick={() => router.push(`/students/all/${student.id}`)}
                      >
                        <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            aria-label={`Select ${studentFullName(student)}`}
                            checked={selected.has(student.id)}
                            onChange={() => toggleOne(student.id)}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <StudentAvatar student={student} size="sm" />
                        </td>
                        <td className="px-3 py-2 font-mono text-xs tracking-wider">{student.roleNumber}</td>
                        <td className="px-3 py-2 font-medium">{toTitleCase(studentFullName(student))}</td>
                        <td className="px-3 py-2 text-sm">{levelLabel(student.educationLevel)}</td>
                        <td className="px-3 py-2 text-sm">{gradeLabel(student)}</td>
                        <td className="px-3 py-2">{classCell(student)}</td>
                        <td className="px-3 py-2">
                          <Badge variant={isTransferred ? "info" : "muted"}>
                            {isTransferred ? t("students.enrollmentTransfer") : t("students.enrollmentRegular")}
                          </Badge>
                        </td>
                        <td className="px-3 py-2">
                          <span className="inline-flex items-center gap-1.5">
                            <span className={cn("size-1.5 rounded-full", statusDotClass(student.status))} aria-hidden />
                            <Badge variant={studentStatusBadgeVariant(student.status)}>
                              {STATUS_LABELS[student.status] ?? student.status}
                            </Badge>
                          </span>
                        </td>
                        <td className="px-3 py-2">{guardianCell(student)}</td>
                        <td className="sticky end-0 bg-card px-3 py-2 text-end" onClick={(e) => e.stopPropagation()}>
                          <MenuButton
                            label={t("students.rowActions")}
                            icon={<MoreHorizontal size={16} />}
                            items={[
                              { label: t("students.actionView"), icon: <Eye size={14} />, onSelect: () => router.push(`/students/all/${student.id}`) },
                              { label: t("students.actionEdit"), icon: <Pencil size={14} />, onSelect: () => router.push(`/students/all/${student.id}/edit`) },
                              { label: t("students.actionPrint"), icon: <Printer size={14} />, onSelect: () => actions.openAdmission(student) },
                              { label: t("students.printIdCard"), icon: <Printer size={14} />, onSelect: () => { setPrintDocStudent(student); setPrintDocType("id-card"); setPrintDocOpen(true); } },
                              { label: t("students.issueTransferCertificate"), icon: <Printer size={14} />, onSelect: () => { setPrintDocStudent(student); setPrintDocType("transfer"); setPrintDocOpen(true); } },
                              { label: t("students.issueBonafide"), icon: <Printer size={14} />, onSelect: () => { setPrintDocStudent(student); setPrintDocType("bonafide"); setPrintDocOpen(true); } },
                              { label: t("students.issueDismissalNotice"), icon: <Printer size={14} />, onSelect: () => { setPrintDocStudent(student); setPrintDocType("dismissal"); setPrintDocOpen(true); } },
                            ]}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-sm">
              <span className="text-muted-foreground">
                {t("students.showing", { from, to, total: data.total })}
              </span>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => void load(page - 1)}>
                  {t("students.paginationPrevious")}
                </Button>
                <span className="px-2 text-muted-foreground">
                  {t("students.paginationPage", { page, totalPages })}
                </span>
                <Button variant="outline" size="sm" disabled={page >= totalPages || loading} onClick={() => void load(page + 1)}>
                  {t("students.paginationNext")}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {printing ? (
        <div className="hidden print:block">
          <div className="space-y-3">
            <div className="border-b border-black pb-2 text-center">
              <p className="text-xs text-black/70">{schoolName ?? "Academic Affairs"}</p>
              <h1 className="text-lg font-semibold text-black">Students List</h1>
              <p className="text-xs text-black/70">
                Generated {formatAcademicDate(new Date().toISOString())} · {data.total} students
              </p>
            </div>
            <table className="w-full text-[10px] text-black">
              <thead>
                <tr className="border-b border-black text-start">
                  <th className="py-1 text-start">#</th>
                  <th className="py-1 text-start">ID</th>
                  <th className="py-1 text-start">Name</th>
                  <th className="py-1 text-start">Level</th>
                  <th className="py-1 text-start">Grade</th>
                  <th className="py-1 text-start">Class</th>
                  <th className="py-1 text-start">Type</th>
                  <th className="py-1 text-start">Status</th>
                  <th className="py-1 text-start">Guardian</th>
                  <th className="py-1 text-start">Phone</th>
                </tr>
              </thead>
              <tbody>
                {printRows.map((student, index) => {
                  const g = student.guardians?.[0]?.guardian;
                  const cls = currentEnrollment(student)?.schoolClass;
                  return (
                    <tr key={student.id} className="border-b border-black/30">
                      <td className="py-1">{index + 1}</td>
                      <td className="py-1 font-mono">{student.roleNumber}</td>
                      <td className="py-1">{toTitleCase(studentFullName(student))}</td>
                      <td className="py-1">{levelLabel(student.educationLevel)}</td>
                      <td className="py-1">{gradeLabel(student)}</td>
                      <td className="py-1">{cls?.className ?? "—"}</td>
                      <td className="py-1">{student.isTransferred ? "Transfer" : "Regular"}</td>
                      <td className="py-1">{STATUS_LABELS[student.status] ?? student.status}</td>
                      <td className="py-1">{g ? [g.firstName, g.lastName].filter(Boolean).join(" ") : "—"}</td>
                      <td className="py-1">{g?.phone ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {actions.dialogs}

      <PrintPreviewDialog
        student={printDocStudent}
        type={printDocType}
        open={printDocOpen}
        onOpenChange={(open) => {
          setPrintDocOpen(open);
          if (!open) setPrintDocStudent(null);
        }}
      />

      <Dialog open={bulkPrintOpen} onOpenChange={setBulkPrintOpen}>
        <DialogContent className="sm:max-w-4xl max-h-[92vh] overflow-y-auto print:max-w-none print:shadow-none">
          <DialogHeader className="print:hidden">
            <DialogTitle>Bulk Print ID Cards</DialogTitle>
            <DialogDescription>{bulkPrintStudents.length} students selected</DialogDescription>
          </DialogHeader>
          <div className="print:hidden flex items-center gap-2 py-2">
            <Button type="button" variant="outline" onClick={() => window.print()}>
              <Printer size={14} /> Print
            </Button>
          </div>
          <div className="overflow-auto rounded border bg-muted/30 p-2 print:border-0 print:bg-transparent print:p-0">
            <div className="flex flex-col gap-4 items-center">
              {bulkPrintStudents.map((st) => (
                <div key={st.id} className="flex flex-col gap-2 items-center">
                  <IdCardPrint student={st} variant="front" mode="rgb" schoolName={schoolName} />
                  <IdCardPrint student={st} variant="back" mode="rgb" schoolName={schoolName} />
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
