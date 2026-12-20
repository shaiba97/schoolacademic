import { academicApiFetch } from "./client";
import type { DocumentAudience, DocumentType, TemplateDraft } from "@/lib/documents/templates";

export type ApiDocumentTemplate = TemplateDraft & {
  id: string;
  tenantId: string;
  type: DocumentType;
  audience: DocumentAudience;
  levelId: string | null;
  purposeId: string | null;
};

export type ApiBonafidePurpose = {
  id: string;
  tenantId: string;
  nameEn: string;
  nameAr: string;
  audience: DocumentAudience;
  active: boolean;
};

export type ApiDocumentMeta = {
  levels: string[];
  tenant: { name: string; nameAr: string };
  placeholders: Record<DocumentAudience, string[]>;
  limits: {
    minMm: number;
    maxMm: number;
    defaultIdCardWidthMm: number;
    defaultIdCardHeightMm: number;
  };
  pdf: { cmyk: boolean; arabicFont: boolean };
};

export type ApiDocumentPerson = {
  audience: DocumentAudience;
  id: string;
  idNumber: string;
  fullName: string;
  photoUrl: string | null;
  levelId: string | null;
  gradeNumber: number | null;
  levelGradeEn: string;
  levelGradeAr: string;
  dateOfBirth: string | null;
  genderEn: string;
  genderAr: string;
  joinedDate: string | null;
  positionEn: string;
  positionAr: string;
  className: string | null;
};

export type ApiResolvedDocument = {
  template: TemplateDraft & {
    id: string | null;
    type: DocumentType;
    audience: DocumentAudience;
    levelId: string | null;
    purposeId: string | null;
    isFallback: boolean;
    widthMm: number;
    heightMm: number;
    isA4: boolean;
  };
  titles: { en: string; ar: string };
  person: ApiDocumentPerson;
  tenant: { name: string; nameAr: string };
  purpose: { id: string; nameEn: string; nameAr: string } | null;
  rendered: { bodyEnHtml: string; bodyArHtml: string };
  pdf: { cmyk: boolean; arabicFont: boolean };
  today: string;
};

export type UpsertDocumentTemplatePayload = {
  type: DocumentType;
  audience: DocumentAudience;
  levelId?: string | null;
  purposeId?: string | null;
  textColor: string;
  backgroundColor: string;
  bodyEn: string;
  bodyAr: string;
  reservePhoto: boolean;
  useDefaultSize?: boolean;
  widthMm?: number | null;
  heightMm?: number | null;
};

export function getDocumentMeta() {
  return academicApiFetch<ApiDocumentMeta>("/documents/meta");
}

export function listDocumentTemplates() {
  return academicApiFetch<ApiDocumentTemplate[]>("/documents/templates");
}

export function upsertDocumentTemplate(payload: UpsertDocumentTemplatePayload) {
  return academicApiFetch<ApiDocumentTemplate>("/documents/templates", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function listBonafidePurposes(audience?: DocumentAudience) {
  const query = audience ? `?audience=${audience}` : "";
  return academicApiFetch<ApiBonafidePurpose[]>(`/documents/bonafide-purposes${query}`);
}

export function createBonafidePurpose(payload: { nameEn: string; nameAr: string; audience: DocumentAudience }) {
  return academicApiFetch<ApiBonafidePurpose>("/documents/bonafide-purposes", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateBonafidePurpose(
  id: string,
  payload: { nameEn?: string; nameAr?: string; active?: boolean },
) {
  return academicApiFetch<ApiBonafidePurpose>(`/documents/bonafide-purposes/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteBonafidePurpose(id: string) {
  return academicApiFetch<{ id: string }>(`/documents/bonafide-purposes/${id}`, { method: "DELETE" });
}

export function lookupDocumentPerson(audience: DocumentAudience, idNumber: string) {
  const params = new URLSearchParams({ audience, idNumber });
  return academicApiFetch<ApiDocumentPerson>(`/documents/lookup?${params.toString()}`);
}

export function renderDocument(params: {
  audience: DocumentAudience;
  idNumber: string;
  type: DocumentType;
  purposeId?: string;
}) {
  const query = new URLSearchParams({
    audience: params.audience,
    idNumber: params.idNumber,
    type: params.type,
  });
  if (params.purposeId) query.set("purposeId", params.purposeId);
  return academicApiFetch<ApiResolvedDocument>(`/documents/render?${query.toString()}`);
}

export function documentPdfQuery(params: {
  audience: DocumentAudience;
  idNumber: string;
  type: DocumentType;
  purposeId?: string;
  mode?: "cmyk" | "rgb";
}) {
  const query = new URLSearchParams({
    audience: params.audience,
    idNumber: params.idNumber,
    type: params.type,
    mode: params.mode ?? "cmyk",
  });
  if (params.purposeId) query.set("purposeId", params.purposeId);
  return query.toString();
}

/** Fetches the print-ready PDF through the same-origin proxy as a blob. */
export async function fetchDocumentPdf(params: {
  audience: DocumentAudience;
  idNumber: string;
  type: DocumentType;
  purposeId?: string;
  mode?: "cmyk" | "rgb";
}): Promise<{ blob: Blob; colorMode: string; arabicFont: boolean }> {
  const response = await fetch(`/api/backend/documents/pdf?${documentPdfQuery(params)}`, {
    credentials: "include",
    cache: "no-store",
  });
  if (!response.ok) {
    let message = `Could not generate PDF (status ${response.status})`;
    try {
      const body = await response.json();
      if (body && typeof body.message === "string") message = body.message;
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message);
  }
  return {
    blob: await response.blob(),
    colorMode: response.headers.get("X-Document-Color") ?? params.mode ?? "cmyk",
    arabicFont: response.headers.get("X-Document-Arabic") !== "0",
  };
}
