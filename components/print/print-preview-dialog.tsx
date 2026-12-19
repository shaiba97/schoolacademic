"use client";

import * as React from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Select } from "@/components/ui/native-select";
import { useI18n } from "@/lib/i18n/locale-provider";
import { studentFullName } from "@/lib/api/mappers";
import type { ApiStudent } from "@/lib/api/types";
import { AdmissionPrint, type AdmissionVariant, type PrintMode } from "@/components/print/admission-print";
import { IdCardPrint } from "@/components/print/id-card-print";
import { TransferCertificatePrint } from "@/components/print/transfer-certificate-print";
import { BonafidePrint } from "@/components/print/bonafide-print";
import { DismissalNoticePrint } from "@/components/print/dismissal-notice-print";

export type PrintDocumentType = "admission" | "id-card" | "transfer" | "bonafide" | "dismissal";

const TITLE_BY_TYPE: Record<PrintDocumentType, string> = {
  admission: "Admission Record",
  "id-card": "Student ID Card",
  transfer: "Transfer Certificate",
  bonafide: "Bonafide Certificate",
  dismissal: "Dismissal Notice",
};

export function PrintPreviewDialog({
  student,
  type,
  open,
  onOpenChange,
}: {
  student: ApiStudent | null;
  type: PrintDocumentType;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useI18n();
  const [mode, setMode] = React.useState<PrintMode>("rgb");
  const [variant, setVariant] = React.useState<AdmissionVariant>("fresh");
  const [bonafidePurpose, setBonafidePurpose] = React.useState<"scholarship" | "visa" | "bank" | "transport">("scholarship");
  const [dismissalReason, setDismissalReason] = React.useState<"disciplinary" | "academic" | "financial" | "other">("disciplinary");

  React.useEffect(() => {
    if (student?.isTransferred) setVariant("transfer");
    else setVariant("fresh");
  }, [student]);

  if (!student) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[92vh] overflow-y-auto print:max-w-none print:shadow-none">
        <DialogHeader className="print:hidden">
          <DialogTitle>{TITLE_BY_TYPE[type]}</DialogTitle>
          <DialogDescription>{studentFullName(student)} · {student.roleNumber}</DialogDescription>
        </DialogHeader>

        <div className="print:hidden flex flex-wrap items-center gap-2 py-2">
          {type === "admission" ? (
            <label className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Variant</span>
              <Select value={variant} onChange={(e) => setVariant(e.target.value as AdmissionVariant)} className="h-9">
                <option value="fresh">Fresh</option>
                <option value="transfer">Transfer</option>
                <option value="repeating">Repeating</option>
                <option value="promoted">Promoted</option>
              </Select>
            </label>
          ) : null}
          {type === "bonafide" ? (
            <label className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Purpose</span>
              <Select value={bonafidePurpose} onChange={(e) => setBonafidePurpose(e.target.value as "scholarship" | "visa" | "bank" | "transport")} className="h-9">
                <option value="scholarship">Scholarship</option>
                <option value="visa">Visa</option>
                <option value="bank">Bank</option>
                <option value="transport">Transport</option>
              </Select>
            </label>
          ) : null}
          {type === "dismissal" ? (
            <label className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Reason</span>
              <Select value={dismissalReason} onChange={(e) => setDismissalReason(e.target.value as "disciplinary" | "academic" | "financial" | "other")} className="h-9">
                <option value="disciplinary">Disciplinary</option>
                <option value="academic">Academic</option>
                <option value="financial">Financial</option>
                <option value="other">Other</option>
              </Select>
            </label>
          ) : null}
          <div className="flex items-center gap-1 rounded border p-0.5">
            <Button size="sm" variant={mode === "rgb" ? "default" : "ghost"} onClick={() => setMode("rgb")}>
              RGB
            </Button>
            <Button size="sm" variant={mode === "cmyk" ? "default" : "ghost"} onClick={() => setMode("cmyk")}>
              CMYK
            </Button>
          </div>
        </div>

        <div className="overflow-auto rounded border bg-muted/30 p-2 print:border-0 print:bg-transparent print:p-0">
          {type === "admission" ? (
            <AdmissionPrint student={student} variant={variant} mode={mode} />
          ) : type === "id-card" ? (
            <div className="flex flex-col gap-4 items-center">
              <IdCardPrint student={student} variant="front" mode={mode} />
              <IdCardPrint student={student} variant="back" mode={mode} />
            </div>
          ) : type === "transfer" ? (
            <TransferCertificatePrint student={student} mode={mode} />
          ) : type === "bonafide" ? (
            <BonafidePrint student={student} purpose={bonafidePurpose} mode={mode} />
          ) : (
            <DismissalNoticePrint student={student} reason={dismissalReason} mode={mode} />
          )}
        </div>

        <DialogFooter className="print:hidden gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.close")}
          </Button>
          <Button type="button" variant="outline" onClick={() => window.print()}>
            <Printer size={14} /> {t("common.print")}
          </Button>
          <Button type="button" onClick={() => window.print()}>
            {t("admission.downloadPdf")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}