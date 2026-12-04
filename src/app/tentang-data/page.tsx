import DataInformation from "@/components/data-information";
import SiteHeader from "@/components/site-header";

export default function DataInformationPage() {
  return (
    <div className="app-shell">
      <SiteHeader activePage="data" />
      <DataInformation />
    </div>
  );
}
