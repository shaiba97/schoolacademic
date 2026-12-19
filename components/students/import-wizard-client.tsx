"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Download, FileSpreadsheet, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { useI18n } from "@/lib/i18n/locale-provider";
import { createStudent } from "@/lib/api/students";
import type { CreateStudentPayload } from "@/lib/api/types";
import { academicErrorMessage } from "@/components/academics/academic-utils";

type Step = "upload" | "map" | "validate" | "preview" | "importing" | "done";

const STUDENT_FIELDS: Array<{ key: string; label: string; required: boolean }> = [
  { key: "firstName", label: "First name", required: true },
  { key: "lastName", label: "Last name", required: false },
  { key: "motherFullname", label: "Mother's name", required: false },
  { key: "fatherFullname", label: "Father's name", required: false },
  { key: "dateOfBirth", label: "Date of birth", required: false },
  { key: "gender", label: "Gender", required: false },
  { key: "phone", label: "Phone", required: false },
  { key: "address", label: "Address", required: false },
  { key: "educationLevel", label: "Education level", required: true },
  { key: "grade", label: "Grade", required: true },
];

function parseCsv(text: string): string[][] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
  return lines.map((line) => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"') {
          if (line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          current += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ",") {
          result.push(current.trim());
          current = "";
        } else {
          current += ch;
        }
      }
    }
    result.push(current.trim());
    return result;
  });
}

