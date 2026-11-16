"use client";

import type { ReactNode } from "react";

export function PageTitle({ title, intro, action, eyebrow }: { title: string; intro?: string; action?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4 md:mb-9">
      <div>
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h1 className="text-[34px] leading-[1.08] md:text-[48px]">{title}</h1>
        {intro && <p className="mt-2.5 max-w-2xl text-[17px] leading-snug text-muted">{intro}</p>}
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
            className={`px-0.5 transition-[transform,color] duration-150 ease-[var(--ease-spring)] ${n <= value ? "text-sun" : "text-black/15"} hover:scale-110 active:scale-90`}
          >
            ★
          </button>
        ) : (
          <span key={n} className={n <= Math.round(value) ? "text-sun" : "text-black/15"}>
            ★
          </span>
        ),
      )}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-md bg-black/[0.035] px-6 py-12 text-center text-[17px] text-muted">{children}</div>;
}

export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return <p role="alert" className="my-3 rounded-sm bg-danger/[0.08] px-4 py-2.5 text-sm text-danger">{message}</p>;
}

export function kr(n: number | null | undefined): string {
  if (n == null) return "–";
  return Math.round(n).toLocaleString("nb-NO") + " kr";
}
