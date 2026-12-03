import type { ReactNode } from "react";
import { Reveal } from "./reveal";

export function PageHero({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="hero-glow pointer-events-none absolute inset-0"
      />
      <Reveal className="relative mx-auto max-w-[1200px] px-4 pt-16 pb-12 sm:px-8 md:pt-24 lg:px-12">
        <p data-reveal className="text-eyebrow">
          {eyebrow}
        </p>
        <h1 data-reveal className="text-display mt-3 max-w-3xl">
          {title}
        </h1>
        <p data-reveal className="text-muted mt-6 max-w-2xl text-lg">
          {intro}
        </p>
        {children ? (
          <div data-reveal className="mt-8">
            {children}
          </div>
        ) : null}
      </Reveal>
    </section>
  );
}
