"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { GraduationCap, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV_SECTIONS } from "@/lib/nav";
import { useI18n } from "@/lib/i18n/locale-provider";
import { getCurrentAcademicYear, getStaffProfile, type StaffProfile } from "@/lib/api/profile";
import { LanguageToggle } from "@/components/portal/language-toggle";
import { Breadcrumb } from "./breadcrumb";
import { SecondaryNav } from "./secondary-nav";
import { GlobalSearch } from "./global-search";
import { NotificationsMenu } from "./notifications-menu";
import { UserMenu } from "./user-menu";

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [yearName, setYearName] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    getStaffProfile()
      .then((value) => {
        if (alive) setProfile(value);
      })
      .catch(() => {
        // The account menu falls back to the portal name when the profile is unavailable.
      });
    getCurrentAcademicYear()
      .then((year) => {
        if (alive) setYearName(year?.name ?? null);
      })
      .catch(() => {
        // The sidebar shows a dash until an academic year is available.
      });
    return () => {
      alive = false;
    };
  }, []);

  function navItems(onNavigate?: () => void) {
    return NAV_SECTIONS.map((section) => {
      const active = pathname === section.href || pathname.startsWith(section.href + "/");
      const Icon = section.icon;
      return (
        <Link
          key={section.href}
          href={section.href}
          onClick={onNavigate}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] transition-colors",
            active
              ? "bg-accent font-semibold text-foreground"
              : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          <Icon size={18} className="shrink-0" aria-hidden />
          {t(section.labelKey)}
        </Link>
      );
    });
  }

  const schoolName = profile?.tenant?.name ?? null;

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar — mobile only */}
      <header className="sticky top-0 z-40 border-b border-border bg-card lg:hidden print:hidden">
        <div className="flex h-14 items-center gap-3 px-4">
          <button
            aria-label={mobileOpen ? t("nav.closeNav") : t("nav.openNav")}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((value) => !value)}
            className="inline-flex size-9 items-center justify-center rounded-md border border-border hover:bg-muted"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
          <Link href="/students/all" className="truncate font-heading text-sm font-semibold">
            {t("nav.portalTitle")}
          </Link>
          <div className="ms-auto flex items-center gap-2">
            <NotificationsMenu />
            <LanguageToggle />
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Primary sidebar — desktop */}
        <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-e border-border bg-card lg:flex print:hidden">
          <Link
            href="/students/all"
            className="flex items-center gap-2.5 border-b border-border px-4 py-3"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
              <GraduationCap size={18} aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-heading text-sm font-semibold leading-5">
                {schoolName ?? t("nav.portalTitle")}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {schoolName ? t("nav.portalTitle") : ""}
              </span>
            </span>
          </Link>

          <nav
            className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-2"
            aria-label={t("nav.navLabel")}
          >
            {navItems()}
          </nav>

          <div className="border-t border-border px-4 py-3">
            <p className="text-[11px] text-muted-foreground">{t("nav.academicYear")}</p>
            <p className="mt-0.5 font-mono text-xs tabular-nums text-foreground">
              {yearName ?? "—"}
            </p>
          </div>
        </aside>

        {/* Mobile drawer */}
        {mobileOpen ? (
          <div className="fixed inset-0 z-30 lg:hidden print:hidden">
            <button
              aria-label={t("nav.closeNav")}
              className="absolute inset-0 bg-black/30"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative flex h-full w-[280px] flex-col overflow-y-auto border-e border-border bg-card shadow-xl">
              <div className="flex items-center justify-between gap-2 border-b border-border p-3">
                <Link
                  href="/students/all"
                  onClick={() => setMobileOpen(false)}
                  className="truncate font-heading text-sm font-semibold"
                >
                  {t("nav.portalTitle")}
                </Link>
                <button
                  onClick={() => setMobileOpen(false)}
                  aria-label={t("nav.closeNav")}
                  className="inline-flex size-8 items-center justify-center rounded-md border border-border"
                >
                  <X size={16} />
                </button>
              </div>
              <nav
                className="flex flex-1 flex-col gap-0.5 p-2"
                aria-label={t("nav.navLabel")}
              >
                {navItems(() => setMobileOpen(false))}
              </nav>
              <div className="border-t border-border px-4 py-3">
                <p className="text-[11px] text-muted-foreground">{t("nav.academicYear")}</p>
                <p className="mt-0.5 font-mono text-xs tabular-nums text-foreground">
                  {yearName ?? "—"}
                </p>
              </div>
            </aside>
          </div>
        ) : null}

        {/* Main column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top bar — desktop */}
          <header className="sticky top-0 z-20 hidden h-14 items-center gap-4 border-b border-border bg-card px-6 lg:flex print:hidden">
            <Breadcrumb />
            <div className="ms-auto flex items-center gap-2">
              <GlobalSearch />
              <LanguageToggle />
              <NotificationsMenu />
              <UserMenu profile={profile} />
            </div>
          </header>

          <main className="min-w-0 flex-1">
            <div className="mx-auto w-full min-w-0 max-w-[1600px] px-4 py-4 lg:px-6 lg:py-6 print:mx-0 print:max-w-none print:p-0">
              <div className="mb-3 lg:hidden print:hidden">
                <Breadcrumb />
              </div>
              <div className="mb-4 min-w-0 overflow-hidden [&:empty]:hidden print:hidden">
                <SecondaryNav />
              </div>
              <div className="min-w-0 w-full overflow-hidden">{children}</div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
