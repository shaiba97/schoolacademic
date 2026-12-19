"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, LogOut, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { StaffProfile } from "@/lib/api/profile";
import { useI18n } from "@/lib/i18n/locale-provider";

function initials(name: string) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  return letters || "A";
}

/** Top-bar account menu: profile link and sign out. */
export function UserMenu({ profile }: { profile: StaffProfile | null }) {
  const { t } = useI18n();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);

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

  async function signOut() {
    setSigningOut(true);
    try {
      await fetch("/api/session/logout", { method: "POST" });
    } catch {
      // Signing out locally is still the right outcome if the network fails.
    } finally {
      setSigningOut(false);
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label={t("topbar.accountMenu")}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="h-9.5 gap-2 bg-card px-2"
      >
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-muted font-heading text-[11px] font-semibold">
          {profile ? initials(profile.fullName) : <UserRound size={13} aria-hidden />}
        </span>
        <span className="hidden max-w-32 truncate text-sm sm:inline">
          {profile?.fullName ?? t("nav.portalTitle")}
        </span>
        <ChevronDown size={14} className="text-muted-foreground" aria-hidden />
      </Button>

      {open ? (
        <div
          role="menu"
          aria-label={t("topbar.accountMenu")}
          className="absolute end-0 z-30 mt-1 w-56 overflow-hidden rounded-lg border border-border bg-popover p-1 shadow-md"
        >
          <div className="border-b border-border px-2.5 pb-2 pt-1">
            <p className="truncate text-sm font-medium">
              {profile?.fullName ?? t("nav.portalTitle")}
            </p>
            {profile?.staffNumber ? (
              <p className="font-mono text-xs tabular-nums text-muted-foreground">
                {profile.staffNumber}
              </p>
            ) : null}
            {profile?.tenant?.name ? (
              <p className="truncate text-xs text-muted-foreground">{profile.tenant.name}</p>
            ) : null}
          </div>
          <Link
            href="/profile"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-md px-2.5 py-2 text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
          >
            <UserRound size={14} aria-hidden />
            {t("nav.profile")}
          </Link>
          <button
            type="button"
            role="menuitem"
            disabled={signingOut}
            onClick={() => void signOut()}
            className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-start text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none disabled:opacity-60"
          >
            <LogOut size={14} aria-hidden />
            {t("common.signOut")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
