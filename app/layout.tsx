import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CPE 20 Interactive Study Reviewer",
  description: "A topic-based study reviewer with answer reveals, explanations, mastery tracking, and a searchable question bank.",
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
