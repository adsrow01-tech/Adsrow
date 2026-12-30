import { CartProvider } from "../context/CartContext";
import { useEffect, useLayoutEffect, useRef } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";
import HomeStickyCta from "./HomeStickyCta";

const mobileStickyCtaExcludedPaths = new Set([
  "/",
  "/auth/callback",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/dashboard",
]);

export default function Layout() {
  const location = useLocation();
  const { pathname } = location;
  const navigation = useNavigationType();
  const listing = useRef(null);
  const isListing = /^\/properties\/?$/.test(pathname);
  useLayoutEffect(() => {
    if (!isListing) return;
    const remember = () => {
      listing.current = { search: location.search, top: window.scrollY };
    };
    window.addEventListener("scroll", remember, { passive: true });
    return () => window.removeEventListener("scroll", remember);
  }, [isListing, location.search]);
  useEffect(() => {
    const previousScrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => {
      window.history.scrollRestoration = previousScrollRestoration;
    };
  }, []);
  useLayoutEffect(() => {
    if (location.hash) return;
    const restore =
      isListing &&
      (navigation === "POP" || location.state?.restoreListing) &&
      listing.current?.search === location.search;
    window.scrollTo({
      top: restore ? listing.current.top : 0,
      left: 0,
      behavior: "instant",
    });
  }, [pathname, location.hash]);
  return (
    <CartProvider>
      <div
        className={pathname === "/" ? "site-shell home-shell" : "site-shell"}
      >
        <Header />
        <main>
          <Outlet />
        </main>
        <Footer />
        {!/^\/(properties|cart)(\/|$)/.test(pathname) &&
          !mobileStickyCtaExcludedPaths.has(pathname) &&
          !pathname.startsWith("/admin") && <HomeStickyCta />}
      </div>
    </CartProvider>
  );
}
