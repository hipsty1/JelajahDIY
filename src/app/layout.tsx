import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Jelajah DIY | Fasilitas Publik",
  description:
    "Jelajahi persebaran fasilitas publik di Daerah Istimewa Yogyakarta.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
