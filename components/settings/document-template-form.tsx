/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import * as React from "react";
import { Check, RotateCcw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/lib/i18n/locale-provider";
import { formatCmyk } from "@/lib/documents/color";
import {
  DEFAULT_ID_CARD_HEIGHT_MM,
  DEFAULT_ID_CARD_WIDTH_MM,
  PLACEHOLDERS,
  builtInTemplate,
  documentSizeMm,
  renderTemplateHtml,
  sampleValues,
  unknownPlaceholders,
  type DocumentAudience,
  type DocumentType,
  type TemplateDraft,
} from "@/lib/documents/templates";
import type {
  ApiBonafidePurpose,
  ApiDocumentMeta,
  ApiDocumentTemplate,
} from "@/lib/api/documents";
import { upsertDocumentTemplate } from "@/lib/api/documents";
import { academicErrorMessage } from "@/components/academics/academic-utils";
import { DocumentPaper } from "@/components/documents/document-paper";

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

const TYPE_TITLES_AR: Record<DocumentType, string> = {
  ADMISSION: "سجل القبول",
  ID_CARD: "بطاقة الهوية",
  BONAFIDE: "شهادة حسن السيرة",
  TRANSFER: "شهادة النقل",
  FIRE_NOTICE: "إشعار الفصل",
};

const TYPE_TITLES_EN: Record<DocumentType, string> = {
  ADMISSION: "Admission Record",
  ID_CARD: "ID Card",
  BONAFIDE: "Bonafide Certificate",
  TRANSFER: "Transfer Certificate",
  FIRE_NOTICE: "Termination Notice",
};

function draftFromRow(row: ApiDocumentTemplate | undefined, type: DocumentType): TemplateDraft {
  if (!row) return builtInTemplate(type);
  return {
    textColor: row.textColor,
    backgroundColor: row.backgroundColor,
    bodyEn: row.bodyEn,
    bodyAr: row.bodyAr,
    reservePhoto: row.reservePhoto,
    useDefaultSize: row.useDefaultSize,
    widthMm: row.widthMm,
    heightMm: row.heightMm,
  };
}

export function DocumentTemplateForm({
  type,
  meta,
  templates,
  purposes,
  onTemplateSaved,
}: {
  type: DocumentType;
  meta: ApiDocumentMeta;
  templates: ApiDocumentTemplate[];
  purposes: ApiBonafidePurpose[];
  onTemplateSaved: (row: ApiDocumentTemplate) => void;
}) {
  const { t } = useI18n();
  const studentOnly = type === "ADMISSION";
  const isBonafide = type === "BONAFIDE";
  const isIdCard = type === "ID_CARD";

  const [audience, setAudience] = React.useState<DocumentAudience>("STUDENT");
  const [levelId, setLevelId] = React.useState<string>(meta.levels[0] ?? "");
  const [purposeId, setPurposeId] = React.useState<string>("");
  const activeAudiences = studentOnly ? (["STUDENT"] as DocumentAudience[]) : (["STUDENT", "TEACHER"] as DocumentAudience[]);
  const effectiveAudience: DocumentAudience = studentOnly ? "STUDENT" : audience;

  const audiencePurposes = React.useMemo(
    () => purposes.filter((p) => p.audience === effectiveAudience && (p.active || testing(p.id, purposeId))),
    [purposes, effectiveAudience, purposeId],
  );

  React.useEffect(() => {
    if (studentOnly) setAudience("STUDENT");
  }, [studentOnly]);

  React.useEffect(() => {
    if (meta.levels.length > 0 && !meta.levels.includes(levelId)) setLevelId(meta.levels[0]);
  }, [meta.levels, levelId]);

  React.useEffect(() => {
    if (!isBonafide) {
      setPurposeId("");
      return;
    }
    if (audiencePurposes.length > 0 && !audiencePurposes.some((p) => p.id === purposeId)) {
      setPurposeId(audiencePurposes[0].id);
    }
    if (audiencePurposes.length === 0) setPurposeId("");
  }, [isBonafide, audiencePurposes, purposeId]);

  const matched = templates.find(
    (row) =>
      row.type === type &&
      row.audience === effectiveAudience &&
      (row.levelId ?? null) === (effectiveAudience === "STUDENT" ? levelId || null : null) &&
      (row.purposeId ?? null) === (isBonafide ? purposeId || null : null),
  );

  const key = `${type}|${effectiveAudience}|${levelId}|${isBonafide ? purposeId : ""}`;
  const [draft, setDraft] = React.useState<TemplateDraft>(() => draftFromRow(matched, type));
  const [savedDraft, setSavedDraft] = React.useState<TemplateDraft>(() => draftFromRow(matched, type));
  const [dirty, setDirty] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");
  const [savedNotice, setSavedNotice] = React.useState("");
  const [lastField, setLastField] = React.useState<"en" | "ar">("en");
  const enRef = React.useRef<HTMLTextAreaElement>(null);
  const arRef = React.useRef<HTMLTextAreaElement>(null);
  const lastKeyRef = React.useRef(key);

  // Load the saved row whenever the selection changes.
  React.useEffect(() => {
    if (lastKeyRef.current === key) return;
    lastKeyRef.current = key;
    const next = draftFromRow(matched, type);
    setDraft(next);
    setSavedDraft(next);
    setDirty(false);
    setError("");
    setSavedNotice("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Keep the form in sync when the parent reloads the saved row for this key.
  React.useEffect(() => {
    if (dirty) return;
    const next = draftFromRow(matched, type);
    setDraft((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next));
    setSavedDraft(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matched?.id]);

  function update<K extends keyof TemplateDraft>(field: K, value: TemplateDraft[K]) {
    setDraft((current) => ({ ...current, [field]: value }));
    setDirty(true);
    setSavedNotice("");
  }

  function switchSelection(apply: () => void) {
    if (dirty && !window.confirm(t("settings.tpl.unsaved"))) return;
    apply();
  }

  function insertPlaceholder(name: string) {
    const token = `{{${name}}}`;
    if (lastField === "ar") {
      update("bodyAr", `${draft.bodyAr}${draft.bodyAr && !draft.bodyAr.endsWith(" ") ? " " : ""}${token}`);
      arRef.current?.focus();
    } else {
      update("bodyEn", `${draft.bodyEn}${draft.bodyEn && !draft.bodyEn.endsWith(" ") ? " " : ""}${token}`);
      enRef.current?.focus();
    }
  }

  const unknown = unknownPlaceholders(effectiveAudience, [draft.bodyEn, draft.bodyAr]);
  const hexError =
    !HEX_RE.test(draft.textColor) || !HEX_RE.test(draft.backgroundColor)
      ? t("settings.tpl.hexInvalid")
      : "";
  const width = draft.widthMm ?? 0;
  const height = draft.heightMm ?? 0;
  const sizeError =
    isIdCard && !draft.useDefaultSize
      ? width < meta.limits.minMm ||
        width > meta.limits.maxMm ||
        height < meta.limits.minMm ||
        height > meta.limits.maxMm
        ? t("settings.tpl.sizeRange", { min: meta.limits.minMm, max: meta.limits.maxMm })
        : ""
      : "";
  const missingSelection =
    (effectiveAudience === "STUDENT" && !levelId) || (isBonafide && !purposeId);
  const validationError = unknown.length
    ? t("settings.tpl.unknownPlaceholder", { names: unknown.map((n) => `{{${n}}}`).join(", ") })
    : hexError || sizeError || (missingSelection ? "—" : "");

  async function save() {
    if (validationError) {
      setError(validationError);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const row = await upsertDocumentTemplate({
        type,
        audience: effectiveAudience,
        levelId: effectiveAudience === "STUDENT" ? levelId : null,
        purposeId: isBonafide ? purposeId : null,
        textColor: draft.textColor.toUpperCase(),
        backgroundColor: draft.backgroundColor.toUpperCase(),
        bodyEn: draft.bodyEn,
        bodyAr: draft.bodyAr,
        reservePhoto: draft.reservePhoto,
        useDefaultSize: isIdCard ? draft.useDefaultSize : true,
        widthMm: isIdCard && !draft.useDefaultSize ? draft.widthMm : null,
        heightMm: isIdCard && !draft.useDefaultSize ? draft.heightMm : null,
      });
      onTemplateSaved(row);
      setSavedDraft(draft);
      setDirty(false);
      setSavedNotice(t("settings.tpl.saved"));
    } catch (cause) {
      setError(academicErrorMessage(cause, t("settings.tpl.saveFailed")));
    } finally {
      setSaving(false);
    }
  }

  const size = documentSizeMm(type, draft);
  const sample = sampleValues(effectiveAudience);
  const samplePurpose = purposes.find((p) => p.id === purposeId);
  sample.purpose = samplePurpose?.nameEn ?? "Bank";
  sample.schoolName = meta.tenant.name || sample.schoolName;
  const previewHtmlEn = renderTemplateHtml(draft.bodyEn, sample);
  const previewHtmlAr = renderTemplateHtml(
    draft.bodyAr,
    { ...sample, schoolName: meta.tenant.nameAr || sample.schoolName, purpose: samplePurpose?.nameAr ?? "Bank" },
  );

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)]">
      <div className="space-y-4">
        {studentOnly ? null : (
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor={`aud-${type}`}>{t("settings.tpl.audience")}</Label>
              <div className="flex gap-1" role="group" aria-label={t("settings.tpl.audience")}>
                {activeAudiences.map((value) => (
                  <Button
                    key={value}
                    type="button"
                    size="sm"
                    variant={effectiveAudience === value ? "default" : "outline"}
                    onClick={() => switchSelection(() => setAudience(value))}
                  >
                    {value === "STUDENT" ? t("settings.tpl.student") : t("settings.tpl.teacher")}
                  </Button>
                ))}
              </div>
            </div>
            {effectiveAudience === "STUDENT" ? (
              <div className="min-w-[190px] space-y-1.5">
                <Label htmlFor={`lvl-${type}`}>{t("settings.tpl.level")}</Label>
                {meta.levels.length === 0 ? (
                  <p className="text-xs text-destructive">{t("settings.tpl.noLevels")}</p>
                ) : (
                  <NativeSelect
                    id={`lvl-${type}`}
                    value={levelId}
                    onChange={(event) => switchSelection(() => setLevelId(event.target.value))}
                  >
                    {meta.levels.map((level) => (
                      <option key={level} value={level}>
                        {level.replace(/_/g, " ")}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </div>
            ) : null}
          </div>
        )}
        {studentOnly && meta.levels.length > 0 ? (
          <div className="max-w-[240px] space-y-1.5">
            <Label htmlFor={`lvl-${type}`}>{t("settings.tpl.level")}</Label>
            <NativeSelect
              id={`lvl-${type}`}
              value={levelId}
              onChange={(event) => switchSelection(() => setLevelId(event.target.value))}
            >
              {meta.levels.map((level) => (
                <option key={level} value={level}>
                  {level.replace(/_/g, " ")}
                </option>
              ))}
            </NativeSelect>
          </div>
        ) : null}
        {studentOnly && meta.levels.length === 0 ? (
          <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            {t("settings.tpl.noLevels")}
          </p>
        ) : null}

        {isBonafide ? (
          <div className="max-w-[320px] space-y-1.5">
            <Label htmlFor={`pur-${type}`}>{t("settings.tpl.purpose")}</Label>
            {audiencePurposes.length === 0 ? (
              <p className="text-xs text-muted-foreground">{t("settings.tpl.noPurposes")}</p>
            ) : (
              <NativeSelect
                id={`pur-${type}`}
                value={purposeId}
                onChange={(event) => switchSelection(() => setPurposeId(event.target.value))}
              >
                {audiencePurposes.map((purpose) => (
                  <option key={purpose.id} value={purpose.id}>
                    {purpose.nameEn}
                  </option>
                ))}
              </NativeSelect>
            )}
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <ColorField
            id={`text-color-${type}`}
            label={t("settings.tpl.textColor")}
            value={draft.textColor}
            onChange={(value) => update("textColor", value)}
          />
          <ColorField
            id={`bg-color-${type}`}
            label={t("settings.tpl.backgroundColor")}
            value={draft.backgroundColor}
            onChange={(value) => update("backgroundColor", value)}
          />
        </div>
        {hexError ? <p className="text-xs text-destructive">{hexError}</p> : null}

        {isIdCard ? (
          <div className="space-y-2 rounded-lg border bg-card p-3">
            <p className="text-sm font-medium">{t("settings.tpl.size")}</p>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name={`size-mode-${type}`}
                checked={draft.useDefaultSize}
                onChange={() => update("useDefaultSize", true)}
              />
              {t("settings.tpl.defaultSize")}
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name={`size-mode-${type}`}
                checked={!draft.useDefaultSize}
                onChange={() => {
                  setDraft((current) => ({
                    ...current,
                    useDefaultSize: false,
                    widthMm: current.widthMm ?? DEFAULT_ID_CARD_WIDTH_MM,
                    heightMm: current.heightMm ?? DEFAULT_ID_CARD_HEIGHT_MM,
                  }));
                  setDirty(true);
                }}
              />
              {t("settings.tpl.customSize")}
            </label>
            {!draft.useDefaultSize ? (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="space-y-1.5">
                  <Label htmlFor={`w-${type}`}>{t("settings.tpl.widthMm")}</Label>
                  <Input
                    id={`w-${type}`}
                    type="number"
                    step="0.1"
                    min={meta.limits.minMm}
                    max={meta.limits.maxMm}
                    value={width}
                    onChange={(event) => update("widthMm", Number(event.target.value))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`h-${type}`}>{t("settings.tpl.heightMm")}</Label>
                  <Input
                    id={`h-${type}`}
                    type="number"
                    step="0.1"
                    min={meta.limits.minMm}
                    max={meta.limits.maxMm}
                    value={height}
                    onChange={(event) => update("heightMm", Number(event.target.value))}
                  />
                </div>
              </div>
            ) : null}
            {sizeError ? <p className="text-xs text-destructive">{sizeError}</p> : null}
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2.5">
          <div>
            <p className="text-sm font-medium">{t("settings.tpl.reservePhoto")}</p>
            <p className="text-xs text-muted-foreground">{t("settings.tpl.reservePhotoDesc")}</p>
          </div>
          <Switch
            checked={draft.reservePhoto}
            onCheckedChange={(checked) => update("reservePhoto", Boolean(checked))}
            aria-label={t("settings.tpl.reservePhoto")}
          />
        </div>

        <div className="grid gap-4">
          <div className="space-y-1.5">
            <Label htmlFor={`body-en-${type}`}>{t("settings.tpl.bodyEn")}</Label>
            <Textarea
              id={`body-en-${type}`}
              ref={enRef}
              rows={4}
              dir="ltr"
              value={draft.bodyEn}
              onFocus={() => setLastField("en")}
              onChange={(event) => update("bodyEn", event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`body-ar-${type}`}>{t("settings.tpl.bodyAr")}</Label>
            <Textarea
              id={`body-ar-${type}`}
              ref={arRef}
              rows={4}
              dir="rtl"
              lang="ar"
              value={draft.bodyAr}
              onFocus={() => setLastField("ar")}
              onChange={(event) => update("bodyAr", event.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-sm font-medium">{t("settings.tpl.placeholders")}</p>
          <p className="text-xs text-muted-foreground">{t("settings.tpl.placeholdersHint")}</p>
          <div className="flex flex-wrap gap-1.5">
            {PLACEHOLDERS[effectiveAudience].map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => insertPlaceholder(name)}
                className="rounded-md border bg-muted/40 px-2 py-1 font-mono text-xs hover:bg-muted"
              >
                {`{{${name}}}`}
              </button>
            ))}
          </div>
        </div>

        {!matched ? (
          <p className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-xs text-foreground">
            {t("settings.tpl.fallbackHint")}
          </p>
        ) : null}
        {validationError && validationError !== "—" ? (
          <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
            {validationError}
          </p>
        ) : null}
        {error ? (
          <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        {dirty ? (
          <p className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm" role="status">
            {t("settings.tpl.unsaved")}
          </p>
        ) : null}
        {savedNotice ? (
          <p className="flex items-center gap-1.5 text-sm text-success" role="status">
            <Check className="size-4" /> {savedNotice}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={() => void save()} disabled={saving || !dirty || Boolean(validationError)}>
            <Save className="size-4" />
            {saving ? t("settings.tpl.saving") : t("settings.tpl.save")}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!dirty || saving}
            onClick={() => {
              setDraft(savedDraft);
              setDirty(false);
              setError("");
            }}
          >
            {t("settings.tpl.discard")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={saving}
            onClick={() => {
              setDraft(builtInTemplate(type));
              setDirty(true);
              setError("");
            }}
          >
            <RotateCcw className="size-4" />
            {t("settings.tpl.resetDefaults")}
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">{t("settings.tpl.livePreview")}</h3>
          <span className="text-xs text-muted-foreground">
            {isIdCard
              ? t("documents.gen.idCardSize", { w: size.widthMm, h: size.heightMm })
              : t("documents.gen.a4")}
            {" · "}
            {formatCmyk(draft.textColor)}
          </span>
        </div>
        <div className="rounded-lg border bg-muted/30 p-4">
          <div className="mx-auto w-fit">
            <DocumentPaper
              titleEn={TYPE_TITLES_EN[type]}
              titleAr={TYPE_TITLES_AR[type]}
              bodyEnHtml={previewHtmlEn}
              bodyArHtml={previewHtmlAr}
              textColor={draft.textColor}
              backgroundColor={draft.backgroundColor}
              reservePhoto={draft.reservePhoto}
              widthMm={size.widthMm}
              heightMm={size.heightMm}
              isA4={size.isA4}
              mode="rgb"
              schoolName={meta.tenant.name || "Sample School"}
              schoolNameAr={meta.tenant.nameAr}
              today={sample.today}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-2 rounded-md border bg-card px-2 py-1.5">
            <span className="inline-block size-4 rounded border" style={{ background: draft.textColor }} />
            <span className="truncate font-mono">{draft.textColor}</span>
            <span className="ms-auto text-muted-foreground">{formatCmyk(draft.textColor)}</span>
          </div>
          <div className="flex items-center gap-2 rounded-md border bg-card px-2 py-1.5">
            <span className="inline-block size-4 rounded border" style={{ background: draft.backgroundColor }} />
            <span className="truncate font-mono">{draft.backgroundColor}</span>
            <span className="ms-auto text-muted-foreground">{formatCmyk(draft.backgroundColor)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function testing(id: string, current: string) {
  return id === current;
}

function ColorField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const valid = HEX_RE.test(value);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} picker`}
          value={valid ? value : "#000000"}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          className="h-9.5 w-11 cursor-pointer rounded-lg border bg-transparent p-1"
        />
        <Input
          id={id}
          value={value}
          maxLength={7}
          spellCheck={false}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          className="font-mono"
        />
      </div>
      <p className="text-[11px] text-muted-foreground">{valid ? formatCmyk(value) : "—"}</p>
    </div>
  );
}
