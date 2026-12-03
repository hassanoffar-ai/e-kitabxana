"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ReaderAxtarisRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/reader/kataloq");
  }, [router]);
  return null;
}
