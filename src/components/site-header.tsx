import Link from "next/link";

const navigation = [
  { href: "/", label: "Peta", page: "map" },
  { href: "/sebaran", label: "Persebaran", page: "distribution" },
  { href: "/tentang-data", label: "Tentang Data", page: "data" },
];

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
            <circle cx="12" cy="9" r="2.4" stroke="currentColor" strokeWidth="1.8" />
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
            className={item.page === activePage ? "nav-link nav-link-active" : "nav-link"}
            href={item.href}
            key={item.href}
          >
            {item.label}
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
