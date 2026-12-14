/** Teachly root layout. */
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Teachly",
  description: "Live lessons with vetted teachers.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
