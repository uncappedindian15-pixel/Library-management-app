import type { Metadata, Viewport } from "next";
import { Manrope, Sora } from "next/font/google";
import { ThemeProvider, themeInitScript } from "@/components/theme-provider";
import { ServiceWorkerRegistration } from "@/components/service-worker";
import { SkipLink } from "@/components/skip-link";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  display: "swap",
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: { default: "Library Manager — Run your study library", template: "%s · Library Manager" },
  description:
    "The premium operating system for private study libraries. Seats, students, memberships, fees and payments — beautifully simple on mobile.",
  applicationName: "Library Manager",
  appleWebApp: { capable: true, title: "Library Manager", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f3ec" },
    { media: "(prefers-color-scheme: dark)", color: "#131210" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${manrope.variable} ${sora.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full">
        <ThemeProvider>
          <SkipLink />
          {children}
          <ServiceWorkerRegistration />
        </ThemeProvider>
      </body>
    </html>
  );
}
