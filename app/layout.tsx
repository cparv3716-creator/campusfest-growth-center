import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CampusFest Growth Center",
  description: "Festival attendance analytics, campaign execution and a growth analyst grounded in current data. RISA Growth APM assignment by Prem R.",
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
      <body className="antialiased">{children}</body>
    </html>
  );
}
