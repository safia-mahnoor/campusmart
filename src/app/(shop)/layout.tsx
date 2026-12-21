import { Header, Footer } from "@/components/header";
export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Header />
      <main id="main" className="container content">
        {children}
      </main>
      <Footer />
    </>
  );
}
