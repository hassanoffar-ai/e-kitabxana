import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import { AuthProvider } from "@/lib/auth-context";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#24123F",
};

export const metadata: Metadata = {
  title: "E-KİTABXANA",
  description:
    "E-KİTABXANA — Lənkəran Dövlət Peşə Təhsil Mərkəzinin elektron kitabxana və kitab fondu idarəetmə platforması",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="az">
      <body className="bg-[#F7F4FC] text-[#21172D] antialiased">
        <AuthProvider>
          <AppShell>{children}</AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
