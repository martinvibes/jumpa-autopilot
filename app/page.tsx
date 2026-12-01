import type { Metadata } from "next";
import { CtaSection } from "@/components/landing/cta-section";
import { FaqSection } from "@/components/landing/faq-section";
import { FeaturesSection } from "@/components/landing/features-section";
import { inter, jakarta } from "@/components/landing/fonts";
import { HeroSection } from "@/components/landing/hero-section";
import { HowItWorksSection } from "@/components/landing/how-it-works-section";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingNav } from "@/components/landing/landing-nav";
import { ProofSection } from "@/components/landing/proof-section";
import { RevealObserver } from "@/components/landing/reveal-observer";
import { RoadmapSection } from "@/components/landing/roadmap-section";
import { SecuritySection } from "@/components/landing/security-section";

export const metadata: Metadata = {
  title: "Jumpa Autopilot: money on autopilot, limits on chain",
  description:
    "A chat-first money agent that saves and pays for you. You sign the limits with a post-quantum key; QoreChain enforces them on every transaction.",
};

/** Public landing. Sections measure in design px of the 402 phone frame, and the 1440 frame from `md:` up. */
export default function LandingPage() {
  return (
    <main
      className={`${jakarta.variable} ${inter.variable} frame-402/550 md:frame-1440/1440 isolate overflow-clip bg-jumpa-white font-jakarta text-jumpa-ink`}
    >
      <RevealObserver />
      <LandingNav />
      <HeroSection />
      <HowItWorksSection />
      <FeaturesSection />
      <SecuritySection />
      <ProofSection />
      <RoadmapSection />
      <FaqSection />
      <CtaSection />
      <LandingFooter />
    </main>
  );
}
