import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic, Inter } from "next/font/google";
import { LOCALE_STORAGE_KEY, LocaleProvider } from "@/lib/i18n/locale-provider";
import "./globals.css";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { cn } from "@/lib/utils";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

// Headings, labels and numbers.
const plex = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex",
  display: "swap",
});

// Arabic body and headings.
const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-arabic",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Academic Affairs Portal",
  description:
    "Academic Affairs portal — students, academics, exams, teachers, departments and documents",
};

// Applied before first paint so Arabic sessions never flash an LTR layout.
const localeScript = `try{var d=document.documentElement,p;try{p=localStorage.getItem("${LOCALE_STORAGE_KEY}")}catch(e){}if(p!=="ar"&&p!=="en"){p=navigator.language&&navigator.language.indexOf("ar")===0?"ar":"en";}d.lang=p;d.dir=p==="ar"?"rtl":"ltr";}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      dir="ltr"
      suppressHydrationWarning
      className={cn(
        "h-full antialiased font-sans",
        inter.variable,
        plex.variable,
        plexArabic.variable,
      )}
    >
      <head>
        <template dangerouslySetInnerHTML={{ __html: localeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <LocaleProvider>{children}</LocaleProvider>
        <SpeedInsights />
      </body>
    </html>
  );
}
