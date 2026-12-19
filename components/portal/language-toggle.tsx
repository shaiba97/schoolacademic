"use client";

import { Languages } from "lucide-react";
import { useI18n } from "@/lib/i18n/locale-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function LanguageToggle({ className }: { className?: string }) {
  const { locale, setLocale } = useI18n();
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-label={locale === "en" ? "Switch to Arabic" : "Switch to English"}
      onClick={() => setLocale(locale === "en" ? "ar" : "en")}
      className={cn("h-9.5 gap-1.5 bg-card px-3 text-xs font-semibold", className)}
    >
      <Languages size={14} className="shrink-0" aria-hidden />
      {locale === "en" ? "EN / AR" : "AR / EN"}
    </Button>
  );
}
