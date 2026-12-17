"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, Heart, Menu, Search, ShoppingBag, X } from "lucide-react";
import { BrandMark } from "@/components/layout/BrandMark";
import { NAV_ITEMS, isRouteActive } from "@/lib/navigation";
import { MAX_SEARCH_LENGTH, buildShopUrl } from "@/lib/shop";
import { useCartStore } from "@/lib/store/useCartStore";
import { useWishlistStore } from "@/lib/store/useWishlistStore";

/**
 * Sticky site header with desktop dropdowns, expandable shop search, cart/wishlist counts, and mobile drawer navigation.
 */
export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [hoverMenu, setHoverMenu] = useState<string | null>(null);
  const [pinnedMenu, setPinnedMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expandedMobile, setExpandedMobile] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [prevPathname, setPrevPathname] = useState(pathname);

  const cartItems = useCartStore((state) => state.items);
  const cartHydrated = useCartStore((state) => state.hasHydrated);
  const wishlistIds = useWishlistStore((state) => state.productIds);
  const wishlistHydrated = useWishlistStore((state) => state.hasHydrated);

  const cartCount = cartHydrated
    ? cartItems.reduce((sum, item) => sum + item.quantity, 0)
    : 0;
  const wishlistCount = wishlistHydrated ? wishlistIds.length : 0;

  const navRef = useRef<HTMLElement | null>(null);
  const mobileButtonRef = useRef<HTMLButtonElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const desktopSearchButtonRef = useRef<HTMLButtonElement | null>(null);
  const mobileSearchButtonRef = useRef<HTMLButtonElement | null>(null);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Close open menus automatically whenever the route changes.
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
    setPinnedMenu(null);
    setHoverMenu(null);
    setSearchOpen(false);
  }

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setPinnedMenu(null);
        setHoverMenu(null);
        setSearchOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") {
        return;
      }

      if (searchOpen) {
        setSearchOpen(false);
        const visibleTrigger = desktopSearchButtonRef.current?.offsetParent
          ? desktopSearchButtonRef.current
          : mobileSearchButtonRef.current;
        visibleTrigger?.focus();
        return;
      }

      if (mobileOpen) {
        setMobileOpen(false);
        mobileButtonRef.current?.focus();
        return;
      }

      const activeDropdown = pinnedMenu ?? hoverMenu;
      if (activeDropdown) {
        setPinnedMenu(null);
        setHoverMenu(null);
        triggerRefs.current[activeDropdown]?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen, pinnedMenu, hoverMenu, searchOpen]);

  useEffect(() => {
    if (!mobileOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
      }
    };
  }, []);

  const clearHoverTimer = () => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  const handleDesktopEnter = (label: string) => {
    clearHoverTimer();
    setHoverMenu(label);
  };

  const handleDesktopLeave = (label: string) => {
    clearHoverTimer();
    hoverTimerRef.current = setTimeout(() => {
      setHoverMenu((current) => (current === label ? null : current));
    }, 120);
  };

  // Pin if not yet pinned so clicking right after hover does not cancel it.
  const handleDesktopTriggerClick = (label: string) => {
    clearHoverTimer();
    if (pinnedMenu === label) {
      setPinnedMenu(null);
      setHoverMenu(null);
    } else {
      setPinnedMenu(label);
    }
  };

  const handleDesktopBlur = (
    event: React.FocusEvent<HTMLDivElement>,
    label: string
  ) => {
    const nextFocus = event.relatedTarget as Node | null;
    if (!event.currentTarget.contains(nextFocus)) {
      setPinnedMenu((current) => (current === label ? null : current));
      setHoverMenu((current) => (current === label ? null : current));
    }
  };

  const closeAllMenus = () => {
    setPinnedMenu(null);
    setHoverMenu(null);
    setMobileOpen(false);
    setSearchOpen(false);
  };

  const toggleSearch = () => {
    setMobileOpen(false);
    setPinnedMenu(null);
    setHoverMenu(null);
    setSearchOpen((open) => !open);
  };

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const targetUrl = buildShopUrl({ q: searchQuery });
    closeAllMenus();
    router.push(targetUrl);
  };

  const toggleMobileSection = (label: string) => {
    setExpandedMobile((current) => (current === label ? null : label));
  };

  return (
    <header
      ref={navRef}
      className={`sticky top-0 z-50 border-b transition-colors duration-200 motion-reduce:transition-none ${
        scrolled
          ? "border-white/15 bg-black shadow-md"
          : "border-white/10 bg-ink"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          onClick={closeAllMenus}
          className="inline-flex items-center gap-2.5 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <BrandMark className="h-6 w-6 shrink-0" />
          <span className="font-heading text-xl font-bold uppercase tracking-wider">
            Crimson Canvas
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden md:flex md:items-center md:gap-7"
        >
          {NAV_ITEMS.map((item) => {
            if (item.items && item.items.length > 0) {
              const isOpen =
                hoverMenu === item.label || pinnedMenu === item.label;
              const isChildActive = item.items.some((sub) =>
                isRouteActive(pathname, sub.href)
              );

              return (
                <div
                  key={item.label}
                  className="relative"
                  onMouseEnter={() => handleDesktopEnter(item.label)}
                  onMouseLeave={() => handleDesktopLeave(item.label)}
                  onBlur={(event) => handleDesktopBlur(event, item.label)}
                >
                  <button
                    ref={(el) => {
                      triggerRefs.current[item.label] = el;
                    }}
                    type="button"
                    aria-expanded={isOpen}
                    aria-haspopup="menu"
                    onClick={() => handleDesktopTriggerClick(item.label)}
                    className={`inline-flex cursor-pointer items-center gap-1 py-2 font-heading text-sm font-medium uppercase tracking-wider transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                      isChildActive || isOpen
                        ? "text-brand"
                        : "text-white/90 hover:text-brand"
                    }`}
                  >
                    <span>{item.label}</span>
                    <ChevronDown
                      aria-hidden="true"
                      className={`h-4 w-4 transition-transform duration-150 motion-reduce:transition-none ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isOpen ? (
                    <div
                      role="menu"
                      aria-label={`${item.label} submenu`}
                      className="absolute left-0 top-full min-w-44 border border-white/15 bg-black py-1.5 shadow-lg"
                    >
                      {item.items.map((subItem) => {
                        const active = isRouteActive(pathname, subItem.href);
                        return (
                          <Link
                            key={subItem.href}
                            href={subItem.href}
                            role="menuitem"
                            aria-current={active ? "page" : undefined}
                            onClick={closeAllMenus}
                            className={`block px-4 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-brand ${
                              active
                                ? "bg-white/5 font-medium text-brand"
                                : "text-white/85 hover:bg-white/10 hover:text-white"
                            }`}
                          >
                            {subItem.label}
                          </Link>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            }

            if (!item.href) {
              return null;
            }

            const active = isRouteActive(pathname, item.href);

            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={closeAllMenus}
                className={`py-2 font-heading text-sm font-medium uppercase tracking-wider transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  active ? "text-brand" : "text-white/90 hover:text-brand"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop actions */}
        <div className="hidden md:flex md:items-center md:gap-2.5">
          <button
            ref={desktopSearchButtonRef}
            type="button"
            onClick={toggleSearch}
            aria-expanded={searchOpen}
            aria-controls="navbar-search-bar"
            aria-label={searchOpen ? "Close search" : "Search paintings"}
            title={searchOpen ? "Close search" : "Search paintings"}
            className={`cursor-pointer p-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              searchOpen ? "text-brand" : "text-white/85 hover:text-brand"
            }`}
          >
            {searchOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Search className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <Link
            href="/wishlist"
            onClick={closeAllMenus}
            aria-label={`Wishlist (${wishlistCount} items)`}
            title="Wishlist"
            className={`relative p-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              isRouteActive(pathname, "/wishlist")
                ? "text-brand"
                : "text-white/85 hover:text-brand"
            }`}
          >
            <Heart className="h-5 w-5" aria-hidden="true" />
            {wishlistCount > 0 ? (
              <span className="absolute -top-0.5 -right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-white">
                {wishlistCount}
              </span>
            ) : null}
          </Link>

          <Link
            href="/cart"
            onClick={closeAllMenus}
            aria-label={`Cart (${cartCount} items)`}
            title="Cart"
            className={`relative mr-1.5 p-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              isRouteActive(pathname, "/cart")
                ? "text-brand"
                : "text-white/85 hover:text-brand"
            }`}
          >
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            {cartCount > 0 ? (
              <span className="absolute -top-0.5 -right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-white">
                {cartCount}
              </span>
            ) : null}
          </Link>

          <Link
            href="/contact"
            onClick={closeAllMenus}
            className="inline-flex items-center justify-center border border-brand bg-brand px-5 py-2 font-heading text-sm font-medium uppercase tracking-wider text-white transition-colors hover:border-white hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Let&apos;s Talk
          </Link>
        </div>

        {/* Mobile controls */}
        <div className="flex items-center gap-1 md:hidden">
          <button
            ref={mobileSearchButtonRef}
            type="button"
            onClick={toggleSearch}
            aria-expanded={searchOpen}
            aria-controls="navbar-search-bar"
            aria-label={searchOpen ? "Close search" : "Search paintings"}
            title={searchOpen ? "Close search" : "Search paintings"}
            className={`cursor-pointer p-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              searchOpen ? "text-brand" : "text-white/85 hover:text-brand"
            }`}
          >
            {searchOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Search className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <Link
            href="/wishlist"
            onClick={closeAllMenus}
            aria-label={`Wishlist (${wishlistCount} items)`}
            className={`relative p-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              isRouteActive(pathname, "/wishlist")
                ? "text-brand"
                : "text-white/85 hover:text-brand"
            }`}
          >
            <Heart className="h-5 w-5" aria-hidden="true" />
            {wishlistCount > 0 ? (
              <span className="absolute -top-0.5 -right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-white">
                {wishlistCount}
              </span>
            ) : null}
          </Link>

          <Link
            href="/cart"
            onClick={closeAllMenus}
            aria-label={`Cart (${cartCount} items)`}
            className={`relative p-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              isRouteActive(pathname, "/cart")
                ? "text-brand"
                : "text-white/85 hover:text-brand"
            }`}
          >
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            {cartCount > 0 ? (
              <span className="absolute -top-0.5 -right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-white">
                {cartCount}
              </span>
            ) : null}
          </Link>

          <button
            ref={mobileButtonRef}
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            onClick={() => {
              setSearchOpen(false);
              setMobileOpen((open) => !open);
            }}
            className="cursor-pointer p-2 text-white transition-colors hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {mobileOpen ? (
              <X className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Menu className="h-6 w-6" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable shop search bar */}
      {searchOpen ? (
        <div
          id="navbar-search-bar"
          className="border-t border-white/10 bg-black/95 px-4 py-3 sm:px-6"
        >
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            aria-label="Search shop paintings"
            className="mx-auto flex max-w-6xl items-center gap-2"
          >
            <label htmlFor="navbar-search-input" className="sr-only">
              Search paintings by title
            </label>
            <input
              ref={searchInputRef}
              id="navbar-search-input"
              type="search"
              maxLength={MAX_SEARCH_LENGTH}
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search paintings by title..."
              className="min-w-0 flex-1 border border-white/20 bg-ink px-3.5 py-2 text-sm text-white placeholder:text-white/50 focus:border-brand focus:outline-none"
            />
            <button
              type="submit"
              className="cursor-pointer border border-brand bg-brand px-4 py-2 font-heading text-xs font-medium uppercase tracking-wider text-white transition-colors hover:border-white hover:bg-white hover:text-ink"
            >
              Search
            </button>
          </form>
        </div>
      ) : null}

      {/* Mobile drawer */}
      {mobileOpen ? (
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto border-t border-white/10 bg-ink px-4 py-6 md:hidden"
        >
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              if (item.items && item.items.length > 0) {
                const isExpanded = expandedMobile === item.label;
                const isChildActive = item.items.some((sub) =>
                  isRouteActive(pathname, sub.href)
                );

                return (
                  <li key={item.label} className="border-b border-white/10 pb-1">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleMobileSection(item.label)}
                      className={`flex w-full cursor-pointer items-center justify-between py-3 font-heading text-base font-medium uppercase tracking-wider transition-colors ${
                        isChildActive ? "text-brand" : "text-white"
                      }`}
                    >
                      <span>{item.label}</span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-4 w-4 transition-transform duration-150 motion-reduce:transition-none ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isExpanded ? (
                      <ul className="space-y-1 pb-2 pl-4">
                        {item.items.map((subItem) => {
                          const active = isRouteActive(pathname, subItem.href);
                          return (
                            <li key={subItem.href}>
                              <Link
                                href={subItem.href}
                                aria-current={active ? "page" : undefined}
                                onClick={closeAllMenus}
                                className={`block py-2 text-sm transition-colors ${
                                  active
                                    ? "font-medium text-brand"
                                    : "text-white/80 hover:text-white"
                                }`}
                              >
                                {subItem.label}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    ) : null}
                  </li>
                );
              }

              if (!item.href) {
                return null;
              }

              const active = isRouteActive(pathname, item.href);

              return (
                <li key={item.label} className="border-b border-white/10">
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={closeAllMenus}
                    className={`block py-3 font-heading text-base font-medium uppercase tracking-wider transition-colors ${
                      active ? "text-brand" : "text-white hover:text-brand"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-6">
            <Link
              href="/contact"
              onClick={closeAllMenus}
              className="flex w-full items-center justify-center border border-brand bg-brand px-6 py-3 font-heading text-base font-medium uppercase tracking-wider text-white transition-colors hover:bg-white hover:text-ink"
            >
              Let&apos;s Talk
            </Link>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
