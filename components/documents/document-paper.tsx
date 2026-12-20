/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import * as React from "react";
import { cmykSoftProof } from "@/lib/documents/color";

export type DocumentPaperProps = {
  titleEn: string;
  titleAr: string;
  bodyEnHtml: string;
  bodyArHtml: string;
  textColor: string;
  backgroundColor: string;
  reservePhoto: boolean;
  widthMm: number;
  heightMm: number;
  isA4: boolean;
  mode: "rgb" | "cmyk";
  photoUrl?: string | null;
  schoolName?: string;
  schoolNameAr?: string;
  today?: string;
  className?: string;
  printable?: boolean;
};

/**
 * Shared paper preview used by Settings (live preview) and the Documents page.
 * The RGB view uses the stored HEX colours; the CMYK view is a soft proof that
 * simulates ink on paper.
 */
export function DocumentPaper({
  titleEn,
  titleAr,
  bodyEnHtml,
  bodyArHtml,
  textColor,
  backgroundColor,
  reservePhoto,
  widthMm,
  heightMm,
  isA4,
  mode,
  photoUrl,
  schoolName,
  schoolNameAr,
  today,
  className,
  printable = false,
}: DocumentPaperProps) {
  const text = mode === "cmyk" ? cmykSoftProof(textColor) : textColor;
  const bg = mode === "cmyk" ? cmykSoftProof(backgroundColor) : backgroundColor;
  const maxWidth = isA4 ? 560 : Math.min(360, Math.max(260, widthMm * 3.4));
  const baseFont = isA4 ? 13 : 9;

  const photoBox = reservePhoto ? (
    <div
      className="flex shrink-0 items-center justify-center overflow-hidden border"
      style={{
        width: isA4 ? 86 : 58,
        height: isA4 ? 86 : 58,
        borderColor: text,
        aspectRatio: "600 / 600",
      }}
      aria-label="Photo placeholder 600x600"
    >
      {photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="px-1 text-center" style={{ fontSize: 8, color: text, opacity: 0.65 }}>
          600×600
        </span>
      )}
    </div>
  ) : null;

  return (
    <div
      id={printable ? "document-print-root" : undefined}
      className={className}
      style={{
        width: "100%",
        maxWidth,
        aspectRatio: `${widthMm} / ${heightMm}`,
        background: bg,
        color: text,
        border: `1px solid ${mode === "cmyk" ? "#c7c7c7" : "rgba(0,0,0,0.12)"}`,
        boxShadow: mode === "cmyk" ? "inset 0 0 24px rgba(0,0,0,0.05)" : undefined,
        padding: isA4 ? "8% 7%" : "7% 6%",
        display: "flex",
        flexDirection: "column",
        gap: isA4 ? 12 : 6,
        overflow: "hidden",
        fontSize: baseFont,
        lineHeight: 1.55,
        fontFamily: isA4 ? "var(--font-sans, sans-serif)" : "var(--font-sans, sans-serif)",
      }}
      data-color-mode={mode}
      data-paper="document"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 text-start">
          {schoolName ? (
            <p
              className="truncate font-semibold"
              style={{ fontSize: isA4 ? 12 : 8.5, opacity: 0.85 }}
            >
              {schoolName}
            </p>
          ) : null}
          <h2 className="font-semibold" style={{ fontSize: isA4 ? 19 : 12 }}>
            {titleEn}
          </h2>
        </div>
        {!isA4 ? photoBox : null}
      </div>

      {isA4 ? (
        <div className="flex flex-col items-center gap-1 border-y py-2" style={{ borderColor: text }}>
          <h3 className="font-semibold" style={{ fontSize: 16 }}>
            {titleAr}
          </h3>
          {schoolNameAr ? (
            <p style={{ fontSize: 11, opacity: 0.8 }}>{schoolNameAr}</p>
          ) : null}
        </div>
      ) : (
        <h3 className="font-semibold" style={{ fontSize: 10 }} dir="rtl">
          {titleAr}
        </h3>
      )}

      <div className={`flex min-h-0 flex-1 gap-3 ${isA4 ? "flex-row-reverse items-start" : "items-start"}`}>
        {isA4 ? photoBox : null}
        <div className="min-w-0 flex-1 space-y-2">
          <div
            className="break-words"
            style={{ fontSize: baseFont, textAlign: "start" }}
            // Server-rendered HTML is escaped (backend renderTemplateHtml);
            // settings preview also escapes before injecting.
            dangerouslySetInnerHTML={{ __html: bodyEnHtml }}
          />
          <div
            className="break-words"
            dir="rtl"
            lang="ar"
            style={{ fontSize: baseFont, textAlign: "right" }}
            dangerouslySetInnerHTML={{ __html: bodyArHtml }}
          />
        </div>
      </div>

      {today || schoolName ? (
        <p className="mt-auto text-center" style={{ fontSize: isA4 ? 9.5 : 7, opacity: 0.7 }}>
          {[schoolName, schoolNameAr && schoolNameAr !== schoolName ? schoolNameAr : null, today]
            .filter(Boolean)
            .join(" · ")}
        </p>
      ) : null}
    </div>
  );
}
