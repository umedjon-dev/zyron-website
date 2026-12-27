import { Footer } from "@/components/footer";
import { Header } from "@/components/header";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="btn btn-ink fixed top-3 left-3 z-30 -translate-y-24 focus:translate-y-0">
        Перейти к содержанию
      </a>
      <Header />
      <main id="main" className="wrap min-h-[70vh] pt-4">
        {children}
      </main>
      <Footer />
    </>
  );
}
