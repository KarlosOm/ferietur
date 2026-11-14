"use client";

import type { ReactNode } from "react";

export function PageTitle({ title, intro, action, eyebrow }: { title: string; intro?: string; action?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="text-4xl leading-none md:text-5xl">{title}</h1>
        {intro && <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">{intro}</p>}
      </div>
      {action}
    </div>
  );
}

export function Stars({
  value,
  onChange,
  size = "text-xl",
}: {
  value: number;
  onChange?: (v: number) => void;
  size?: string;
}) {
  return (
    <span className={`inline-flex ${size} leading-none`} role={onChange ? "radiogroup" : "img"} aria-label={`${value} av 5 stjerner`}>
      {[1, 2, 3, 4, 5].map((n) =>
        onChange ? (
          <button
            key={n}
            type="button"
            aria-label={`${n} stjerner`}
            onClick={() => onChange(n === value ? 0 : n)}
            className={`px-0.5 transition-transform ${n <= value ? "text-sun" : "text-line"} hover:scale-110`}
          >
            ★
          </button>
        ) : (
          <span key={n} className={n <= Math.round(value) ? "text-sun" : "text-line"}>
            ★
          </span>
        ),
      )}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-md border border-dashed border-line px-6 py-10 text-center font-serif text-xl text-muted italic">{children}</div>;
}

export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return <p className="my-3 border-l-2 border-[#9b3b2e] bg-[#9b3b2e]/[0.07] px-4 py-2.5 text-sm text-[#7d2f24]">{message}</p>;
}

export function kr(n: number | null | undefined): string {
  if (n == null) return "–";
  return Math.round(n).toLocaleString("nb-NO") + " kr";
}
