/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import * as React from "react";
import { Download, Printer, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { useI18n } from "@/lib/i18n/locale-provider";
import {
  fetchDocumentPdf,
  getDocumentMeta,
  listBonafidePurposes,
  lookupDocumentPerson,
  renderDocument,
  type ApiBonafidePurpose,
  type ApiDocumentMeta,
  type ApiDocumentPerson,
  type ApiResolvedDocument,
} from "@/lib/api/documents";
import {
  STUDENT_DOCUMENT_TYPES,
  TEACHER_DOCUMENT_TYPES,
  documentSizeMm,
  type DocumentAudience,
  type DocumentType,
} from "@/lib/documents/templates";
import { formatCmyk, cmykSoftProof } from "@/lib/documents/color";
import { fetchFileBlob } from "@/lib/api/storage";
import { ApiError } from "@/lib/api/client";
import { academicErrorMessage } from "@/components/academics/academic-utils";
import { DocumentPaper } from "@/components/documents/document-paper";

export function DocumentsClient() {
  const { t } = useI18n();
  const [meta, setMeta] = React.useState<ApiDocumentMeta | null>(null);
  const [metaError, setMetaError] = React.useState("");
  const [audience, setAudience] = React.useState<DocumentAudience>("STUDENT");
  const [idNumber, setIdNumber] = React.useState("");
  const [lookupBusy, setLookupBusy] = React.useState(false);
  const [lookupError, setLookupError] = React.useState("");
  const [notFound, setNotFound] = React.useState(false);
  const [person, setPerson] = React.useState<ApiDocumentPerson | null>(null);
  const [type, setType] = React.useState<DocumentType | "">("");
  const [purposes, setPurposes] = React.useState<ApiBonafidePurpose[]>([]);
  const [purposeId, setPurposeId] = React.useState("");
  const [resolved, setResolved] = React.useState<ApiResolvedDocument | null>(null);
  const [previewBusy, setPreviewBusy] = React.useState(false);
  const [previewError, setPreviewError] = React.useState("");
  const [colorMode, setColorMode] = React.useState<"rgb" | "cmyk">("rgb");
  const [photoUrl, setPhotoUrl] = React.useState<string | null>(null);
  const [pdfBusy, setPdfBusy] = React.useState<"print" | "download" | null>(null);
  const [pdfNotice, setPdfNotice] = React.useState("");

  React.useEffect(() => {
    getDocumentMeta()
      .then(setMeta)
      .catch((cause) => setMetaError(academicErrorMessage(cause, t("settings.tpl.loadFailed"))));
  }, [t]);

  React.useEffect(() => {
    listBonafidePurposes(audience)
      .then((list) => {
        setPurposes(list.filter((p) => p.active));
      })
      .catch(() => setPurposes([]));
  }, [audience]);

  // Resolve the person's photo (stored as an authenticated storage object key).
  React.useEffect(() => {
    setPhotoUrl(null);
    if (!person?.photoUrl) return;
    let cancelled = false;
    let objectUrl: string | null = null;
    fetchFileBlob(person.photoUrl)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setPhotoUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setPhotoUrl(null);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [person?.photoUrl]);

  const types = audience === "STUDENT" ? STUDENT_DOCUMENT_TYPES : TEACHER_DOCUMENT_TYPES;

  function changeAudience(next: DocumentAudience) {
    if (next === audience) return;
    setAudience(next);
    setPerson(null);
    setResolved(null);
    setType("");
    setPurposeId("");
    setLookupError("");
    setNotFound(false);
    setPdfNotice("");
  }

  function changePerson() {
    setPerson(null);
    setResolved(null);
    setLookupError("");
    setNotFound(false);
    setPreviewError("");
    setPdfNotice("");
  }

  async function lookup(event: React.FormEvent) {
    event.preventDefault();
    const value = idNumber.trim();
    if (!value) {
      setLookupError(t("documents.gen.idRequired"));
      return;
    }
    setLookupBusy(true);
    setLookupError("");
    setNotFound(false);
    setPerson(null);
    setResolved(null);
    setPdfNotice("");
    try {
      const found = await lookupDocumentPerson(audience, value);
      setPerson(found);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) {
        setNotFound(true);
      } else {
        setLookupError(academicErrorMessage(cause, t("documents.gen.lookupFailed")));
      }
    } finally {
      setLookupBusy(false);
    }
  }

  React.useEffect(() => {
    if (!person || !type) {
      setResolved(null);
      setPreviewError("");
      return;
    }
    if (type === "BONAFIDE" && !purposeId) {
      setResolved(null);
      return;
    }
    let cancelled = false;
    setPreviewBusy(true);
    setPreviewError("");
    renderDocument({
      audience,
      idNumber: person.idNumber || idNumber.trim(),
      type,
      purposeId: type === "BONAFIDE" ? purposeId : undefined,
    })
      .then((result) => {
        if (!cancelled) setResolved(result);
      })
      .catch((cause) => {
        if (!cancelled) {
          setResolved(null);
          setPreviewError(academicErrorMessage(cause, t("documents.gen.previewFailed")));
        }
      })
      .finally(() => {
        if (!cancelled) setPreviewBusy(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [person?.id, audience, type, purposeId]);

  const ready = Boolean(person && type && (type !== "BONAFIDE" || purposeId));

  async function getPdf() {
    if (!person || !type) throw new Error(t("documents.gen.selectDocument"));
    return fetchDocumentPdf({
      audience,
      idNumber: person.idNumber || idNumber.trim(),
      type,
      purposeId: type === "BONAFIDE" ? purposeId : undefined,
      mode: "cmyk",
    });
  }

  async function downloadPdf() {
    if (!ready || !person || !type) return;
    setPdfBusy("download");
    setPdfNotice("");
    try {
      const { blob, colorMode: mode } = await getPdf();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${type.toLowerCase()}-${person.idNumber || "document"}-${mode}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (cause) {
      setPdfNotice(academicErrorMessage(cause, t("documents.gen.pdfFailed")));
    } finally {
      setPdfBusy(null);
    }
  }

  async function printPdf() {
    if (!ready || !person || !type) return;
    setPdfBusy("print");
    setPdfNotice("");
    try {
      const { blob } = await getPdf();
      const url = URL.createObjectURL(blob);
      const iframe = document.createElement("iframe");
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "0";
      iframe.title = "Document print";
      iframe.onload = () => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch {
          setPdfNotice(t("documents.gen.printFailed"));
        }
        window.setTimeout(() => {
          iframe.remove();
          URL.revokeObjectURL(url);
        }, 60_000);
      };
      iframe.src = url;
      document.body.appendChild(iframe);
    } catch (cause) {
      // Server PDF is unavailable: fall back to the browser print stylesheet
      // and say so clearly.
      setPdfNotice(academicErrorMessage(cause, t("documents.gen.pdfFailed")));
      window.print();
    } finally {
      setPdfBusy(null);
    }
  }

  const pdfCmyk = meta?.pdf.cmyk ?? false;
  const previewSize = resolved
    ? documentSizeMm(resolved.template.type, resolved.template)
    : null;

  return (
    <div className="space-y-5">
      <style>{`@media print {
        @page { size: ${previewSize ? `${previewSize.widthMm}mm ${previewSize.heightMm}mm` : "A4 portrait"}; margin: 0; }
      }`}</style>
      <div className="print:hidden">
        <h1 className="text-2xl font-semibold tracking-tight">{t("documents.gen.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("documents.gen.subtitle")}</p>
      </div>

      {metaError ? (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
          {metaError}
        </p>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] print:block">
        <div className="space-y-4 print:hidden">
          {/* 1. Audience */}
          <section className="space-y-2 rounded-lg border bg-card p-4">
            <h2 className="text-sm font-semibold">{t("documents.gen.audience")}</h2>
            <div className="flex gap-1" role="group" aria-label={t("documents.gen.audience")}>
              {(["STUDENT", "TEACHER"] as DocumentAudience[]).map((value) => (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  variant={audience === value ? "default" : "outline"}
                  onClick={() => changeAudience(value)}
                >
                  {value === "STUDENT" ? t("settings.tpl.student") : t("settings.tpl.teacher")}
                </Button>
              ))}
            </div>
          </section>

          {/* 2. ID lookup */}
          <section className="space-y-3 rounded-lg border bg-card p-4">
            <h2 className="text-sm font-semibold">{t("documents.gen.idNumber")}</h2>
            <form onSubmit={(event) => void lookup(event)} className="flex items-end gap-2">
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="doc-id-number" className="sr-only">
                  {t("documents.gen.idNumber")}
                </Label>
                <Input
                  id="doc-id-number"
                  value={idNumber}
                  onChange={(event) => setIdNumber(event.target.value)}
                  placeholder={
                    audience === "STUDENT"
                      ? t("documents.gen.idPlaceholderStudent")
                      : t("documents.gen.idPlaceholderTeacher")
                  }
                  autoComplete="off"
                />
              </div>
              <Button type="submit" disabled={lookupBusy}>
                <Search className="size-4" />
                {lookupBusy ? t("documents.gen.lookingUp") : t("documents.gen.lookup")}
              </Button>
            </form>
            {lookupError ? (
              <p className="text-sm text-destructive" role="alert">
                {lookupError}
              </p>
            ) : null}
            {notFound ? (
              <p className="rounded-lg border border-warning/40 bg-warning/10 p-2.5 text-sm" role="status">
                {t("documents.gen.notFound", {
                  audience: audience === "STUDENT" ? t("settings.tpl.student") : t("settings.tpl.teacher"),
                })}
              </p>
            ) : null}

            {person ? (
              <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3">
                <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-background">
                  {photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photoUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-lg font-semibold text-muted-foreground">
                      {person.fullName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-semibold">{person.fullName}</p>
                  <p className="font-mono text-xs text-muted-foreground">{person.idNumber}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {person.levelGradeEn}
                    {person.className ? ` · ${person.className}` : ""}
                  </p>
                  <button
                    type="button"
                    onClick={changePerson}
                    className="mt-1 text-xs text-primary underline-offset-2 hover:underline"
                  >
                    {t("documents.gen.changePerson")}
                  </button>
                </div>
              </div>
            ) : null}
          </section>

          {/* 3. Document type + purpose */}
          <section className="space-y-3 rounded-lg border bg-card p-4">
            <h2 className="text-sm font-semibold">{t("documents.gen.documentType")}</h2>
            <div className="grid gap-1.5">
              {types.map((value) => (
                <button
                  key={value}
                  type="button"
                  disabled={!person}
                  onClick={() => {
                    setType(value);
                    setPdfNotice("");
                    if (value === "BONAFIDE" && !purposeId && purposes[0]) setPurposeId(purposes[0].id);
                  }}
                  className={`rounded-lg border px-3 py-2 text-start text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    type === value
                      ? "border-2 border-primary bg-primary/5 font-semibold"
                      : "border-border bg-background hover:bg-muted/40"
                  }`}
                >
                  {t(`documents.gen.type.${value}`)}
                </button>
              ))}
            </div>
            {type === "BONAFIDE" ? (
              <div className="space-y-1.5">
                <Label htmlFor="doc-purpose">{t("documents.gen.purpose")}</Label>
                {purposes.length === 0 ? (
                  <p className="text-xs text-destructive">{t("documents.gen.purposeRequired")}</p>
                ) : (
                  <NativeSelect
                    id="doc-purpose"
                    value={purposeId}
                    onChange={(event) => {
                      setPurposeId(event.target.value);
                      setPdfNotice("");
                    }}
                  >
                    <option value="">{t("documents.gen.selectPurpose")}</option>
                    {purposes.map((purpose) => (
                      <option key={purpose.id} value={purpose.id}>
                        {purpose.nameEn} — {purpose.nameAr}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </div>
            ) : null}
          </section>
        </div>

        {/* 4. Preview + actions */}
        <section className="space-y-3 print:space-y-0">
          <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
            <h2 className="text-sm font-semibold">{t("documents.gen.preview")}</h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-lg border bg-card p-0.5" role="group" aria-label="Colour view">
                {(["rgb", "cmyk"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setColorMode(mode)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                      colorMode === mode
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {mode === "rgb" ? t("documents.gen.rgb") : t("documents.gen.cmyk")}
                  </button>
                ))}
              </div>
              <Button type="button" variant="outline" disabled={!ready || pdfBusy !== null} onClick={() => void printPdf()}>
                <Printer className="size-4" />
                {pdfBusy === "print" ? t("documents.gen.printing") : t("documents.gen.print")}
              </Button>
              <Button type="button" disabled={!ready || pdfBusy !== null} onClick={() => void downloadPdf()}>
                <Download className="size-4" />
                {pdfBusy === "download" ? t("documents.gen.downloading") : t("documents.gen.downloadPdf")}
              </Button>
            </div>
          </div>

          <div className="rounded-lg border bg-muted/20 p-4 print:border-0 print:bg-transparent print:p-0">
            {!ready ? (
              <p className="py-10 text-center text-sm text-muted-foreground">{t("documents.gen.selectDocument")}</p>
            ) : previewBusy && !resolved ? (
              <p className="py-10 text-center text-sm text-muted-foreground">{t("documents.gen.loadingPreview")}</p>
            ) : previewError ? (
              <p className="text-sm text-destructive" role="alert">
                {previewError}
              </p>
            ) : resolved ? (
              <div className="space-y-4 print:space-y-0">
                {resolved.template.isFallback ? (
                  <p className="rounded-lg border border-warning/40 bg-warning/10 p-2.5 text-xs print:hidden" role="status">
                    {t("documents.gen.fallbackNotice")}
                  </p>
                ) : null}

                <div className="mx-auto w-fit max-w-full">
                  <DocumentPaper
                    printable
                    titleEn={resolved.titles.en}
                    titleAr={resolved.titles.ar}
                    bodyEnHtml={resolved.rendered.bodyEnHtml}
                    bodyArHtml={resolved.rendered.bodyArHtml}
                    textColor={resolved.template.textColor}
                    backgroundColor={resolved.template.backgroundColor}
                    reservePhoto={resolved.template.reservePhoto}
                    widthMm={resolved.template.widthMm}
                    heightMm={resolved.template.heightMm}
                    isA4={resolved.template.isA4}
                    mode={colorMode}
                    photoUrl={photoUrl}
                    schoolName={resolved.tenant.name}
                    schoolNameAr={resolved.tenant.nameAr}
                    today={resolved.today}
                  />
                </div>

                <div className="space-y-2 print:hidden">
                  <div className="grid gap-2 text-xs sm:grid-cols-2">
                    {[
                      { label: t("settings.tpl.textColor"), hex: resolved.template.textColor },
                      { label: t("settings.tpl.backgroundColor"), hex: resolved.template.backgroundColor },
                    ].map((entry) => (
                      <div key={entry.label} className="flex items-center gap-2 rounded-md border bg-card px-2.5 py-1.5">
                        <span
                          className="inline-block size-5 rounded border"
                          style={{
                            background: colorMode === "cmyk" ? cmykSoftProof(entry.hex) : entry.hex,
                          }}
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium">{entry.label}</p>
                          <p className="truncate font-mono text-muted-foreground">
                            {entry.hex} · {formatCmyk(entry.hex)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {colorMode === "rgb" ? t("documents.gen.rgbNote") : t("documents.gen.cmykNote")}
                  </p>
                  <p className={`text-xs ${pdfCmyk ? "text-muted-foreground" : "text-destructive"}`}>
                    {pdfCmyk ? t("documents.gen.pdfNote") : t("documents.gen.pdfRgbFallback")}
                  </p>
                  {!resolved.pdf.arabicFont ? (
                    <p className="text-xs text-warning" role="status">
                      {t("documents.gen.pdfArabicFallback")}
                    </p>
                  ) : null}
                  {pdfNotice ? (
                    <p className="text-xs text-destructive" role="alert">
                      {pdfNotice}
                    </p>
                  ) : null}
                  <p className="text-xs text-muted-foreground">
                    {resolved.template.isA4
                      ? t("documents.gen.a4")
                      : t("documents.gen.idCardSize", {
                          w: resolved.template.widthMm,
                          h: resolved.template.heightMm,
                        })}
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
