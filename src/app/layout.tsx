import type { Metadata } from "next";
import localFont from "next/font/local";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import "./globals.css";
const campus = localFont({
  src: "./fonts/CampusSans.woff2",
  variable: "--font-campus",
  display: "optional",
});
export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title: {
    default: "CampusMart · Good finds, closer to you",
    template: "%s | CampusMart",
  },
  description:
    "Buy, reserve and sell useful campus finds from student-run stores. Books, tech, room essentials and more.",
  openGraph: { images: ["/images/og.png"] },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={campus.variable}>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Suspense fallback={<Skeleton />}>{children}</Suspense>
      </body>
    </html>
  );
}
