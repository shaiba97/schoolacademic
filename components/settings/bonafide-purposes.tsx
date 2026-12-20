/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import * as React from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useI18n } from "@/lib/i18n/locale-provider";
import {
  createBonafidePurpose,
  deleteBonafidePurpose,
  listBonafidePurposes,
  updateBonafidePurpose,
  type ApiBonafidePurpose,
} from "@/lib/api/documents";
import { academicErrorMessage } from "@/components/academics/academic-utils";
import type { DocumentAudience } from "@/lib/documents/templates";

export function BonafidePurposes({
  audience,
  onChanged,
}: {
  audience: DocumentAudience;
  onChanged: () => void;
}) {
  const { t } = useI18n();
  const [items, setItems] = React.useState<ApiBonafidePurpose[]>([]);
  const [showInactive, setShowInactive] = React.useState(true);
  const [nameEn, setNameEn] = React.useState("");
  const [nameAr, setNameAr] = React.useState("");
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editEn, setEditEn] = React.useState("");
  const [editAr, setEditAr] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  const reload = React.useCallback(async () => {
    try {
      setItems(await listBonafidePurposes(audience));
    } catch (cause) {
      setError(academicErrorMessage(cause, t("settings.tpl.loadFailed")));
    }
  }, [audience, t]);

  React.useEffect(() => {
    void reload();
  }, [reload]);

  const visible = items.filter((p) => showInactive || p.active);

  async function add(event: React.FormEvent) {
    event.preventDefault();
    if (!nameEn.trim() || !nameAr.trim()) return;
    setBusy(true);
    setError("");
    try {
      await createBonafidePurpose({ nameEn: nameEn.trim(), nameAr: nameAr.trim(), audience });
      setNameEn("");
      setNameAr("");
      setNotice(t("settings.tpl.purposeCreated"));
      await reload();
      onChanged();
    } catch (cause) {
      setError(academicErrorMessage(cause, t("settings.tpl.saveFailed")));
    } finally {
      setBusy(false);
    }
  }

  async function saveEdit(id: string) {
    if (!editEn.trim() || !editAr.trim()) return;
    setBusy(true);
    setError("");
    try {
      await updateBonafidePurpose(id, { nameEn: editEn.trim(), nameAr: editAr.trim() });
      setEditingId(null);
      await reload();
      onChanged();
    } catch (cause) {
      setError(academicErrorMessage(cause, t("settings.tpl.saveFailed")));
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(purpose: ApiBonafidePurpose, active: boolean) {
    setBusy(true);
    setError("");
    try {
      await updateBonafidePurpose(purpose.id, { active });
      await reload();
      onChanged();
    } catch (cause) {
      setError(academicErrorMessage(cause, t("settings.tpl.saveFailed")));
    } finally {
      setBusy(false);
    }
  }

  async function remove(purpose: ApiBonafidePurpose) {
    if (!window.confirm(t("settings.tpl.purposeDeleteConfirm"))) return;
    setBusy(true);
    setError("");
    try {
      await deleteBonafidePurpose(purpose.id);
      setNotice(t("settings.tpl.purposeDeleted"));
      await reload();
      onChanged();
    } catch (cause) {
      setError(academicErrorMessage(cause, t("settings.tpl.saveFailed")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">{t("settings.tpl.purpose")}</p>
          <p className="text-xs text-muted-foreground">
            {audience === "STUDENT" ? t("settings.tpl.student") : t("settings.tpl.teacher")}
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <Switch checked={showInactive} onCheckedChange={(checked) => setShowInactive(Boolean(checked))} />
          {t("settings.tpl.purposeShowInactive")}
        </label>
      </div>

      {visible.length === 0 ? (
        <p className="text-xs text-muted-foreground">{t("settings.tpl.noPurposes")}</p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {visible.map((purpose) => (
            <li key={purpose.id} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
              {editingId === purpose.id ? (
                <div className="grid w-full gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <Input
                    aria-label={t("settings.tpl.purposeNameEn")}
                    value={editEn}
                    onChange={(event) => setEditEn(event.target.value)}
                    placeholder={t("settings.tpl.purposeNameEn")}
                  />
                  <Input
                    aria-label={t("settings.tpl.purposeNameAr")}
                    dir="rtl"
                    value={editAr}
                    onChange={(event) => setEditAr(event.target.value)}
                    placeholder={t("settings.tpl.purposeNameAr")}
                  />
                  <div className="flex gap-1">
                    <Button type="button" size="sm" disabled={busy} onClick={() => void saveEdit(purpose.id)}>
                      <Check className="size-4" />
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                      <X className="size-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <span className="font-medium">{purpose.nameEn}</span>
                  <span className="text-muted-foreground" dir="rtl">
                    {purpose.nameAr}
                  </span>
                  {!purpose.active ? (
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                      {t("settings.tpl.purposeActive")}: —
                    </span>
                  ) : null}
                  <div className="ms-auto flex items-center gap-1.5">
                    <Switch
                      checked={purpose.active}
                      disabled={busy}
                      onCheckedChange={(checked) => void toggleActive(purpose, Boolean(checked))}
                      aria-label={t("settings.tpl.purposeActive")}
                    />
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => {
                        setEditingId(purpose.id);
                        setEditEn(purpose.nameEn);
                        setEditAr(purpose.nameAr);
                      }}
                      aria-label={t("settings.tpl.editPurpose")}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => void remove(purpose)}
                      aria-label={t("settings.tpl.deletePurpose")}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={(event) => void add(event)} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <div className="space-y-1">
          <Label htmlFor={`new-purpose-en-${audience}`} className="text-xs">
            {t("settings.tpl.purposeNameEn")}
          </Label>
          <Input
            id={`new-purpose-en-${audience}`}
            value={nameEn}
            onChange={(event) => setNameEn(event.target.value)}
            placeholder="Bank"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`new-purpose-ar-${audience}`} className="text-xs">
            {t("settings.tpl.purposeNameAr")}
          </Label>
          <Input
            id={`new-purpose-ar-${audience}`}
            dir="rtl"
            value={nameAr}
            onChange={(event) => setNameAr(event.target.value)}
            placeholder="بنك"
          />
        </div>
        <div className="flex items-end">
          <Button type="submit" size="sm" disabled={busy || !nameEn.trim() || !nameAr.trim()}>
            <Plus className="size-4" />
            {t("settings.tpl.addPurpose")}
          </Button>
        </div>
      </form>
      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? <p className="text-xs text-success">{notice}</p> : null}
    </div>
  );
}
