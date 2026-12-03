import { Suspense } from "react";

import { ExploreClient } from "@/components/explore/explore-client";

export const metadata = {
  title: "Explore Music — Radio-Jockey",
  description: "Find your next favorite song, artist or sound.",
};

export default function ExplorePage() {
  return (
    // useSearchParams needs a Suspense boundary in the App Router.
    <Suspense fallback={<div className="min-h-screen" />}>
      <ExploreClient />
    </Suspense>
  );
}
