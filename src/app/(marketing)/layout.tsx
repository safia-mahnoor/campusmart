import { Header, Footer } from "@/components/header";
export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Header search={false} />
      <main id="main" className="marketing-main">
        {children}
      </main>
      <Footer />
    </>
  );
}
