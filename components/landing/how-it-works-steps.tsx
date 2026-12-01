"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Art } from "@/components/landing/art";
import { HOW_IT_WORKS } from "@/components/landing/content";
import { cn } from "@/lib/cn";

const STEPS = HOW_IT_WORKS.steps;
const ADVANCE_MS = 6000;

/** Desktop steps: an accordion that walks itself until the visitor picks one. */
export function HowItWorksSteps() {
  const [active, setActive] = useState(0);
  const [picked, setPicked] = useState(false);
  const [inView, setInView] = useState(false);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Keyed on `active` so a step always gets its full hold.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `active` is the trigger.
  useEffect(() => {
    if (picked || !inView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(
      () => setActive((i) => (i + 1) % STEPS.length),
      ADVANCE_MS,
    );
    return () => clearTimeout(timer);
  }, [active, picked, inView]);

  return (
    <div className="mt-70 flex items-center justify-between">
      <ol ref={list} className="flex w-592.5 flex-col gap-44">
        {STEPS.map((step, i) => {
          const open = i === active;
          return (
            <li key={step.title} className="flex flex-col gap-40">
              <div className="w-540">
                <h3>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`step-${i}`}
                    onClick={() => {
                      setActive(i);
                      setPicked(true);
                    }}
                    className={cn(
                      "flex w-full items-baseline gap-16 text-left font-bold text-u-32/34 -tracking-u-1.5 transition-colors duration-300 hover:text-jumpa-primary-600",
                      open ? "text-jumpa-black" : "text-jumpa-black/45",
                    )}
                  >
                    <span className="font-semibold text-jumpa-primary-600 text-u-16/24 tracking-normal">
                      0{i + 1}
                    </span>
                    {step.title}
                  </button>
                </h3>
                <div
                  id={`step-${i}`}
                  className={cn(
                    "grid transition-[grid-template-rows] duration-500 ease-jumpa",
                    open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                  )}
                >
                  <p
                    className={cn(
                      "overflow-hidden text-jumpa-black text-u-17/25 -tracking-u-0.25 transition-opacity duration-500",
                      open ? "opacity-100" : "opacity-0",
                    )}
                  >
                    <span className="block pt-20 pl-37">{step.body}</span>
                  </p>
                </div>
              </div>
              <Art
                src="/images/landing/step-rule.svg"
                className="h-1 w-592.5"
              />
            </li>
          );
        })}
      </ol>

      <div className="relative h-760 w-514 shrink-0 overflow-clip rounded-u-50 bg-jumpa-surface-alt">
        <span
          aria-hidden="true"
          className="absolute top-600 right-[-6.69%] left-[-3.59%] h-223 rounded-full bg-jumpa-primary-50 opacity-28 blur-u-43.25"
        />
        <div className="absolute top-1/2 left-1/2 h-676 w-312 -translate-1/2 overflow-clip rounded-u-36 border-u-7 border-jumpa-ink bg-jumpa-white shadow-landing-mock">
          {STEPS.map((step, i) => (
            <Image
              key={step.title}
              src={step.image.src}
              width={786}
              height={1704}
              sizes="(min-width: 1440px) 312px, 22vw"
              alt={i === active ? step.image.alt : ""}
              aria-hidden={i !== active}
              className={cn(
                "absolute inset-0 size-full object-cover object-top transition-opacity duration-500 ease-jumpa",
                i === active ? "opacity-100" : "opacity-0",
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
