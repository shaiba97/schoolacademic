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

export function AdmissionRecordDialog({
  student,
  open,
  onOpenChange,
}: {
  student: ApiStudent | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useI18n();
  const [variant, setVariant] = React.useState<AdmissionVariant>("fresh");
  const [mode, setMode] = React.useState<PrintMode>("rgb");

  React.useEffect(() => {
    if (student?.isTransferred) setVariant("transfer");
    else setVariant("fresh");
  }, [student]);

  if (!student) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[92vh] overflow-y-auto print:max-w-none print:shadow-none">
        <DialogHeader className="print:hidden">
          <DialogTitle>{t("admission.letterHeader")}</DialogTitle>
          <DialogDescription>{studentFullName(student)} · {student.roleNumber}</DialogDescription>
        </DialogHeader>

        <div className="print:hidden flex flex-wrap items-center gap-2 py-2">
          <label className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">Variant</span>
            <Select value={variant} onChange={(e) => setVariant(e.target.value as AdmissionVariant)} className="h-9">
              <option value="fresh">Fresh</option>
              <option value="transfer">Transfer</option>
              <option value="repeating">Repeating</option>
              <option value="promoted">Promoted</option>
            </Select>
          </label>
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
          <AdmissionPrint student={student} variant={variant} mode={mode} />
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
