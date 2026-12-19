"use client";

import * as React from "react";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  listMyNotifications,
  markAllNotificationsRead,
  type ApiNotification,
} from "@/lib/api/notifications";
import { useI18n } from "@/lib/i18n/locale-provider";
import { cn } from "@/lib/utils";

function isUnread(notification: ApiNotification) {
  return !notification.readAt && notification.status !== "READ";
}

/** Top-bar inbox: the signed-in staff member's own notifications. */
export function NotificationsMenu() {
  const { t, locale } = useI18n();
  const [open, setOpen] = React.useState(false);
  const [items, setItems] = React.useState<ApiNotification[] | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [marking, setMarking] = React.useState(false);
  const [error, setError] = React.useState("");
  const rootRef = React.useRef<HTMLDivElement>(null);

  const unread = items?.filter(isUnread).length ?? 0;

  async function load() {
    setLoading(true);
    setError("");
    try {
      setItems(await listMyNotifications());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("topbar.loadFailed"));
    } finally {
      setLoading(false);
    }
  }

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next && items === null) void load();
  }

  async function markAll() {
    setMarking(true);
    setError("");
    try {
      await markAllNotificationsRead();
      const now = new Date().toISOString();
      setItems((current) =>
        current?.map((item) => ({ ...item, status: "READ", readAt: item.readAt ?? now })) ?? current,
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("topbar.loadFailed"));
    } finally {
      setMarking(false);
    }
  }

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

  const formatter = new Intl.DateTimeFormat(locale === "ar" ? "ar" : "en", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div ref={rootRef} className="relative">
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={t("topbar.notifications")}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={toggle}
        className="relative bg-card"
      >
        <Bell size={16} aria-hidden />
        {unread > 0 ? (
          <span
            className="absolute end-2 top-2 size-2 rounded-full bg-destructive"
            aria-hidden
          />
        ) : null}
      </Button>

      {open ? (
        <div
          role="dialog"
          aria-label={t("topbar.notifications")}
          className="absolute end-0 z-30 mt-1 w-80 overflow-hidden rounded-lg border border-border bg-popover shadow-md"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
            <p className="text-sm font-semibold">{t("topbar.notifications")}</p>
            {unread > 0 ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={marking}
                onClick={() => void markAll()}
                className="h-7 px-2 text-xs"
              >
                <CheckCheck size={14} aria-hidden />
                {t("topbar.markAllRead")}
              </Button>
            ) : null}
          </div>

          {loading ? (
            <p role="status" className="px-3 py-4 text-sm text-muted-foreground">
              {t("common.loading")}
            </p>
          ) : null}
          {!loading && error ? (
            <p role="alert" className="px-3 py-4 text-sm text-destructive">
              {error}
            </p>
          ) : null}
          {!loading && !error && items && items.length === 0 ? (
            <p className="px-3 py-4 text-sm text-muted-foreground">{t("topbar.noNotifications")}</p>
          ) : null}
          {!loading && !error && items && items.length > 0 ? (
            <ul className="max-h-80 divide-y divide-border overflow-y-auto">
              {items.slice(0, 8).map((item) => (
                <li
                  key={item.id}
                  className={cn("px-3 py-2.5", isUnread(item) ? "bg-muted/50" : "")}
                >
                  <p className="text-sm font-medium">{item.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.body}</p>
                  <p className="mt-1 font-mono text-[11px] tabular-nums text-muted-foreground">
                    {formatter.format(new Date(item.createdAt))}
                  </p>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
