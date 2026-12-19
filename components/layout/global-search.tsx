"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { listStudents } from "@/lib/api/students";
import type { ApiStudent } from "@/lib/api/types";
import { currentEnrollment, studentFullName } from "@/lib/api/mappers";
import { useI18n } from "@/lib/i18n/locale-provider";

/**
 * Top-bar global search. Finds students by name or ID and jumps straight to
 * the student record; Enter opens the full Students list filtered by the query.
 */
export function GlobalSearch() {
  const router = useRouter();
  const { t } = useI18n();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<ApiStudent[]>([]);
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const rootRef = React.useRef<HTMLDivElement>(null);
  const trimmed = query.trim();

  function handleChange(value: string) {
    setQuery(value);
    if (value.trim().length < 2) {
      setResults([]);
      setLoading(false);
      setError("");
      setOpen(false);
    } else {
      setLoading(true);
      setError("");
    }
  }

  React.useEffect(() => {
    if (trimmed.length < 2) return;
    let alive = true;
    const timer = setTimeout(async () => {
      try {
        const page = await listStudents({ search: trimmed, limit: 6 });
        if (!alive) return;
        setResults(page.data);
        setOpen(true);
      } catch (cause) {
        if (!alive) return;
        setResults([]);
        setError(cause instanceof Error ? cause.message : t("topbar.loadFailed"));
        setOpen(true);
      } finally {
        if (alive) setLoading(false);
      }
    }, 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [trimmed, t]);

  React.useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function viewAll() {
    if (!trimmed) return;
    setOpen(false);
    router.push(`/students/all?search=${encodeURIComponent(trimmed)}`);
  }

  return (
    <div ref={rootRef} className="relative hidden w-72 md:block">
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          viewAll();
        }}
      >
        <Search
          size={16}
          className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          value={query}
          onChange={(event) => handleChange(event.target.value)}
          onFocus={() => {
            if (trimmed.length >= 2 && results.length > 0) setOpen(true);
          }}
          placeholder={t("topbar.searchPlaceholder")}
          aria-label={t("topbar.searchAria")}
          className="bg-background ps-9"
        />
      </form>

      {open ? (
        <div className="absolute end-0 top-full z-30 mt-1 w-full min-w-[22rem] overflow-hidden rounded-lg border border-border bg-popover shadow-md">
          {loading ? (
            <p role="status" className="px-3 py-2.5 text-sm text-muted-foreground">
              {t("topbar.searching")}
            </p>
          ) : null}
          {!loading && error ? (
            <p role="alert" className="px-3 py-2.5 text-sm text-destructive">
              {error}
            </p>
          ) : null}
          {!loading && !error && results.length === 0 ? (
            <p className="px-3 py-2.5 text-sm text-muted-foreground">{t("topbar.noResults")}</p>
          ) : null}
          {!loading && !error && results.length > 0 ? (
            <ul
              role="listbox"
              aria-label={t("topbar.searchAria")}
              className="max-h-80 overflow-y-auto py-1"
            >
              {results.map((student) => {
                const schoolClass = currentEnrollment(student)?.schoolClass;
                return (
                  <li key={student.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={false}
                      onClick={() => {
                        setOpen(false);
                        setQuery("");
                        router.push(`/students/all/${student.id}`);
                      }}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2 text-start text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{studentFullName(student)}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {schoolClass?.className ?? student.educationLevel ?? ""}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                        {student.roleNumber}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
          <button
            type="button"
            onClick={viewAll}
            className="block w-full border-t border-border px-3 py-2 text-start text-sm font-medium hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
          >
            {t("topbar.viewAllResults")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
