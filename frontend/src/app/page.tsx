"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Client-side redirect so the page also works as a statically exported site.
export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/admin");
  }, [router]);

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#F8F9FA]">
      <p className="text-sm text-zinc-500">
        Redirecting to the dashboard…{" "}
        <a href="/admin/" className="font-semibold text-[#064E3B] underline">
          Continue
        </a>
      </p>
    </main>
  );
}
