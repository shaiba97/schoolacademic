export const DOCUMENT_TYPES = ["ADMISSION", "ID_CARD", "BONAFIDE", "TRANSFER", "FIRE_NOTICE"] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const DOCUMENT_AUDIENCES = ["STUDENT", "TEACHER"] as const;
export type DocumentAudience = (typeof DOCUMENT_AUDIENCES)[number];

export const STUDENT_DOCUMENT_TYPES: DocumentType[] = ["ADMISSION", "ID_CARD", "BONAFIDE", "TRANSFER", "FIRE_NOTICE"];
export const TEACHER_DOCUMENT_TYPES: DocumentType[] = ["ID_CARD", "BONAFIDE", "TRANSFER", "FIRE_NOTICE"];

export const DEFAULT_ID_CARD_WIDTH_MM = 85.6;
export const DEFAULT_ID_CARD_HEIGHT_MM = 54;
export const MIN_DOCUMENT_MM = 40;
export const MAX_DOCUMENT_MM = 200;

export const PLACEHOLDERS: Record<DocumentAudience, readonly string[]> = {
  STUDENT: [
    "fullName",
    "rollNumber",
    "dateOfBirth",
    "gender",
    "levelGrade",
    "joinedDate",
    "schoolName",
    "purpose",
    "today",
  ],
  TEACHER: [
    "fullName",
    "rollNumber",
    "dateOfBirth",
    "gender",
    "joinedDate",
    "schoolName",
    "purpose",
    "today",
    "position",
  ],
};

export type TemplateDraft = {
  textColor: string;
  backgroundColor: string;
  bodyEn: string;
  bodyAr: string;
  reservePhoto: boolean;
  useDefaultSize: boolean;
  widthMm: number | null;
  heightMm: number | null;
};

export function builtInTemplate(type: DocumentType): TemplateDraft {
  const common = { useDefaultSize: true, widthMm: null as number | null, heightMm: null as number | null };
  switch (type) {
    case "ADMISSION":
      return {
        ...common,
        textColor: "#5C1A1B",
        backgroundColor: "#F5EFE6",
        bodyEn:
          "This is to certify that {{fullName}} (Roll number {{rollNumber}}), born on {{dateOfBirth}}, gender {{gender}}, is admitted to {{levelGrade}} on {{joinedDate}} at {{schoolName}}.",
        bodyAr:
          "تشهد إدارة المدرسة بأن الطالب {{fullName}} (رقم القيد {{rollNumber}})، المولود في {{dateOfBirth}}، الجنس {{gender}}، قد قُبل في {{levelGrade}} بتاريخ {{joinedDate}} بمدرسة {{schoolName}}.",
        reservePhoto: true,
      };
    case "ID_CARD":
      return {
        ...common,
        textColor: "#1F3864",
        backgroundColor: "#EEF3FA",
        bodyEn: "{{fullName}}\n{{rollNumber}}\n{{levelGrade}}\n{{schoolName}}",
        bodyAr: "{{fullName}}\n{{rollNumber}}\n{{levelGrade}}\n{{schoolName}}",
        reservePhoto: true,
      };
    case "BONAFIDE":
      return {
        ...common,
        textColor: "#1A1C1C",
        backgroundColor: "#FFFFFF",
        bodyEn:
          "This is to certify that {{fullName}} (Roll number {{rollNumber}}) is a member of {{schoolName}} during {{levelGrade}}. This certificate is issued on {{today}} for {{purpose}}.",
        bodyAr:
          "تشهد إدارة المدرسة بأن {{fullName}} (رقم القيد {{rollNumber}}) من منتسبي {{schoolName}} خلال {{levelGrade}}. صدرت هذه الشهادة بتاريخ {{today}} لغرض {{purpose}}.",
        reservePhoto: false,
      };
    case "TRANSFER":
      return {
        ...common,
        textColor: "#1A1C1C",
        backgroundColor: "#FFFFFF",
        bodyEn:
          "This is to certify that {{fullName}} (Roll number {{rollNumber}}) of {{levelGrade}} has been transferred from {{schoolName}} on {{today}}.",
        bodyAr:
          "تشهد إدارة المدرسة بأن {{fullName}} (رقم القيد {{rollNumber}}) في {{levelGrade}} قد نُقل من {{schoolName}} بتاريخ {{today}}.",
        reservePhoto: false,
      };
    case "FIRE_NOTICE":
      return {
        ...common,
        textColor: "#BA1A1A",
        backgroundColor: "#FFF5F5",
        bodyEn:
          "This notice confirms that {{fullName}} ({{rollNumber}}) has been terminated from {{schoolName}} with effect from {{today}}.",
        bodyAr:
          "يُعلم بهذا الإشعار أن {{fullName}} ({{rollNumber}}) قد أُنهيت خدمته من {{schoolName}} اعتباراً من {{today}}.",
        reservePhoto: false,
      };
  }
}

export function resolveIdCardSize(template: Pick<TemplateDraft, "useDefaultSize" | "widthMm" | "heightMm">) {
  if (template.useDefaultSize || !template.widthMm || !template.heightMm) {
    return { widthMm: DEFAULT_ID_CARD_WIDTH_MM, heightMm: DEFAULT_ID_CARD_HEIGHT_MM };
  }
  return { widthMm: template.widthMm, heightMm: template.heightMm };
}

export function documentSizeMm(type: DocumentType, template: TemplateDraft) {
  if (type === "ID_CARD") return { ...resolveIdCardSize(template), isA4: false };
  return { widthMm: 210, heightMm: 297, isA4: true };
}

const PLACEHOLDER_RE = /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g;

export function unknownPlaceholders(audience: DocumentAudience, texts: Array<string | null | undefined>): string[] {
  const allowed = new Set(PLACEHOLDERS[audience]);
  const unknown = new Set<string>();
  for (const text of texts) {
    if (!text) continue;
    for (const match of text.matchAll(PLACEHOLDER_RE)) {
      if (!allowed.has(match[1])) unknown.add(match[1]);
    }
  }
  return [...unknown];
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Substitutes placeholders, escapes HTML, and turns newlines into <br />. */
export function renderTemplateHtml(template: string, values: Record<string, string>): string {
  const escaped = escapeHtml(template);
  const replaced = escaped.replace(PLACEHOLDER_RE, (_match, key: string) => escapeHtml(values[key] ?? ""));
  return replaced.replace(/\r?\n/g, "<br />");
}

export function sampleValues(audience: DocumentAudience): Record<string, string> {
  return {
    fullName: audience === "TEACHER" ? "Sara Ahmed Hassan" : "Daniel Deng Kuol",
    rollNumber: audience === "TEACHER" ? "26CSM030" : "26CS2R30",
    dateOfBirth: "2010-04-12",
    gender: audience === "TEACHER" ? "female" : "male",
    levelGrade: audience === "TEACHER" ? "Mathematics" : "secondary · Grade 1",
    joinedDate: "2024-09-01",
    schoolName: "Comboni Secondary School",
    purpose: audience === "TEACHER" ? "Bank" : "Bank",
    today: new Date().toISOString().slice(0, 10),
    position: "Mathematics",
  };
}

export function documentTypeLabel(type: DocumentType): string {
  switch (type) {
    case "ADMISSION":
      return "Admission";
    case "ID_CARD":
      return "ID Card";
    case "BONAFIDE":
      return "Bonafide Certificate";
    case "TRANSFER":
      return "Transfer Certificate";
    case "FIRE_NOTICE":
      return "Fire Notice";
  }
}
