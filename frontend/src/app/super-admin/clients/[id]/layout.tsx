import React from "react";

// Static export: one placeholder shell is pre-rendered. The host rewrites every
// /super-admin/<section>/<id> to it (see public/.htaccess) and the record is loaded from the API in the browser.
export function generateStaticParams() {
  return [{ id: "_" }];
}

export default function RecordLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
