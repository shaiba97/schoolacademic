"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/locale-provider";

type LevelPalette = {
  text: string;
  bg: string;
  accent: string;
  soft: string;
};

const PALETTES: Record<string, LevelPalette> = {
  SECONDARY: { text: "#5C1A1B", bg: "#F5EFE6", accent: "#B8860B", soft: "#EFE6D8" },
  INTERMEDIATE: { text: "#1F3864", bg: "#EEF3FA", accent: "#B8860B", soft: "#E4ECF7" },
};

const TOKENS = [
  { label: "Background", value: "#F9F9F9" },
  { label: "Card", value: "#FFFFFF" },
  { label: "Primary", value: "#1B1B1B" },
  { label: "Text", value: "#1A1C1C" },
  { label: "Border", value: "#CFC4C5" },
  { label: "Success", value: "#006E2D" },
  { label: "Error", value: "#BA1A1A" },
  { label: "Warning", value: "#B45309" },
  { label: "Radius", value: "4px" },
  { label: "Controls", value: "38px" },
];

export default function SettingsPage() {
  const { t } = useI18n();
  const [selectedLevel, setSelectedLevel] = React.useState<"SECONDARY" | "INTERMEDIATE">("SECONDARY");

  const palette = PALETTES[selectedLevel];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("settings.title")}</h1>
        <p className="text-sm text-muted-foreground mt-1">{t("settings.subtitle")}</p>
      </div>

      {/* Document colour palettes */}
      <Card>
        <CardHeader>
          <CardTitle>{t("settings.documentColors")}</CardTitle>
          <CardDescription>{t("settings.documentColorsDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button
              type="button"
              variant={selectedLevel === "SECONDARY" ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedLevel("SECONDARY")}
            >
              {t("settings.secondaryLevel")}
            </Button>
            <Button
              type="button"
              variant={selectedLevel === "INTERMEDIATE" ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedLevel("INTERMEDIATE")}
            >
              {t("settings.intermediateLevel")}
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            {(["text", "bg", "accent", "soft"] as const).map((key) => (
              <div key={key} className="flex items-center gap-2">
                <span
                  className="inline-block size-6 rounded border"
                  style={{ background: palette[key], borderColor: palette.accent }}
                />
                <span className="text-muted-foreground">
                  {key === "text"
                    ? t("settings.text")
                    : key === "bg"
                      ? t("settings.background") ?? "Background"
                      : key === "accent"
                        ? t("settings.accent")
                        : t("settings.soft")}
                  : {palette[key]}
                </span>
              </div>
            ))}
          </div>

          <div
            className="mt-2 rounded-lg border p-3 text-xs"
            style={{ borderColor: palette.accent, background: palette.bg, color: palette.text }}
          >
            {selectedLevel === "SECONDARY"
              ? t("settings.secondaryPalette", {
                  text: palette.text,
                  bg: palette.bg,
                  accent: palette.accent,
                  soft: palette.soft,
                })
              : t("settings.intermediatePalette", {
                  text: palette.text,
                  bg: palette.bg,
                  accent: palette.accent,
                  soft: palette.soft,
                })}
          </div>

          <p className="text-xs text-muted-foreground">{t("settings.localStorageNote")}</p>
        </CardContent>
      </Card>

      {/* Design tokens reference */}
      <Card>
        <CardHeader>
          <CardTitle>{t("settings.designTokens")}</CardTitle>
          <CardDescription>{t("settings.designTokensDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {TOKENS.map((token) => (
              <div key={token.label} className="flex items-center gap-2">
                <span
                  className="inline-block size-4 rounded border"
                  style={{ background: token.value.startsWith("#") ? token.value : "#F3F3F3" }}
                />
                <span className="text-muted-foreground">{token.label}:</span>
                <span className="font-mono">{token.value}</span>
              </div>
            ))}
            <div className="flex items-center gap-2 col-span-2">
              <span className="text-muted-foreground">{t("settings.fonts")}:</span>
              <span className="font-mono">IBM Plex Sans, Inter, IBM Plex Sans Arabic</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}