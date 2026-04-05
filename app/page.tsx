import type { Metadata } from "next";
import { HeroSection } from "@/components/home/HeroSection";
import { FeaturesSection } from "@/components/home/FeaturesSection";
import { ChefsRecommendations } from "@/components/home/ChefsRecommendations";
import { LocationSection } from "@/components/home/LocationSection";
import { TickerStrip } from "@/components/home/TickerStrip";
import { RESTAURANT } from "@/constants/restaurant";

export const metadata: Metadata = {
  title: `${RESTAURANT.name} | Authentic Kolkata Street Food`,
  description: RESTAURANT.description,
};

export default function HomePage() {
  return (
    <div>
      <HeroSection />
      <TickerStrip />
      <FeaturesSection />
      <ChefsRecommendations />
      <LocationSection />
    </div>
  );
}
