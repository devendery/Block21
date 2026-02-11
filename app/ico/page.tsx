import type { Metadata } from "next";
import ICODashboardInteractive from "../dashboard/components/ICODashboardInteractive";

export const metadata: Metadata = {
  title: "ICO Dashboard",
  description: "ICO participation dashboard and records.",
};

export default function ICOPage() {
  return (
    <div className="min-h-screen bg-transparent">
      <main className="pt-32 pb-16 px-4">
        <div className="container mx-auto max-w-6xl">
          <ICODashboardInteractive />
        </div>
      </main>
    </div>
  );
}
