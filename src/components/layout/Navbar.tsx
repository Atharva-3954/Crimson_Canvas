"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Heart,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { BrandMark } from "@/components/layout/BrandMark";
import { NAV_ITEMS, isRouteActive } from "@/lib/navigation";
import { MAX_SEARCH_LENGTH, buildShopUrl } from "@/lib/shop";
import {
  AUTH_SYNC_CHANNEL_NAME,
  clearStoresAndStorageOnLogout,
  fetchServerVerifiedUserId,
  syncStoresWithVerifiedUser,
} from "@/lib/store/auth-sync";
import { CART_STORAGE_KEY, useCartStore } from "@/lib/store/useCartStore";
import {
  WISHLIST_STORAGE_KEY,
  useWishlistStore,
} from "@/lib/store/useWishlistStore";
import type { AuthUserSummary } from "@/types/auth";

const ACCOUNT_MENU_KEY = "__account__";
const SESSION_CHECK_COOLDOWN_MS = 2_000;

interface NavbarProps {
  initialUser?: AuthUserSummary | null;
}

/**
 * Sticky site header with desktop dropdowns, search, cart/wishlist counts, auth menu, and mobile drawer.
 */
export function Navbar({ initialUser = null }: NavbarProps) {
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

  const [user, setUser] = useState<AuthUserSummary | null>(initialUser);
  const [prevInitialKey, setPrevInitialKey] = useState(
    initialUser ? `${initialUser.id}:${initialUser.role}` : ""
  );
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const cartItems = useCartStore((state) => state.items);
  const cartHydrated = useCartStore((state) => state.hasHydrated);
  const cartOwnerSynced = useCartStore((state) => state.ownerSynced);
  const wishlistIds = useWishlistStore((state) => state.productIds);
  const wishlistHydrated = useWishlistStore((state) => state.hasHydrated);
  const wishlistOwnerSynced = useWishlistStore((state) => state.ownerSynced);

  const cartCount =
    cartHydrated && cartOwnerSynced
      ? cartItems.reduce((sum, item) => sum + item.quantity, 0)
      : 0;
  const wishlistCount =
    wishlistHydrated && wishlistOwnerSynced ? wishlistIds.length : 0;

  const navRef = useRef<HTMLElement | null>(null);
  const mobileButtonRef = useRef<HTMLButtonElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const desktopSearchButtonRef = useRef<HTMLButtonElement | null>(null);
  const mobileSearchButtonRef = useRef<HTMLButtonElement | null>(null);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const authChannelRef = useRef<BroadcastChannel | null>(null);
  const currentUserIdRef = useRef<string | null>(initialUser?.id ?? null);
  const verifyInFlightRef = useRef<Promise<void> | null>(null);
  const lastSessionCheckRef = useRef<number>(0);

  const nextInitialKey = initialUser
    ? `${initialUser.id}:${initialUser.role}`
    : "";
  if (nextInitialKey !== prevInitialKey) {
    setPrevInitialKey(nextInitialKey);
    setUser(initialUser);
  }

  // Close open menus automatically whenever the route changes.
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
    setPinnedMenu(null);
    setHoverMenu(null);
    setSearchOpen(false);
  }

  const verifiedUserId = user?.id ?? null;

  useEffect(() => {
    currentUserIdRef.current = verifiedUserId;
    syncStoresWithVerifiedUser(verifiedUserId);
  }, [verifiedUserId]);

  useEffect(() => {
    const handleAuthChange = (event: Event) => {
      const customEvent = event as CustomEvent<AuthUserSummary | null>;
      const nextUser = customEvent.detail ?? null;
      currentUserIdRef.current = nextUser?.id ?? null;
      setUser(nextUser);
      if (nextUser) {
        channel?.postMessage({ type: "auth-changed" });
      }
    };

    const verifyAndReconcileSession = (force = false) => {
      const now = Date.now();
      if (!force && now - lastSessionCheckRef.current < SESSION_CHECK_COOLDOWN_MS) {
        return;
      }
      if (verifyInFlightRef.current) {
        return;
      }

      lastSessionCheckRef.current = now;
      const promise = (async () => {
        const serverUserId = await fetchServerVerifiedUserId();
        if (serverUserId === undefined) {
          return;
        }

        syncStoresWithVerifiedUser(serverUserId);

        if (serverUserId !== currentUserIdRef.current) {
          currentUserIdRef.current = serverUserId;
          if (serverUserId === null) {
            setUser(null);
          }
          router.refresh();
        }
      })().finally(() => {
        verifyInFlightRef.current = null;
      });

      verifyInFlightRef.current = promise;
    };

    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === null ||
        event.key === CART_STORAGE_KEY ||
        event.key === WISHLIST_STORAGE_KEY
      ) {
        verifyAndReconcileSession(true);
      }
    };

    const handleFocus = () => {
      verifyAndReconcileSession(false);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        verifyAndReconcileSession(false);
      }
    };

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(AUTH_SYNC_CHANNEL_NAME);
      authChannelRef.current = channel;
      channel.onmessage = () => {
        verifyAndReconcileSession(true);
      };
    }

    window.addEventListener("crimson-auth-changed", handleAuthChange);
    window.addEventListener("storage", handleStorage);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("crimson-auth-changed", handleAuthChange);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (channel) {
        channel.close();
      }
      authChannelRef.current = null;
    };
  }, [router]);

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

  const handleLogout = async () => {
    if (isLoggingOut) {
      return;
    }
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      currentUserIdRef.current = null;
      clearStoresAndStorageOnLogout();
      authChannelRef.current?.postMessage({ type: "auth-changed" });
      setUser(null);
      window.dispatchEvent(
        new CustomEvent("crimson-auth-changed", { detail: null })
      );
      closeAllMenus();
      if (!isRouteActive(pathname, "/checkout")) {
        router.push("/");
      }
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  };

  const toggleMobileSection = (label: string) => {
    setExpandedMobile((current) => (current === label ? null : label));
  };

  const accountDisplayName =
    user?.fullName?.split(" ")[0] ??
    user?.email.split("@")[0] ??
    "Account";
  const accountOpen =
    hoverMenu === ACCOUNT_MENU_KEY || pinnedMenu === ACCOUNT_MENU_KEY;
  const accountRouteActive =
    isRouteActive(pathname, "/account") || isRouteActive(pathname, "/admin");
  const isAdminRoute = isRouteActive(pathname, "/admin");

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
          className="hidden md:flex md:items-center md:gap-6"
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
            className={`inline-flex h-11 w-11 cursor-pointer items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              searchOpen
                ? "text-brand-on-dark"
                : "text-white/85 hover:text-brand-on-dark"
            }`}
          >
            {searchOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Search className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          {!isAdminRoute ? (
            <>
              <Link
                href="/wishlist"
                onClick={closeAllMenus}
                aria-label={`Wishlist (${wishlistCount} items)`}
                title="Wishlist"
                className={`relative inline-flex h-11 w-11 items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  isRouteActive(pathname, "/wishlist")
                    ? "text-brand-on-dark"
                    : "text-white/85 hover:text-brand-on-dark"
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
                className={`relative inline-flex h-11 w-11 items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  isRouteActive(pathname, "/cart")
                    ? "text-brand-on-dark"
                    : "text-white/85 hover:text-brand-on-dark"
                }`}
              >
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                {cartCount > 0 ? (
                  <span className="absolute -top-0.5 -right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-white">
                    {cartCount}
                  </span>
                ) : null}
              </Link>
            </>
          ) : null}

          {user ? (
            <div
              className="relative"
              onMouseEnter={() => handleDesktopEnter(ACCOUNT_MENU_KEY)}
              onMouseLeave={() => handleDesktopLeave(ACCOUNT_MENU_KEY)}
              onBlur={(event) => handleDesktopBlur(event, ACCOUNT_MENU_KEY)}
            >
              <button
                ref={(el) => {
                  triggerRefs.current[ACCOUNT_MENU_KEY] = el;
                }}
                type="button"
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                onClick={() => handleDesktopTriggerClick(ACCOUNT_MENU_KEY)}
                className={`inline-flex cursor-pointer items-center gap-1.5 px-2 py-2 font-heading text-sm font-medium uppercase tracking-wider transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  accountRouteActive || accountOpen
                    ? "text-brand"
                    : "text-white/90 hover:text-brand"
                }`}
              >
                <User className="h-4 w-4" aria-hidden="true" />
                <span className="max-w-24 truncate">{accountDisplayName}</span>
                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 transition-transform duration-150 motion-reduce:transition-none ${
                    accountOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {accountOpen ? (
                <div
                  role="menu"
                  aria-label="Account menu"
                  className="absolute right-0 top-full min-w-48 border border-white/15 bg-black py-1.5 shadow-lg"
                >
                  <Link
                    href="/account"
                    role="menuitem"
                    onClick={closeAllMenus}
                    className={`block px-4 py-2 text-sm transition-colors ${
                      pathname === "/account"
                        ? "bg-white/5 font-medium text-brand"
                        : "text-white/85 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    My Account
                  </Link>
                  <Link
                    href="/account/orders"
                    role="menuitem"
                    onClick={closeAllMenus}
                    className={`block px-4 py-2 text-sm transition-colors ${
                      isRouteActive(pathname, "/account/orders")
                        ? "bg-white/5 font-medium text-brand"
                        : "text-white/85 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    My Orders
                  </Link>
                  {user.role === "admin" ? (
                    <Link
                      href="/admin"
                      role="menuitem"
                      onClick={closeAllMenus}
                      className={`block px-4 py-2 text-sm transition-colors ${
                        isRouteActive(pathname, "/admin")
                          ? "bg-white/5 font-medium text-brand"
                          : "text-white/85 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      Admin Dashboard
                    </Link>
                  ) : null}
                  <button
                    type="button"
                    role="menuitem"
                    disabled={isLoggingOut}
                    onClick={() => void handleLogout()}
                    className="flex w-full cursor-pointer items-center gap-2 border-t border-white/10 px-4 py-2 text-left text-sm text-white/85 transition-colors hover:bg-white/10 hover:text-brand disabled:opacity-50"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>{isLoggingOut ? "Logging out..." : "Log out"}</span>
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <Link
              href="/login"
              onClick={closeAllMenus}
              className={`px-2 py-2 font-heading text-sm font-medium uppercase tracking-wider transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                isRouteActive(pathname, "/login")
                  ? "text-brand"
                  : "text-white/90 hover:text-brand"
              }`}
            >
              Log in
            </Link>
          )}

          <Link
            href="/contact"
            onClick={closeAllMenus}
            className="ml-1 inline-flex items-center justify-center border border-brand bg-brand px-4 py-2 font-heading text-sm font-medium uppercase tracking-wider text-white transition-colors hover:border-white hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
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
            className={`inline-flex h-11 w-11 cursor-pointer items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              searchOpen
                ? "text-brand-on-dark"
                : "text-white/85 hover:text-brand-on-dark"
            }`}
          >
            {searchOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Search className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          {!isAdminRoute ? (
            <>
              <Link
                href="/wishlist"
                onClick={closeAllMenus}
                aria-label={`Wishlist (${wishlistCount} items)`}
                className={`relative inline-flex h-11 w-11 items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  isRouteActive(pathname, "/wishlist")
                    ? "text-brand-on-dark"
                    : "text-white/85 hover:text-brand-on-dark"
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
                className={`relative inline-flex h-11 w-11 items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  isRouteActive(pathname, "/cart")
                    ? "text-brand-on-dark"
                    : "text-white/85 hover:text-brand-on-dark"
                }`}
              >
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                {cartCount > 0 ? (
                  <span className="absolute -top-0.5 -right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-white">
                    {cartCount}
                  </span>
                ) : null}
              </Link>
            </>
          ) : null}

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
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center text-white transition-colors hover:text-brand-on-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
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
                                className={`flex min-h-11 items-center py-2 text-sm transition-colors ${
                                  active
                                    ? "font-medium text-brand-on-dark"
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

          <div className="mt-6 space-y-3 border-t border-white/10 pt-5">
            {user ? (
              <>
                <p className="text-xs uppercase tracking-wider text-white/60">
                  Signed in as {user.email}
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    href="/account"
                    onClick={closeAllMenus}
                    className="flex items-center justify-center border border-white/25 px-4 py-2.5 font-heading text-sm font-medium uppercase tracking-wider text-white hover:border-brand hover:text-brand"
                  >
                    My Account
                  </Link>
                  <Link
                    href="/account/orders"
                    onClick={closeAllMenus}
                    className="flex items-center justify-center border border-white/25 px-4 py-2.5 font-heading text-sm font-medium uppercase tracking-wider text-white hover:border-brand hover:text-brand"
                  >
                    My Orders
                  </Link>
                </div>
                {user.role === "admin" ? (
                  <Link
                    href="/admin"
                    onClick={closeAllMenus}
                    className="flex w-full items-center justify-center border border-white/25 px-4 py-2.5 font-heading text-sm font-medium uppercase tracking-wider text-white hover:border-brand hover:text-brand"
                  >
                    Admin Dashboard
                  </Link>
                ) : null}
                <button
                  type="button"
                  disabled={isLoggingOut}
                  onClick={() => void handleLogout()}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 border border-white/25 px-4 py-2.5 font-heading text-sm font-medium uppercase tracking-wider text-white hover:border-brand hover:text-brand disabled:opacity-50"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{isLoggingOut ? "Logging out..." : "Log out"}</span>
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link
                  href="/login"
                  onClick={closeAllMenus}
                  className="flex items-center justify-center border border-white/25 px-4 py-2.5 font-heading text-sm font-medium uppercase tracking-wider text-white hover:border-brand hover:text-brand"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  onClick={closeAllMenus}
                  className="flex items-center justify-center border border-white/25 px-4 py-2.5 font-heading text-sm font-medium uppercase tracking-wider text-white hover:border-brand hover:text-brand"
                >
                  Sign up
                </Link>
              </div>
            )}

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
