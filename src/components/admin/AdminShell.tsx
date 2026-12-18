"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ExternalLink,
  LayoutDashboard,
  Mail,
  Menu,
  Package,
  Palette,
  ShieldCheck,
  Star,
  Tag,
  X,
} from "lucide-react";

interface AdminShellProps {
  adminEmail: string;
  children: React.ReactNode;
}

const ADMIN_NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Products", icon: Palette, exact: false },
  { href: "/admin/orders", label: "Orders", icon: Package, exact: false },
  { href: "/admin/messages", label: "Messages", icon: Mail, exact: false },
  { href: "/admin/reviews", label: "Reviews", icon: Star, exact: false },
  { href: "/admin/coupons", label: "Coupons", icon: Tag, exact: false },
] as const;

function isNavItemActive(pathname: string, href: string, exact: boolean): boolean {
  if (exact) {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Responsive admin shell providing sidebar navigation on desktop and a drawer on mobile.
 */
export function AdminShell({ adminEmail, children }: AdminShellProps) {
  const pathname = usePathname();
  const [mobileOpenForPath, setMobileOpenForPath] = useState<string | null>(
    null
  );
  const mobileMenuOpen = mobileOpenForPath === pathname;

  useEffect(() => {
    if (!mobileMenuOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpenForPath(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  const renderLinks = () => (
    <nav aria-label="Admin navigation" className="space-y-1">
      {ADMIN_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isNavItemActive(pathname, item.href, item.exact);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpenForPath(null)}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 border-l-4 px-4 py-3 font-heading text-sm font-semibold uppercase tracking-wider transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              active
                ? "border-brand bg-white text-brand"
                : "border-transparent text-ink/80 hover:border-ink/20 hover:bg-white hover:text-ink"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="bg-white">
      {/* Studio sub-header */}
      <div className="border-b border-ink/10 bg-ink text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Studio Admin</span>
            </div>
            <p className="mt-0.5 truncate text-xs text-white/75">{adminEmail}</p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/shop"
              className="hidden items-center gap-1.5 border border-white/25 px-3 py-1.5 font-heading text-xs font-medium uppercase tracking-wider text-white transition-colors hover:border-brand hover:bg-brand sm:inline-flex"
            >
              <span>View Shop</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={() =>
                setMobileOpenForPath((current) =>
                  current === pathname ? null : pathname
                )
              }
              aria-expanded={mobileMenuOpen}
              aria-controls="admin-mobile-drawer"
              className="inline-flex cursor-pointer items-center gap-2 border border-white/25 px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:border-brand hover:bg-brand md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Menu</span>
            </button>
          </div>
        </div>

        {/* Mobile expandable menu */}
        {mobileMenuOpen ? (
          <div
            id="admin-mobile-drawer"
            className="border-t border-white/10 bg-paper px-4 py-3 text-ink md:hidden"
          >
            {renderLinks()}
            <div className="mt-3 border-t border-ink/10 pt-3">
              <Link
                href="/shop"
                onClick={() => setMobileOpenForPath(null)}
                className="flex items-center justify-between px-4 py-2 font-heading text-xs font-semibold uppercase tracking-wider text-ink/75 hover:text-brand"
              >
                <span>View Public Storefront</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : null}
      </div>

      {/* Main layout: Sidebar + Content */}
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-start">
          <aside
            aria-label="Studio sections"
            className="hidden w-60 shrink-0 border border-ink/10 bg-paper py-3 md:block"
          >
            {renderLinks()}
            <div className="mt-3 border-t border-ink/10 px-4 pt-3">
              <Link
                href="/shop"
                className="inline-flex items-center gap-1.5 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-ink/70 transition-colors hover:text-brand"
              >
                <span>Open Storefront</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </aside>

          <div className="min-w-0 flex-1">{children}</div>
        </div>
      </div>
    </div>
  );
}
