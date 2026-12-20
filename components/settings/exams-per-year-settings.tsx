/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useI18n } from "@/lib/i18n/locale-provider";
import {
  createExamType,
  deleteExamType,
  listExamTypes,
  updateExamType,
} from "@/lib/api/exam-types";
import type { ApiExamType } from "@/lib/api/types";
import { academicErrorMessage } from "@/components/academics/academic-utils";

type Row = { id?: string; name: string; weight: string };

export function ExamsPerYearSettings() {
  const { t } = useI18n();
  const [original, setOriginal] = React.useState<ApiExamType[]>([]);
  const [rows, setRows] = React.useState<Row[]>([{ name: "", weight: "" }]);
  const [count, setCount] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const types = await listExamTypes();
      setOriginal(types);
      const mapped: Row[] = types.map((type) => ({
        id: type.id,
        name: type.name,
        weight: type.defaultWeight != null ? String(type.defaultWeight) : "",
      }));
      if (mapped.length === 0) mapped.push({ name: "", weight: "" });
      setRows(mapped);
      setCount(mapped.length);
    } catch (cause) {
      setError(academicErrorMessage(cause, t("settings.tpl.loadFailed")));
    } finally {
      setLoading(false);
    }
  }, [t]);

  React.useEffect(() => {
    void load();
  }, [load]);

  function changeCount(next: number) {
    const n = Math.max(1, Math.min(20, Number.isFinite(next) ? next : 1));
    setCount(n);
    setRows((current) => {
      const nextRows = current.slice(0, n);
      while (nextRows.length < n) nextRows.push({ name: "", weight: "" });
      return nextRows;
    });
  }

  function updateRow(index: number, patch: Partial<Row>) {
    setRows((current) => {
      const next = current.slice();
      next[index] = { ...next[index], ...patch };
      return next;
    });
  }

  async function save() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      // Delete exam types beyond the chosen count.
      for (let i = count; i < original.length; i += 1) {
        try {
          await deleteExamType(original[i].id);
        } catch {
          // Keep going; surface nothing fatal here.
        }
      }
      // Create or update the kept rows.
      const savedRows: Row[] = [];
      for (let i = 0; i < count; i += 1) {
        const row = rows[i];
        if (!row || !row.name.trim()) {
          savedRows.push(row ?? { name: "", weight: "" });
          continue;
        }
        const payload = {
          name: row.name.trim(),
          ...(row.weight.trim() && !Number.isNaN(Number(row.weight))
            ? { defaultWeight: Number(row.weight) }
            : {}),
        };
        if (row.id) {
          const saved = await updateExamType(row.id, payload);
          savedRows.push({ id: saved.id, name: saved.name, weight: saved.defaultWeight != null ? String(saved.defaultWeight) : "" });
        } else {
          const saved = await createExamType(payload);
          savedRows.push({ id: saved.id, name: saved.name, weight: saved.defaultWeight != null ? String(saved.defaultWeight) : "" });
        }
      }
      setRows(savedRows.length > 0 ? savedRows : [{ name: "", weight: "" }]);
      await load();
      setNotice(t("settings.tpl.examRooms.saved"));
    } catch (cause) {
      setError(academicErrorMessage(cause, t("settings.tpl.examRooms.saveFailed")));
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">{t("settings.tpl.loading")}</p>;
  }

  return (
    <div className="space-y-4 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">
            Exams per year
          </h3>
          <p className="text-sm text-muted-foreground">
            Set how many exams the school holds per year and the type of each.
          </p>
        </div>
      </div>

      {error ? (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? <p className="text-sm text-success">{notice}</p> : null}

      <div className="space-y-1.5 max-w-xs">
        <Label htmlFor="exams-per-year-count">
          Number of exams per year
        </Label>
        <Input
          id="exams-per-year-count"
          type="number"
          min={1}
          max={20}
          value={count}
          onChange={(event) => changeCount(Number(event.target.value))}
        />
      </div>

      <div className="space-y-3">
        {rows.slice(0, count).map((row, index) => (
          <div key={row.id ?? `new-${index}`} className="grid gap-3 sm:grid-cols-[1fr_120px]">
            <div className="space-y-1.5">
              <Label htmlFor={`exam-type-name-${index}`}>
                {`Exam ${index + 1} type`}
              </Label>
              <Input
                id={`exam-type-name-${index}`}
                value={row.name}
                onChange={(event) => updateRow(index, { name: event.target.value })}
                placeholder={t("examinations.types.formNamePlaceholder") || "e.g. Midterm"}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`exam-type-weight-${index}`}>
                {t("examinations.types.formWeight") || "Weight"}
              </Label>
              <Input
                id={`exam-type-weight-${index}`}
                value={row.weight}
                onChange={(event) => updateRow(index, { weight: event.target.value })}
                placeholder="1"
                inputMode="decimal"
              />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={busy} onClick={() => void save()}>
          {busy ? t("settings.tpl.saving") : t("settings.tpl.save")}
        </Button>
      </div>
    </div>
  );
}
