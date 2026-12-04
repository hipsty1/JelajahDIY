import JelajahWorkspace from "@/components/jelajah-workspace";
import SiteHeader from "@/components/site-header";

export default function Home() {
  return (
    <div className="app-shell">
      <SiteHeader />
      <JelajahWorkspace />
    </div>
  );
}
