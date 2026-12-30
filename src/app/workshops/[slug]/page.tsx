import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WorkshopDetailClient from "@/components/workshops/WorkshopDetailClient";

export const metadata = {
  title: "Workshop Details | BoxOfficeZone",
};

export default async function WorkshopDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <WorkshopDetailClient slug={slug} />
      </main>
      <Footer />
    </>
  );
}
