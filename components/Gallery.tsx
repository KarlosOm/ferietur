"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Bildegalleri for et hus: rutenett med små bilder, og stort bilde i fullskjerm ved trykk. */
export default function Gallery({ images, name }: { images: string[]; name: string }) {
  const [open, setOpen] = useState<number | null>(null);
  if (images.length === 0) return null;
  return (
    <>
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 md:grid-cols-5 md:gap-2">
        {images.map((src, i) => (
          <button
            key={src}
            type="button"
            onClick={() => setOpen(i)}
            className="pressable group relative aspect-[4/3] overflow-hidden rounded-sm bg-black/[0.04]"
            aria-label={`Vis bilde ${i + 1} av ${images.length}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
            />
          </button>
        ))}
      </div>
      {open != null && <Lightbox images={images} start={open} name={name} onClose={() => setOpen(null)} />}
    </>
  );
}

function Lightbox({ images, start, name, onClose }: { images: string[]; start: number; name: string; onClose: () => void }) {
  const [i, setI] = useState(start);
  const touchX = useRef<number | null>(null);
  const n = images.length;
  const go = useCallback((d: number) => setI((x) => (x + d + n) % n), [n]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    }
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [go, onClose]);

  // Last inn naboene på forhånd, så bla-ingen går raskt.
  useEffect(() => {
    for (const d of [1, -1]) new Image().src = images[(i + d + n) % n];
  }, [i, images, n]);

  const arrow = "absolute top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-2xl text-white backdrop-blur transition-colors hover:bg-white/30";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Bilder av ${name}`}
      className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/90"
      onClick={onClose}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={images[i]}
        alt={`${name}, bilde ${i + 1} av ${n}`}
        referrerPolicy="no-referrer"
        className="max-h-[88vh] max-w-[94vw] rounded-sm object-contain shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      />
      <p className="absolute top-4 left-1/2 -translate-x-1/2 rounded-full bg-white/15 px-3 py-1 text-sm text-white backdrop-blur">
        {i + 1} / {n}
      </p>
      <button type="button" aria-label="Lukk" className="absolute top-3 right-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-2xl text-white backdrop-blur hover:bg-white/30" onClick={onClose}>
        ×
      </button>
      {n > 1 && (
        <>
          <button type="button" aria-label="Forrige bilde" className={`${arrow} left-3`} onClick={(e) => { e.stopPropagation(); go(-1); }}>
            ‹
          </button>
          <button type="button" aria-label="Neste bilde" className={`${arrow} right-3`} onClick={(e) => { e.stopPropagation(); go(1); }}>
            ›
          </button>
        </>
      )}
    </div>
  );
}
