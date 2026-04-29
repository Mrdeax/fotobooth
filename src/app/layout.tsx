import type { Metadata } from "next";
import "./globals.css";
import AuthProvider from "@/components/providers/AuthProvider";

export const metadata: Metadata = {
  title: "Fotobooth ✨ — Purikura Web Studio",
  description: "Free interactive photo booth with cute frames, AR filters, stickers, and doodle tools. Take stunning purikura-style photos right from your browser!",
  keywords: "photobooth, purikura, photo booth, selfie, photo frames, stickers, filters, AR filters, K-Pop, coquette",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
