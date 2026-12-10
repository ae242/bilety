"use client";
import { useEffect } from "react";

/** Animacje przy przewijaniu: [data-reveal] wjeżdża, [data-count] odlicza do liczby, nagłówek gęstnieje po przewinięciu. */
export default function Motion() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal],[data-count]"));
    const count = (el: HTMLElement) => {
      const to = Number(el.dataset.count); if (!Number.isFinite(to)) return;
      if (reduce) { el.textContent = String(to); return; }
      const t0 = performance.now(), dur = 1200;
      const step = (t: number) => { const p = Math.min(1, (t - t0) / dur); el.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        el.classList.add("in");
        if (el.dataset.count) count(el);
        io.unobserve(el);
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    els.forEach((el) => io.observe(el));
    const top = document.querySelector(".fd-top");
    const onScroll = () => top?.classList.toggle("scrolled", window.scrollY > 24);
    onScroll(); window.addEventListener("scroll", onScroll, { passive: true });
    return () => { io.disconnect(); window.removeEventListener("scroll", onScroll); };
  }, []);
  return null;
}
