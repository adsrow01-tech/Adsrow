import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import "../styles/card-deck-carousel.css";

const slides = [
  { image: "/venues/residential-lobby.jpg", title: "Residential Communities", caption: "Families at home, morning and evening.", alt: "Adsrow advertising screen beside a residential lift lobby" },
  { image: "/venues/office-display.jpg", title: "Offices", caption: "Professionals in modern workplace environments.", alt: "Adsrow advertising screen in an office lobby" },
  { image: "/venues/cafe-display.jpg", title: "Cafés", caption: "Customers during their everyday breaks.", alt: "Adsrow advertising screen inside a café" },
  { image: "/venues/mall-display.jpg", title: "Shopping Malls", caption: "Shoppers during high-intent retail visits.", alt: "Adsrow advertising screen in a shopping mall" },
  { image: "/venues/supermarket-display.jpg", title: "Supermarkets", caption: "Shoppers close to their purchase decisions.", alt: "Adsrow advertising screen in a supermarket" },
  { image: "/venues/gym-display.jpg", title: "Gyms", caption: "Health-focused, high-routine audiences.", alt: "Adsrow advertising screen inside a modern gym" },
];

function wrapIndex(index) {
  return (index + slides.length) % slides.length;
}

export default function CardDeckCarousel() {
  const [active, setActive] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobileRail, setIsMobileRail] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(max-width: 600px)").matches
  );
  const pointerStart = useRef(null);
  const isTouchScrolling = useRef(false);
  const skipActiveScrollRef = useRef(false);
  const scrollFrameRef = useRef(null);
  const deckRef = useRef(null);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 600px)");
    const update = () => setIsMobileRail(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!isMobileRail) return undefined;
    if (skipActiveScrollRef.current) {
      skipActiveScrollRef.current = false;
      return undefined;
    }
    const track = deckRef.current;
    const activeCard = track?.querySelector(`[data-slide-index="${active}"]`);
    if (track && activeCard) {
      const trackRect = track.getBoundingClientRect();
      const cardRect = activeCard.getBoundingClientRect();
      const offset = cardRect.left + cardRect.width / 2 - (trackRect.left + track.clientWidth / 2);
      track.scrollTo({
        left: track.scrollLeft + offset,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    }
    return undefined;
  }, [active, isMobileRail, reducedMotion]);

  useEffect(() => () => {
    if (scrollFrameRef.current !== null) cancelAnimationFrame(scrollFrameRef.current);
  }, []);

  const move = useCallback((direction) => {
    skipActiveScrollRef.current = false;
    setActive((current) => wrapIndex(current + direction));
    setDragX(0);
  }, []);

  useEffect(() => {
    if (reducedMotion || isDragging) return undefined;
    const timer = window.setInterval(() => move(1), 4600);
    return () => window.clearInterval(timer);
  }, [isDragging, move, reducedMotion]);

  const handlePointerDown = (event) => {
    if (event.pointerType === "touch" && isMobileRail) {
      isTouchScrolling.current = true;
      setIsDragging(true);
      return;
    }
    pointerStart.current = event.clientX;
    setIsDragging(true);
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event) => {
    if (pointerStart.current === null) return;
    setDragX(event.clientX - pointerStart.current);
  };

  const finishPointer = () => {
    if (isTouchScrolling.current) {
      isTouchScrolling.current = false;
      setIsDragging(false);
      setDragX(0);
      return;
    }
    if (pointerStart.current === null) return;
    const distance = dragX;
    pointerStart.current = null;
    setIsDragging(false);
    if (Math.abs(distance) > 55) move(distance < 0 ? 1 : -1);
    else setDragX(0);
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowRight") { event.preventDefault(); move(1); }
    if (event.key === "ArrowLeft") { event.preventDefault(); move(-1); }
    if (event.key === "Home") { event.preventDefault(); skipActiveScrollRef.current = false; setActive(0); }
    if (event.key === "End") { event.preventDefault(); skipActiveScrollRef.current = false; setActive(slides.length - 1); }
  };

  const handleRailScroll = () => {
    if (!isMobileRail || scrollFrameRef.current !== null) return;
    scrollFrameRef.current = requestAnimationFrame(() => {
      scrollFrameRef.current = null;
      const track = deckRef.current;
      if (!track) return;
      const center = track.getBoundingClientRect().left + track.clientWidth / 2;
      const cards = [...track.querySelectorAll("[data-slide-index]")];
      const nearestIndex = cards.reduce((nearest, card) => {
        const rect = card.getBoundingClientRect();
        const distance = Math.abs(rect.left + rect.width / 2 - center);
        return distance < nearest.distance
          ? { index: Number(card.dataset.slideIndex), distance }
          : nearest;
      }, { index: active, distance: Number.POSITIVE_INFINITY }).index;
      if (nearestIndex !== active) {
        skipActiveScrollRef.current = true;
        setActive(nearestIndex);
      }
    });
  };

  const handlePointerLeave = (event) => {
    if (event.pointerType === "touch") return;
    if (isDragging) finishPointer();
  };

  return (
    <section className="card-deck-carousel" aria-label="Adsrow venue showcase">
      <div className="card-deck-layout">
        <div className="card-deck-visual">
          <div
            ref={deckRef}
            className={`card-deck-stage${isDragging ? " is-dragging" : ""}${isMobileRail ? " is-mobile-rail" : ""}`}
            tabIndex={0}
            onKeyDown={handleKeyDown}
            onScroll={handleRailScroll}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishPointer}
            onPointerCancel={finishPointer}
            onPointerLeave={handlePointerLeave}
          >
            {slides.map((slide, index) => {
              const offset = (index - active + slides.length) % slides.length;
              const visibleOffset = offset > 3 ? offset - slides.length : offset;
              const positionClass = visibleOffset < 0 ? `behind-${Math.abs(visibleOffset)}` : visibleOffset;
              const isActive = index === active;
              const style = isActive && dragX ? { transform: `translate3d(${dragX}px, 0, 0) rotate(${dragX / 18}deg)` } : undefined;
              return (
                <article
                  className={`card-deck-card card-deck-card-${positionClass}${isActive ? " is-active" : ""}`}
                  key={slide.title}
                  style={style}
                  aria-hidden={!isActive}
                  data-slide-index={index}
                  onClick={() => {
                    if (isMobileRail && !isActive) {
                      skipActiveScrollRef.current = false;
                      setActive(index);
                    }
                  }}
                >
                  <img src={slide.image} alt={slide.alt} draggable="false" loading={index < 2 ? "eager" : "lazy"} />
                </article>
              );
            })}
          </div>
          <div className="card-deck-controls">
            <button type="button" className="card-deck-arrow" aria-label="Previous venue" onClick={() => move(-1)}><ArrowLeft size={21} /></button>
            <div className="card-deck-count" aria-label={`Slide ${active + 1} of ${slides.length}`}><strong>{String(active + 1).padStart(2, "0")}</strong><span>/</span><span>{String(slides.length).padStart(2, "0")}</span></div>
            <button type="button" className="card-deck-arrow" aria-label="Next venue" onClick={() => move(1)}><ArrowRight size={21} /></button>
          </div>
        </div>
        <div className="card-deck-copy" aria-live="polite">
          <h3>{slides[active].title}</h3>
          <p>{slides[active].caption}</p>
        </div>
      </div>
    </section>
  );
}
