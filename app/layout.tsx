import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CPE 20 Prelim Reviewer",
  description: "An interactive 50-question reviewer for Emerging Technologies in CPE.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
