"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** The shell scrolls an inner element, so start each new page at the top ourselves. */
export default function ScrollReset() {
  const path = usePathname();
  useEffect(() => { document.getElementById("scroller")?.scrollTo(0, 0); }, [path]);
  return null;
}
