import PublicNavbar from "@/components/navigation/PublicNavbar";
import Footer from "@/components/Footer";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <PublicNavbar />
      <main className="min-h-screen py-16">{children}</main>
      <Footer />
    </>
  );
}
