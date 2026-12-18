import { useState, useRef, useEffect } from "react";
import "./PreprintSpotlight.css";

const CAROUSEL_SLIDES = [
  {
    id: "qbescf",
    imageSrc: "/figures/point-reyes-sound-qbe-scf-slide-1.png",
    alt: "Point Reyes Sound — QBE-SCF Quantum Boltzmann Equation Self-Consistent-Field Wigner Phase-Space Distribution (Accepted, The Journal of Chemical Physics 2026; arXiv:2608.14979)",
    label: "Slide 1: QBE-SCF (J. Chem. Phys. 2026)",
    arxivUrl: "https://arxiv.org/abs/2608.14979"
  },
  {
    id: "qbeck",
    imageSrc: "/figures/point-reyes-sound-q-beck-slide-2.png",
    alt: "Point Reyes Sound — Q-BECK Static Correlation at Scale in O(N³) Runtime and O(N²) Memory Across 36 Molecular Systems (arXiv:2611.17245)",
    label: "Slide 2: Q-BECK (arXiv:2611.17245)",
    arxivUrl: "https://arxiv.org/abs/2611.17245"
  },
  {
    id: "kqbeck",
    imageSrc: "/figures/point-reyes-sound-k-q-beck-slide-3.png",
    alt: "Point Reyes Sound — k-Q-BECK Correlated Crystalline Solids at Scale: Antiferromagnetic NiO Wigner Superexchange and Diamond Spin Defects (arXiv:2612.03652)",
    label: "Slide 3: k-Q-BECK (arXiv:2612.03652)",
    arxivUrl: "https://arxiv.org/abs/2612.03652"
  },
  {
    id: "qkeda",
    imageSrc: "/figures/point-reyes-sound-q-keda-slide-4.png",
    alt: "Point Reyes Sound Q-KEDA Quantum Kinetic Energy Decomposition Analysis of N2 Triple Bond Cleavage at R = 2.00 A in Wigner Phase Space (ChemRxiv:15013526/v1)",
    label: "Slide 4: Q-KEDA — Triple Bond Cleavage (ChemRxiv:15013526/v1)",
    arxivUrl: "https://doi.org/10.26434/chemrxiv.15013526/v1"
  },
  {
    id: "qkeda-ladder",
    imageSrc: "/figures/point-reyes-sound-q-keda-slide-5.png",
    alt: "Point Reyes Sound Q-KEDA Covalent Sharing Ladder from Polar FeO (0.29) to Purely Covalent H2 (0.81) (ChemRxiv:15013526/v1)",
    label: "Slide 5: Q-KEDA — Covalent Sharing Ladder (ChemRxiv:15013526/v1)",
    arxivUrl: "https://doi.org/10.26434/chemrxiv.15013526/v1"
  }
];

function getSlideIndexFromUrl() {
  if (typeof window === "undefined") return 0;
  try {
    const params = new URLSearchParams(window.location.search);
    const requested = (params.get("slide") || "").trim().toLowerCase();
    if (!requested) return 0;
    const foundIdx = CAROUSEL_SLIDES.findIndex((slide) => slide.id === requested);
    return foundIdx >= 0 ? foundIdx : 0;
  } catch {
    return 0;
  }
}

function syncSlideToUrl(idx) {
  if (typeof window === "undefined" || !window.history?.replaceState) return;
  try {
    const slide = CAROUSEL_SLIDES[idx];
    if (!slide) return;
    const url = new URL(window.location.href);
    url.searchParams.set("slide", slide.id);
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  } catch {
    // Ignore history API errors in restricted environments
  }
}

