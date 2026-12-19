"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { findSectionByHref } from "@/lib/nav";
import { useI18n } from "@/lib/i18n/locale-provider";

export function SecondaryNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  const section = findSectionByHref(pathname);
  if (!section || section.children.length === 0) return null;

  // Filter duplicates: Examinations has duplicate href for "Exam Subjects" — dedupe by href, keep first, but label correctly
  const seen = new Set<string>();
  const children = section.children.filter((c) => {
    if (seen.has(c.href)) return false;
    seen.add(c.href);
    return true;
  });

  // Determine active child by longest href match
  const activeHref = (() => {
    const sorted = [...children].sort((a, b) => b.href.length - a.href.length);
    return sorted.find((c) => pathname === c.href || pathname.startsWith(c.href + "/"))?.href ?? children[0]?.href;
  })();

  return (
    <div className="w-full min-w-0 overflow-hidden">
      <div
        className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-border"
        role="tablist"
        aria-label={t(section.labelKey)}
      >
        {children.map((child) => {
          const active = child.href === activeHref;
          return (
            <Link
              key={child.href}
              href={child.href}
              role="tab"
              aria-selected={active}
              className={cn(
                "whitespace-nowrap border-b-2 px-3 py-2 text-[13px] font-medium transition-colors",
                active
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {t(child.labelKey)}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
