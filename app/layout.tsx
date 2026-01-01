import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Discomfort - Build discipline through daily action",
  description: "One uncomfortable action per day. No streaks, just proof.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