export default function PreprintSpotlight() {
  const [activeIdx, setActiveIdx] = useState(getSlideIndexFromUrl);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragStartXRef = useRef(null);
  const didDragRef = useRef(false);

  useEffect(() => {
    const handlePopState = () => {
      setActiveIdx(getSlideIndexFromUrl());
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    // Ensure deep links like /?slide=qkeda#research land cleanly on #research after React mounts
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const hasSlideParam = Boolean(params.get("slide"));
    if (window.location.hash === "#research" || hasSlideParam) {
      const scrollToResearch = () => {
        const target = document.getElementById("research") || document.getElementById("preprint");
        if (target) {
          target.scrollIntoView({ behavior: "instant", block: "start" });
        }
      };
      requestAnimationFrame(scrollToResearch);
      const timer = window.setTimeout(scrollToResearch, 120);
      return () => window.clearTimeout(timer);
    }
  }, []);

  const goToSlide = (nextIdx) => {
    const clamped = Math.max(0, Math.min(CAROUSEL_SLIDES.length - 1, nextIdx));
    setActiveIdx(clamped);
    syncSlideToUrl(clamped);
  };

  const handlePointerDown = (e) => {
    // Do not hijack clicks on links or buttons
    if (e.target.closest("a, button")) return;
    dragStartXRef.current = e.clientX;
    didDragRef.current = false;
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    if (!isDragging || dragStartXRef.current === null) return;
    const deltaX = e.clientX - dragStartXRef.current;
    if (Math.abs(deltaX) > 6) {
      didDragRef.current = true;
    }
    setDragOffsetPx(deltaX);
  };

  const finishDrag = () => {
    if (!isDragging) return;
    const threshold = 55;
    if (dragOffsetPx < -threshold && activeIdx < CAROUSEL_SLIDES.length - 1) {
      goToSlide(activeIdx + 1);
    } else if (dragOffsetPx > threshold && activeIdx > 0) {
      goToSlide(activeIdx - 1);
    }
    dragStartXRef.current = null;
    setIsDragging(false);
    setDragOffsetPx(0);
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowRight") {
      goToSlide(activeIdx + 1);
    } else if (e.key === "ArrowLeft") {
      goToSlide(activeIdx - 1);
    }
  };

  const currentSlide = CAROUSEL_SLIDES[activeIdx];

  return (
    <div
      className="research-carousel-stage"
      id="preprint"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Research Preprints Carousel"
    >
      <div className="research-carousel-shell">
        <button
          type="button"
          className={`research-nav-arrow prev ${activeIdx === 0 ? "is-disabled" : ""}`}
          onClick={() => goToSlide(activeIdx - 1)}
          disabled={activeIdx === 0}
          aria-label="Previous slide"
        >
          &#8249;
        </button>

        <div
          className={`research-carousel-viewport ${isDragging ? "is-dragging" : ""}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          onPointerLeave={finishDrag}
        >
          <div
            className={`research-carousel-track ${isDragging ? "no-transition" : ""}`}
            style={{
              transform: `translate3d(calc(-${activeIdx * 100}% + ${dragOffsetPx}px), 0, 0)`
            }}
          >
            {CAROUSEL_SLIDES.map((slide) => (
              <div key={slide.id} className="research-slide-item">
                <div className="research-slide-frame">
                  <img
                    src={slide.imageSrc}
                    alt={slide.alt}
                    title={slide.alt}
                    width="1280"
                    height="1600"
                    className="research-slide-img"
                    draggable={false}
                    loading="eager"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          className={`research-nav-arrow next ${
            activeIdx === CAROUSEL_SLIDES.length - 1 ? "is-disabled" : ""
          }`}
          onClick={() => goToSlide(activeIdx + 1)}
          disabled={activeIdx === CAROUSEL_SLIDES.length - 1}
          aria-label="Next slide"
        >
          &#8250;
        </button>
      </div>

      <div className="research-carousel-footer">
        <a
          href={currentSlide.arxivUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="research-read-paper-btn"
        >
          Read Paper
        </a>

        <div className="research-dots-nav" role="tablist" aria-label="Carousel Slides">
          {CAROUSEL_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={idx === activeIdx}
              aria-label={slide.label}
              className={`research-dot-btn ${idx === activeIdx ? "active" : ""}`}
              onClick={() => goToSlide(idx)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
