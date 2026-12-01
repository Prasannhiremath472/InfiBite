import React, { Suspense } from "react";

// Slugs pre-rendered when building a static export. Any other venue slug is served the same
// static shell by the host's rewrite rule (see public/.htaccess); the venue itself is loaded
// from the API in the browser, so no rebuild is needed when a new venue is created.
export function generateStaticParams() {
  return [{ venueSlug: "sunanda-canteen" }, { venueSlug: "the-oak-and-ember" }];
}

export default function VenueLayout({ children }: { children: React.ReactNode }) {
  // useSearchParams (table / plaque query) needs a Suspense boundary in statically exported pages
  return <Suspense fallback={null}>{children}</Suspense>;
}
