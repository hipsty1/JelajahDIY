import DistributionDashboard from "@/components/distribution-dashboard";
import SiteHeader from "@/components/site-header";

export default function DistributionPage() {
  return (
    <div className="app-shell">
      <SiteHeader activePage="distribution" />
      <DistributionDashboard />
    </div>
  );
}
