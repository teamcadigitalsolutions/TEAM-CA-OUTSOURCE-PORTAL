import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export const metadata: Metadata = {
  title: "TeamCA Client Portal — TeamCA Digital Solutions",
  description:
    "Multi-tenant B2B client portal for projects, tasks, documents, and team collaboration.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <ClerkProvider>{children}</ClerkProvider>
      </body>
    </html>
  );
}
