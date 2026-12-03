import { IntroSection } from "@/components/intro/IntroSection";
import { DiscoverSection } from "@/components/site/discover-section";
import { MoodSection } from "@/components/site/mood-section";
import { ExperienceSection } from "@/components/site/experience-section";

export default function HomePage() {
  return (
    <>
      <IntroSection />
      <DiscoverSection />
      <MoodSection />
      <ExperienceSection />
    </>
  );
}
