import Link from "next/link";

const navigation = [
  { href: "/", label: "Peta", page: "map" as const },
  { href: "/sebaran", label: "Persebaran", page: "distribution" as const },
  { href: "/tentang-data", label: "Tentang Data", page: "data" as const },
];

function NavIcon({ page }: { page: "map" | "distribution" | "data" }) {
  if (page === "map") {
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path
          d="M10 17.2s5.5-4.8 5.5-9.4a5.5 5.5 0 1 0-11 0c0 4.6 5.5 9.4 5.5 9.4Z"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <circle cx="10" cy="7.8" r="1.9" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    );
  }
  if (page === "distribution") {
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path
          d="M3.5 16.5h13M6 14V9.5M10 14V5.5M14 14v-6"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="6.8" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M10 9.2v4.3M10 6.5h.01"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function SiteHeader({
  activePage = "map",
}: {
  activePage?: "map" | "distribution" | "data";
}) {
  return (
    <header className="site-header">
      <Link className="brand" href="/" aria-label="Jelajah DIY, beranda">
        <span className="brand-mark" aria-hidden="true">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M12 21s7-6.15 7-12a7 7 0 1 0-14 0c0 5.85 7 12 7 12Z"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <circle
              cx="12"
              cy="9"
              r="2.4"
              stroke="currentColor"
              strokeWidth="1.8"
            />
          </svg>
        </span>
        <span className="brand-copy">
          <span className="brand-name">Jelajah DIY</span>
          <span className="brand-caption">Fasilitas publik di Yogyakarta</span>
        </span>
      </Link>

      <nav className="header-nav" aria-label="Navigasi utama">
        {navigation.map((item) => (
          <Link
            className={
              item.page === activePage ? "nav-link nav-link-active" : "nav-link"
            }
            href={item.href}
            key={item.href}
          >
            <span className="nav-icon" aria-hidden="true">
              <NavIcon page={item.page} />
            </span>
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>

      <span className="header-region">
        <span className="region-dot" aria-hidden="true" />
        DIY, Indonesia
      </span>
    </header>
  );
}
