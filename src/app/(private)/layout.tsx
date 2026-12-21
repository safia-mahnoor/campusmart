import { Suspense } from "react";
import { Header, Footer } from "@/components/header";
import { Skeleton } from "@/components/ui";
export const metadata = { robots: { index: false, follow: false } };
export default function PrivateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Header />
      <main id="main" className="container content">
        <Suspense fallback={<Skeleton />}>{children}</Suspense>
      </main>
      <Footer />
    </>
  );
}
