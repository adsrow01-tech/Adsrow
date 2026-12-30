import { useCart } from "../context/CartContext";
import { ShoppingCart } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, ArrowUpRight, CircleUserRound, ChevronDown } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import BrandWordmark from "./BrandWordmark";

function Header() {
  const {items} = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [isCompact, setIsCompact] = useState(false);
  const brandRef = useRef(null);
  const menuToggleRef = useRef(null);
  const mobileDrawerCloseRef = useRef(null);
  const partnerCtaRef = useRef(null);
  const moreWrapperRef = useRef(null);
  const moreToggleRef = useRef(null);
  const moreMenuRef = useRef(null);
  const pendingMoreFocusRef = useRef(null);
  const lastCompactRef = useRef(isCompact);
  const transitionStartRectsRef = useRef(null);
  const transitionFrameRef = useRef(0);
  const { user, signOut, signingOut } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isHomePage = pathname === "/";

  function closeNavigation(restoreFocus = false) {
    setMenuOpen(false);
    if (isHomePage && window.matchMedia("(max-width: 600px)").matches) setMoreOpen(false);
    if (restoreFocus && isHomePage && window.matchMedia("(max-width: 600px)").matches) {
      window.requestAnimationFrame(() => menuToggleRef.current?.focus());
    }
  }

  async function handleSignOut() {
    if (signingOut) return;
    try {
      await signOut();
      setMenuOpen(false);
      navigate("/", { replace: true });
    } catch {
      // Keep the current authenticated session and page when sign-out fails.
      return;
    }
  }

  function handleNavLinkClick() {
    setMenuOpen(false);
    setMoreOpen(false);
    if (isHomePage && window.matchMedia("(max-width: 600px)").matches) {
      window.requestAnimationFrame(() => menuToggleRef.current?.focus());
    }
  }

  function handleMobileDestinationClick() {
    if (isHomePage && window.matchMedia("(max-width: 600px)").matches) {
      handleNavLinkClick();
      return;
    }
    setMenuOpen(false);
  }

  const primaryLinks = [
    { name: "Home", path: "/" },
    { name: "About Us", path: "/about" },
    { name: "Our Network", path: "/network" },
    { name: "Properties", path: "/properties" },
    { name: "Blog", path: "/blog" },
  ];

  const moreLinks = [
    { name: "How It Works", path: "/how-it-works" },
    { name: "Host a Screen", path: "/host-a-screen" },
    { name: "Contact Us", path: "/contact" },
    { name: "FAQs", path: "/faqs" },
  ];

  const moreActive = moreLinks.some((link) => pathname.replace(/\/$/, "") === link.path);

  function toggleMore() {
    setMoreOpen((open) => !open);
  }

  function openMoreWithFocus(index) {
    pendingMoreFocusRef.current = index;
    setMoreOpen(true);
  }

  function handleMoreToggleKeyDown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      openMoreWithFocus(0);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      openMoreWithFocus(moreLinks.length - 1);
    } else if (event.key === "Escape" && moreOpen) {
      setMoreOpen(false);
    }
  }

  function handleMoreMenuKeyDown(event) {
    if (event.key === "Escape") {
      setMoreOpen(false);
      moreToggleRef.current?.focus();
      return;
    }
    if (event.key === "Tab") {
      // Focus is leaving the menu; close it without stealing focus.
      setMoreOpen(false);
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const items = moreMenuRef.current?.querySelectorAll("a");
    if (!items || !items.length) return;
    let index = Array.prototype.indexOf.call(items, document.activeElement);
    if (index === -1) index = event.key === "ArrowUp" ? items.length - 1 : 0;
    items[event.key === "ArrowDown" ? (index + 1) % items.length : (index - 1 + items.length) % items.length]?.focus();
  }

  function handleMobileDrawerKeyDown(event) {
    if (!isHomePage || !window.matchMedia("(max-width: 600px)").matches || event.key !== "Tab") return;
    const focusableItems = [...event.currentTarget.querySelectorAll('a[href], button:not(:disabled)')]
      .filter((element) => element.getClientRects().length > 0);
    if (!focusableItems.length) return;
    const first = focusableItems[0];
    const last = focusableItems[focusableItems.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  useEffect(() => {
    if (!menuOpen) return undefined;

    function closeOnEscape(event) {
      if (event.key === "Escape") {
        closeNavigation(isHomePage && window.matchMedia("(max-width: 600px)").matches);
      }
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen, isHomePage]);

  useEffect(() => {
    if (!isHomePage || !menuOpen) return undefined;
    const closeIfLeavingMobileRange = () => {
      if (!window.matchMedia("(max-width: 600px)").matches) closeNavigation();
    };
    window.addEventListener("resize", closeIfLeavingMobileRange);
    return () => window.removeEventListener("resize", closeIfLeavingMobileRange);
  }, [isHomePage, menuOpen]);

  useEffect(() => {
    if (!menuOpen || !isHomePage || !window.matchMedia("(max-width: 600px)").matches) return undefined;

    const scrollY = window.scrollY;
    const previousBodyStyles = {
      overflow: document.body.style.overflow,
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width,
    };
    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = "100%";
    window.requestAnimationFrame(() => mobileDrawerCloseRef.current?.focus());

    return () => {
      document.body.style.overflow = previousBodyStyles.overflow;
      document.body.style.position = previousBodyStyles.position;
      document.body.style.top = previousBodyStyles.top;
      document.body.style.width = previousBodyStyles.width;
      window.scrollTo(0, scrollY);
    };
  }, [menuOpen, isHomePage]);

  useEffect(() => {
    let frame = 0;
    const updateCompactState = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const nextCompact = window.scrollY > 28;
        if (nextCompact === lastCompactRef.current) return;
        transitionStartRectsRef.current = {
          brand: brandRef.current?.getBoundingClientRect(),
          cta: partnerCtaRef.current?.getBoundingClientRect(),
        };
        lastCompactRef.current = nextCompact;
        setIsCompact(nextCompact);
      });
    };
    window.addEventListener("scroll", updateCompactState, { passive: true });
    updateCompactState();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateCompactState);
    };
  }, []);

  useLayoutEffect(() => {
    const startRects = transitionStartRectsRef.current;
    transitionStartRectsRef.current = null;
    if (!startRects || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const elements = [
      [brandRef.current, startRects.brand],
      [partnerCtaRef.current, startRects.cta],
    ].filter(([element, start]) => element && start?.width > 0);
    const moved = [];
    const finishTransition = (event) => {
      if (event.propertyName !== "transform") return;
      event.currentTarget.removeEventListener("transitionend", finishTransition);
      event.currentTarget.style.removeProperty("transition");
      event.currentTarget.style.removeProperty("transform");
    };

    elements.forEach(([element, start]) => {
      const destination = element.getBoundingClientRect();
      if (!destination.width) return;
      const x = start.left - destination.left;
      const y = start.top - destination.top;
      if (Math.abs(x) < 1 && Math.abs(y) < 1) return;
      element.style.transition = "none";
      element.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      element.getBoundingClientRect();
      element.addEventListener("transitionend", finishTransition);
      moved.push(element);
    });

    if (!moved.length) return undefined;
    transitionFrameRef.current = requestAnimationFrame(() => {
      moved.forEach((element) => {
        element.style.transition = "transform 240ms cubic-bezier(.2,.7,.2,1)";
        element.style.transform = "translate3d(0, 0, 0)";
      });
    });

    return () => {
      cancelAnimationFrame(transitionFrameRef.current);
      moved.forEach((element) => {
        element.removeEventListener("transitionend", finishTransition);
        element.style.removeProperty("transition");
        element.style.removeProperty("transform");
      });
    };
  }, [isCompact]);

  useEffect(() => {
    if (!moreOpen || pendingMoreFocusRef.current === null) return undefined;
    const index = pendingMoreFocusRef.current;
    pendingMoreFocusRef.current = null;
    const frame = window.requestAnimationFrame(() => {
      const items = moreMenuRef.current?.querySelectorAll("a");
      items?.[index]?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [moreOpen]);

  useEffect(() => {
    if (!moreOpen) return undefined;

    function closeOnOutside(event) {
      if (moreWrapperRef.current && !moreWrapperRef.current.contains(event.target)) {
        setMoreOpen(false);
      }
    }

    document.addEventListener("mousedown", closeOnOutside);
    document.addEventListener("touchstart", closeOnOutside);
    return () => {
      document.removeEventListener("mousedown", closeOnOutside);
      document.removeEventListener("touchstart", closeOnOutside);
    };
  }, [moreOpen]);

  useEffect(() => {
    const keepHomeMobileDrawerOpen = pathname === "/" && window.matchMedia("(max-width: 600px)").matches;
    if (isCompact && menuOpen && !keepHomeMobileDrawerOpen) setMenuOpen(false);
    if (isCompact && moreOpen) setMoreOpen(false);
  }, [isCompact, menuOpen, moreOpen, pathname]);

  return (
    <header className={`site-header${isCompact ? " is-compact" : ""}`}>
      {isHomePage && menuOpen && (
        <button
          type="button"
          className="home-mobile-nav-backdrop"
          aria-label="Close navigation menu"
          tabIndex={-1}
          onClick={() => closeNavigation(true)}
        />
      )}
      <div className="container header-inner">
        {/* LEFT group: logo. The Partner CTA moved to the RIGHT group. */}
        <div className="header-left header-brand-cta">
          <Link
            to="/"
            className="brand header-brand"
            ref={brandRef}
            aria-label="Adsrow home"
            onClick={() => setMenuOpen(false)}
          >
            <BrandWordmark />
          </Link>
        </div>

        <nav
          id="primary-navigation"
          className={`header-center nav-links${isHomePage ? " home-mobile-drawer" : ""} ${menuOpen ? "is-open" : ""}`}
          aria-label={isHomePage ? "Primary navigation" : undefined}
          onKeyDown={handleMobileDrawerKeyDown}
        >
          {isHomePage && (
            <div className="home-mobile-drawer-heading">
              <span className="home-mobile-drawer-title">Menu</span>
              <button
                type="button"
                className="home-mobile-drawer-close"
                aria-label="Close navigation menu"
                ref={mobileDrawerCloseRef}
                onClick={() => closeNavigation(true)}
              >
                <X size={21} aria-hidden="true" />
              </button>
            </div>
          )}
          {primaryLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              end={link.path === "/"}
              onClick={handleNavLinkClick}
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
            >
              {link.name}
            </NavLink>
          ))}

          <div className="nav-more" ref={moreWrapperRef}>
            <button
              type="button"
              ref={moreToggleRef}
              className={`nav-more-toggle${moreActive ? " active" : ""}${moreOpen ? " is-open" : ""}`}
              onClick={toggleMore}
              onKeyDown={handleMoreToggleKeyDown}
              aria-expanded={moreOpen}
              aria-haspopup="true"
              aria-controls="nav-more-menu"
            >
              More <ChevronDown size={14} strokeWidth={2.6} aria-hidden="true" />
            </button>
            <div
              id="nav-more-menu"
              ref={moreMenuRef}
              className={`nav-more-menu${moreOpen ? " is-open" : ""}`}
              onKeyDown={handleMoreMenuKeyDown}
            >
              {moreLinks.map((link) => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  onClick={handleNavLinkClick}
                  className={({ isActive }) =>
                    isActive ? "nav-more-item active" : "nav-more-item"
                  }
                >
                  {link.name}
                </NavLink>
              ))}
            </div>
          </div>

          {moreLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              onClick={handleNavLinkClick}
              className={({ isActive }) =>
                isActive ? "nav-link nav-more-mobile-link active" : "nav-link nav-more-mobile-link"
              }
            >
              {link.name}
            </NavLink>
          ))}

          <Link
            to="/contact"
            className="button mobile-contact"
            onClick={handleMobileDestinationClick}
          >
            Talk to Expert <ArrowUpRight size={16} />
          </Link>
          {user ? <><Link to="/dashboard" className="auth-nav-link mobile-auth-link" onClick={handleMobileDestinationClick}>Dashboard</Link><button className="mobile-auth-link" type="button" onClick={handleSignOut} disabled={signingOut} aria-busy={signingOut}>Sign out</button></> : <>
            <Link to="/login" className="auth-nav-link mobile-auth-link" onClick={handleMobileDestinationClick}>Log in</Link>
            <Link to="/signup" className="button mobile-signup" onClick={handleMobileDestinationClick}>Create account</Link>
          </>}
        </nav>

        {/* RIGHT group: profile + username + Sign out (or Log in / Sign up),
            then the Partner CTA — one packed group at the right edge. */}
        <div className="header-right">
          <Link to="/cart" className="cart-link" aria-label={"Cart, "+items.length+" properties"} onClick={handleMobileDestinationClick}><ShoppingCart size={20}/>{items.length}</Link>
          {user ? <div className="header-account">
            <Link to="/dashboard" className="header-user-icon" title="Open your dashboard" aria-label={`Open dashboard for ${user.email || "your account"}`}>
              <CircleUserRound size={23} aria-hidden="true" />
            </Link>
            <Link to="/dashboard" className="header-user-name" title={user.user_metadata?.full_name || user.email}>
              <span className="header-user-label">{user.user_metadata?.full_name || user.email}</span>
            </Link>
            <button className="header-signout" type="button" onClick={handleSignOut} disabled={signingOut} aria-busy={signingOut}>Sign out</button>
          </div> : <div className="header-auth-links">
          <Link to="/login" className="header-login">Log in</Link>
          <Link to="/signup" className="button header-signup">Sign up</Link>
        </div>}
          <Link to="/contact" className="button desktop-contact" ref={partnerCtaRef}>
            Talk to Expert <ArrowUpRight size={16} />
          </Link>
        </div>
        {isHomePage && (
          <a
            className="home-mobile-whatsapp"
            href="https://wa.me/918374441348"
            target="_blank"
            rel="noreferrer"
            aria-label="Chat with Adsrow on WhatsApp"
          >
            <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" focusable="false">
              <path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.198-.347.223-.644.074-.297-.149-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.074-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479s1.065 2.875 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.262.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.002-5.45 4.438-9.884 9.89-9.884a9.83 9.83 0 0 1 7.006 2.904 9.83 9.83 0 0 1 2.898 7.007c-.003 5.45-4.438 9.885-9.91 9.885m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.334.157 11.89c0 2.096.548 4.142 1.588 5.946L0 24l6.335-1.662a11.87 11.87 0 0 0 5.709 1.455h.005c6.554 0 11.89-5.335 11.893-11.89a11.82 11.82 0 0 0-3.478-8.415z" />
            </svg>
            <span>WhatsApp</span>
          </a>
        )}
        <button
          type="button"
          className="menu-toggle"
          ref={menuToggleRef}
          onClick={() => {
            setMoreOpen(false);
            setMenuOpen(!menuOpen);
          }}
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>
    </header>
  );
}

export default Header;
