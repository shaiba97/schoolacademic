/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/locale-provider";
import {
  getDocumentMeta,
  listBonafidePurposes,
  listDocumentTemplates,
  type ApiBonafidePurpose,
  type ApiDocumentMeta,
  type ApiDocumentTemplate,
} from "@/lib/api/documents";
import {
  DOCUMENT_TYPES,
  type DocumentAudience,
  type DocumentType,
} from "@/lib/documents/templates";
import { academicErrorMessage } from "@/components/academics/academic-utils";
import { DocumentTemplateForm } from "@/components/settings/document-template-form";
import { BonafidePurposes } from "@/components/settings/bonafide-purposes";
import { ExamRoomsSettings } from "@/components/settings/exam-rooms-settings";
import { ExamsPerYearSettings } from "@/components/settings/exams-per-year-settings";

type SectionKey = DocumentType | "EXAM_ROOMS";
const SECTIONS: SectionKey[] = [...DOCUMENT_TYPES, "EXAM_ROOMS"];

export function DocumentSettingsClient() {
  const { t } = useI18n();
  const [section, setSection] = React.useState<SectionKey>("ADMISSION");
  const [meta, setMeta] = React.useState<ApiDocumentMeta | null>(null);
  const [templates, setTemplates] = React.useState<ApiDocumentTemplate[]>([]);
  const [purposes, setPurposes] = React.useState<ApiBonafidePurpose[]>([]);
  const [bonafideAudience, setBonafideAudience] = React.useState<DocumentAudience>("STUDENT");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  const reloadPurposes = React.useCallback(async () => {
    try {
      setPurposes(await listBonafidePurposes());
    } catch {
      // The section shows its own load error; keep the list as-is here.
    }
  }, []);

  React.useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("section") as SectionKey | null;
    if (requested && SECTIONS.includes(requested)) setSection(requested);
  }, []);

  React.useEffect(() => {
    Promise.all([getDocumentMeta(), listDocumentTemplates(), listBonafidePurposes()])
      .then(([m, tpl, pur]) => {
        setMeta(m);
        setTemplates(tpl);
        setPurposes(pur);
      })
      .catch((cause) => setError(academicErrorMessage(cause, t("settings.tpl.loadFailed"))))
      .finally(() => setLoading(false));
  }, [t]);

  function onTemplateSaved(row: ApiDocumentTemplate) {
    setTemplates((current) => {
      const index = current.findIndex((item) => item.id === row.id);
      if (index >= 0) {
        const next = current.slice();
        next[index] = row;
        return next;
      }
      const exactKey = (item: ApiDocumentTemplate) =>
        item.type === row.type &&
        item.audience === row.audience &&
        (item.levelId ?? null) === (row.levelId ?? null) &&
        (item.purposeId ?? null) === (row.purposeId ?? null);
      const existing = current.findIndex(exactKey);
      if (existing >= 0) {
        const next = current.slice();
        next[existing] = row;
        return next;
      }
      return [...current, row];
    });
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("settings.tpl.heading")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("settings.tpl.subheading")}</p>
      </div>

      <div
        className="flex flex-wrap gap-1 rounded-lg border bg-card p-1"
        role="tablist"
        aria-label={t("settings.tpl.heading")}
      >
        {SECTIONS.map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={section === key}
            onClick={() => setSection(key)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              section === key
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {t(`settings.tpl.sec.${key}`)}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">{t("settings.tpl.loading")}</p>
      ) : error ? (
        <p
          className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      ) : !meta ? null : section === "EXAM_ROOMS" ? (
        <div role="tabpanel" aria-label={t("settings.tpl.sec.EXAM_ROOMS")} className="space-y-5">
          <ExamsPerYearSettings />
          <ExamRoomsSettings />
        </div>
      ) : (
        <div
          role="tabpanel"
          aria-label={t(`settings.tpl.sec.${section}`)}
          className="space-y-5 rounded-lg border bg-card p-4"
        >
          <h2 className="text-base font-semibold">{t(`settings.tpl.sec.${section}`)}</h2>
          {section === "BONAFIDE" ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-end gap-3">
                <div className="space-y-1.5">
                  <p className="text-sm font-medium">{t("settings.tpl.audience")}</p>
                  <div className="flex gap-1" role="group" aria-label={t("settings.tpl.audience")}>
                    {(["STUDENT", "TEACHER"] as DocumentAudience[]).map((value) => (
                      <Button
                        key={value}
                        type="button"
                        size="sm"
                        variant={bonafideAudience === value ? "default" : "outline"}
                        onClick={() => setBonafideAudience(value)}
                      >
                        {value === "STUDENT" ? t("settings.tpl.student") : t("settings.tpl.teacher")}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
              <BonafidePurposes
                key={bonafideAudience}
                audience={bonafideAudience}
                onChanged={() => void reloadPurposes()}
              />
            </div>
          ) : null}
          <DocumentTemplateForm
            key={section}
            type={section}
            meta={meta}
            templates={templates}
            purposes={purposes}
            onTemplateSaved={onTemplateSaved}
          />
        </div>
      )}
    </div>
  );
}
