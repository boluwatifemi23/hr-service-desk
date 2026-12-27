import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/geist";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "HR Service Desk", template: "%s · HR Service Desk" },
  description: "Requests, approvals, reminders and people & culture in one place, so HR stops chasing and starts helping.",
};
export const viewport: Viewport = { themeColor: "#0b3832", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-dvh" suppressHydrationWarning>{children}</body>
    </html>
  );
}
