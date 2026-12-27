import { starterDailyRate } from "../lib/pricing.mjs";
import { useEffect, useLayoutEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

function HomeStickyCta() {
  const location = useLocation();
  const isHomePage = location.pathname === "/";
  const [isContentCtaVisible, setIsContentCtaVisible] = useState(false);
  const [isNavigationOpen, setIsNavigationOpen] = useState(false);
  const hidden = isContentCtaVisible || isNavigationOpen;

  useLayoutEffect(() => {
    const targets = isHomePage
      ? [
          document.querySelector(".home-shell .home-dynamic-primary"),
          document.querySelector(".home-shell .simple-cta"),
          document.querySelector(".home-shell .site-footer"),
        ]
      : [
          ...document.querySelectorAll("main [class*='final-cta'], main .simple-cta, main .how-cta-section, main .pk-final-box, main .blog-newsletter"),
          document.querySelector(".site-shell:not(.home-shell) .site-footer"),
        ];
    const observedTargets = targets.filter(Boolean);
    const visibleTargets = new Set();
    let isActive = true;
    let targetSyncFrame = 0;
    if (!observedTargets.length) {
      setIsContentCtaVisible(false);
      return () => { isActive = false; };
    }

    const updateTargetVisibility = () => {
      if (!isActive) return;
      observedTargets.forEach((target) => {
        const rect = target.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) visibleTargets.add(target);
        else visibleTargets.delete(target);
      });
      setIsContentCtaVisible(visibleTargets.size > 0);
    };
    const scheduleTargetVisibilityUpdate = () => {
      if (window.requestAnimationFrame) targetSyncFrame = window.requestAnimationFrame(updateTargetVisibility);
      else updateTargetVisibility();
    };

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver((entries) => {
        if (!isActive) return;
        if (entries.length) updateTargetVisibility();
      }, { threshold: 0 });

      observedTargets.forEach((target) => observer.observe(target));
      if (isHomePage) updateTargetVisibility();
      else scheduleTargetVisibilityUpdate();
      return () => {
        isActive = false;
        if (targetSyncFrame && window.cancelAnimationFrame) window.cancelAnimationFrame(targetSyncFrame);
        observer.disconnect();
      };
    }

    window.addEventListener("scroll", updateTargetVisibility, { passive: true });
    window.addEventListener("resize", updateTargetVisibility);
    if (isHomePage) updateTargetVisibility();
    else scheduleTargetVisibilityUpdate();
    return () => {
      isActive = false;
      if (targetSyncFrame && window.cancelAnimationFrame) window.cancelAnimationFrame(targetSyncFrame);
      window.removeEventListener("scroll", updateTargetVisibility);
      window.removeEventListener("resize", updateTargetVisibility);
    };
  }, [isHomePage, location.key]);

  useEffect(() => {
    const menuToggle = document.querySelector('.site-shell .menu-toggle[aria-controls="primary-navigation"]');
    if (!menuToggle) return undefined;

    const syncNavigationState = () => {
      setIsNavigationOpen(menuToggle.getAttribute("aria-expanded") === "true");
    };
    const observer = new MutationObserver(syncNavigationState);
    observer.observe(menuToggle, { attributes: true, attributeFilter: ["aria-expanded"] });
    syncNavigationState();
    return () => observer.disconnect();
  }, [location.key]);

  return (
    <>
      {isHomePage && !hidden && <div className="home-sticky-cta-clearance" aria-hidden="true" />}
      <nav className="home-sticky-cta" aria-label="Quick contact actions" hidden={hidden}>
        <Link className="home-sticky-cta-link home-sticky-cta-contact" to="/contact">Start for ₹{starterDailyRate}/day</Link>
        <a className="home-sticky-cta-link home-sticky-cta-whatsapp" href="https://wa.me/918374441348" target="_blank" rel="noreferrer">WhatsApp Us</a>
      </nav>
    </>
  );
}

export default HomeStickyCta;