export function ImportWizardClient() {
  const router = useRouter();
  const { t } = useI18n();
  const [step, setStep] = React.useState<Step>("upload");
  const [fileName, setFileName] = React.useState("");
  const [headers, setHeaders] = React.useState<string[]>([]);
  const [rows, setRows] = React.useState<string[][]>([]);
  const [mapping, setMapping] = React.useState<Record<string, number>>({});
  const [errors, setErrors] = React.useState<string[]>([]);
  const [imported, setImported] = React.useState(0);
  const [failed, setFailed] = React.useState(0);
  const [importLog, setImportLog] = React.useState<string[]>([]);
  const fileRef = React.useRef<HTMLInputElement>(null);

  function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = String(e.target?.result ?? "");
      const parsed = parseCsv(text);
      if (parsed.length === 0) {
        setErrors(["File is empty."]);
        return;
      }
      setHeaders(parsed[0]);
      setRows(parsed.slice(1));
      // Auto-map by header name
      const autoMap: Record<string, number> = {};
      for (const field of STUDENT_FIELDS) {
        const idx = parsed[0].findIndex(
          (h) => h.toLowerCase().replace(/[^a-z]/g, "") === field.key.toLowerCase().replace(/[^a-z]/g, ""),
        );
        if (idx >= 0) autoMap[field.key] = idx;
      }
      setMapping(autoMap);
      setStep("map");
    };
    reader.readAsText(file);
  }

  function validate(): string[] {
    const errs: string[] = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      for (const field of STUDENT_FIELDS) {
        if (field.required && mapping[field.key] !== undefined) {
          const val = row[mapping[field.key]]?.trim();
          if (!val) {
            errs.push(`Row ${i + 2}: ${field.label} is required.`);
          }
        }
      }
    }
    return errs;
  }

  async function doImport() {
    setStep("importing");
    setImported(0);
    setFailed(0);
    setImportLog([]);
    let ok = 0;
    let fail = 0;
    const log: string[] = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const payload: Record<string, unknown> = {};
      for (const field of STUDENT_FIELDS) {
        const idx = mapping[field.key];
        if (idx !== undefined) {
          const val = row[idx]?.trim();
          if (val) {
            if (field.key === "grade") payload[field.key] = Number(val);
            else payload[field.key] = val;
          }
        }
      }
      try {
        await createStudent(payload as unknown as CreateStudentPayload);
        ok++;
        log.push(`Row ${i + 2}: imported.`);
      } catch (cause) {
        fail++;
        log.push(`Row ${i + 2}: ${academicErrorMessage(cause, "Failed")}`);
      }
      setImported(ok);
      setFailed(fail);
      setImportLog([...log]);
    }
    setStep("done");
  }

  function downloadTemplate() {
    const csv = STUDENT_FIELDS.map((f) => f.label).join(",") + "\n";
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "student-import-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => router.push("/students/all")}>
          <ArrowLeft size={14} /> Back to students
        </Button>
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">Import students from CSV</h1>
      <p className="text-sm text-muted-foreground">
        Upload a CSV file exported from Excel. Map columns to student fields, validate, and import.
      </p>

      {step === "upload" ? (
        <Card>
          <CardHeader><CardTitle className="text-sm">Upload file</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => fileRef.current?.click()}>
                <Upload size={14} /> Choose CSV file
              </Button>
              <Button variant="ghost" size="sm" onClick={downloadTemplate}>
                <Download size={14} /> Download template
              </Button>
              <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handleFile} />
            </div>
            {errors.length > 0 ? (
              <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                {errors.map((e, i) => <p key={i}>{e}</p>)}
              </div>
            ) : null}
            <p className="text-xs text-muted-foreground">
              Supports CSV files. Export your Excel sheet as CSV first.
            </p>
          </CardContent>
        </Card>
      ) : null}

      {step === "map" ? (
        <Card>
          <CardHeader><CardTitle className="text-sm">Map columns</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">{rows.length} rows found in {fileName}.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {STUDENT_FIELDS.map((field) => (
                <label key={field.key} className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-muted-foreground">
                    {field.label}{field.required ? " *" : ""}
                  </span>
                  <select
                    value={mapping[field.key] ?? ""}
                    onChange={(e) => {
                      const v = e.target.value;
                      setMapping((prev) => {
                        const next = { ...prev };
                        if (v === "") delete next[field.key];
                        else next[field.key] = Number(v);
                        return next;
                      });
                    }}
                    className="h-[38px] rounded border border-input bg-background px-3 text-sm"
                  >
                    <option value="">— skip —</option>
                    {headers.map((h, i) => (
                      <option key={i} value={i}>{h}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => { setStep("upload"); setErrors([]); }}>Back</Button>
              <Button onClick={() => {
                const errs = validate();
                if (errs.length > 0) { setErrors(errs); return; }
                setErrors([]);
                setStep("preview");
              }}>Validate & preview</Button>
            </div>
            {errors.length > 0 ? (
              <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive max-h-40 overflow-auto">
                {errors.map((e, i) => <p key={i}>{e}</p>)}
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {step === "preview" ? (
        <Card>
          <CardHeader><CardTitle className="text-sm">Preview ({rows.length} rows)</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="overflow-auto max-h-[400px] rounded border">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-muted/95">
                  <tr>
                    {STUDENT_FIELDS.filter((f) => mapping[f.key] !== undefined).map((f) => (
                      <th key={f.key} className="px-3 py-2 text-start text-xs font-medium">{f.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {rows.slice(0, 20).map((row, i) => (
                    <tr key={i}>
                      {STUDENT_FIELDS.filter((f) => mapping[f.key] !== undefined).map((f) => (
                        <td key={f.key} className="px-3 py-2 text-xs">{row[mapping[f.key]]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {rows.length > 20 ? (
              <p className="text-xs text-muted-foreground">Showing first 20 of {rows.length} rows.</p>
            ) : null}
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep("map")}>Back</Button>
              <Button onClick={() => void doImport()}>Import {rows.length} students</Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {step === "importing" || step === "done" ? (
        <Card>
          <CardHeader><CardTitle className="text-sm">
            {step === "importing" ? "Importing…" : "Import complete"}
          </CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-4 text-sm">
              <span className="text-success font-medium">Imported: {imported}</span>
              <span className="text-destructive font-medium">Failed: {failed}</span>
              <span className="text-muted-foreground">Total: {rows.length}</span>
            </div>
            <div className="max-h-[300px] overflow-auto rounded border bg-muted/30 p-2 text-xs font-mono">
              {importLog.map((line, i) => <p key={i}>{line}</p>)}
            </div>
            {step === "done" ? (
              <div className="flex gap-2">
                <Button onClick={() => router.push("/students/all")}>Back to students</Button>
                <Button variant="outline" onClick={() => {
                  setStep("upload");
                  setRows([]);
                  setHeaders([]);
                  setMapping({});
                  setErrors([]);
                  setImported(0);
                  setFailed(0);
                  setImportLog([]);
                }}>Import another file</Button>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}