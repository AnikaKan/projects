import Link from "next/link";
import { ActivityIcon, ShieldIcon } from "./icons";

type Page = "checkout" | "simulator" | "dashboard";

const pages: Array<{ id: Page; href: string; label: string }> = [
  { id: "checkout", href: "/", label: "Checkout" },
  { id: "simulator", href: "/simulator", label: "Test a problem" },
  { id: "dashboard", href: "/dashboard", label: "Payment health" },
];

export function SiteNav({ active }: { active: Page }) {
  return (
    <header className="simple-header">
      <Link className="simple-brand" href="/">
        <span className="simple-brand-mark"><ActivityIcon /></span>
        <span>CheckoutIQ<small>Payment safety, made visible</small></span>
      </Link>
      <nav className="simple-nav" aria-label="Main navigation">
        {pages.map((page) => (
          <Link key={page.id} href={page.href} className={active === page.id ? "active" : ""} aria-current={active === page.id ? "page" : undefined}>
            {page.label}
          </Link>
        ))}
      </nav>
      <span className="simple-simulation"><ShieldIcon /> Simulated / no real money</span>
    </header>
  );
}
