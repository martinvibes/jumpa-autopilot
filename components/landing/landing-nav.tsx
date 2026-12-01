import Image from "next/image";
import Link from "next/link";
import { CTA, NAV_LINKS } from "@/components/landing/content";
import { LandingButton } from "@/components/landing/landing-button";
import { MobileMenu } from "@/components/landing/mobile-menu";

/** Frosted bar over the hero. Phones fold the links into `MobileMenu`. */
export function LandingNav() {
  return (
    <header className="sticky top-0 z-40 h-65 md:h-95">
      {/* Frost on its own layer: a `backdrop-filter` on the header would trap the menu's `fixed` box. */}
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-jumpa-white/4 backdrop-blur-u-20"
      />
      <div className="relative mx-auto h-full w-402 md:w-1440">
        <Link
          href="/"
          aria-label="Jumpa Autopilot home"
          className="absolute top-21.75 left-20 flex items-center gap-7 md:top-30 md:left-108.75 md:gap-10"
        >
          <Image
            src="/logo/wordmark/purple.png"
            alt=""
            width={384}
            height={80}
            priority
            className="h-auto w-65 md:w-140.25"
          />
          <span className="rounded-full bg-jumpa-alt-400 px-7 py-2 font-semibold text-jumpa-primary-600 text-u-9/13 md:px-10 md:py-3 md:text-u-14/20">
            Autopilot
          </span>
        </Link>

        <nav
          aria-label="Sections"
          className="absolute top-24 left-1/2 hidden -translate-x-1/2 items-center justify-center gap-6 rounded-u-40 bg-jumpa-white px-10 py-7 md:flex"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="tap flex h-31 shrink-0 items-center justify-center whitespace-nowrap px-17 font-medium text-jumpa-black text-u-14/17.75 -tracking-u-0.5 hover:text-jumpa-primary-600"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="absolute top-25 right-108 hidden md:block">
          <LandingButton
            href={CTA.open.href}
            className="px-20 py-11 text-u-14/21.75 -tracking-u-0.5"
          >
            {CTA.open.label}
          </LandingButton>
        </div>

        <div className="absolute top-17.5 right-24 flex items-start gap-9 md:hidden">
          <LandingButton
            href={CTA.open.href}
            className="h-30 px-12 text-u-10/15.5 -tracking-u-0.25"
          >
            {CTA.open.label}
          </LandingButton>
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
