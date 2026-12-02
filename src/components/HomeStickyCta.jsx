import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

function HomeStickyCta() {
  const [isContentCtaVisible, setIsContentCtaVisible] = useState(false);
  const [isNavigationOpen, setIsNavigationOpen] = useState(false);
  const hidden = isContentCtaVisible || isNavigationOpen;

  useEffect(() => {
    const heroCta = document.querySelector(".home-shell .home-dynamic-primary");
    const finalCta = document.querySelector(".home-shell .simple-cta");
    const footer = document.querySelector(".home-shell .site-footer");
    const targets = [heroCta, finalCta, footer].filter(Boolean);
    if (!targets.length) return undefined;

    if ("IntersectionObserver" in window) {
      const visibleTargets = new Set();
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) visibleTargets.add(entry.target);
          else visibleTargets.delete(entry.target);
        });
        setIsContentCtaVisible(visibleTargets.size > 0);
      }, { threshold: 0 });

      targets.forEach((target) => observer.observe(target));
      return () => observer.disconnect();
    }

    const updateVisibility = () => {
      const anyVisible = targets.some((target) => {
        const rect = target.getBoundingClientRect();
        return rect.bottom > 0 && rect.top < window.innerHeight;
      });
      setIsContentCtaVisible(anyVisible);
    };
    window.addEventListener("scroll", updateVisibility, { passive: true });
    window.addEventListener("resize", updateVisibility);
    updateVisibility();
    return () => {
      window.removeEventListener("scroll", updateVisibility);
      window.removeEventListener("resize", updateVisibility);
    };
  }, []);

  useEffect(() => {
    const menuToggle = document.querySelector('.home-shell .menu-toggle[aria-controls="primary-navigation"]');
    if (!menuToggle) return undefined;

    const syncNavigationState = () => {
      setIsNavigationOpen(menuToggle.getAttribute("aria-expanded") === "true");
    };
    const observer = new MutationObserver(syncNavigationState);
    observer.observe(menuToggle, { attributes: true, attributeFilter: ["aria-expanded"] });
    syncNavigationState();
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {!hidden && <div className="home-sticky-cta-clearance" aria-hidden="true" />}
      <nav className="home-sticky-cta" aria-label="Quick contact actions" hidden={hidden}>
        <Link className="home-sticky-cta-link home-sticky-cta-contact" to="/contact">Start for ₹99/day</Link>
        <a className="home-sticky-cta-link home-sticky-cta-whatsapp" href="https://wa.me/918374622055" target="_blank" rel="noreferrer">WhatsApp Us</a>
      </nav>
    </>
  );
}

export default HomeStickyCta;
