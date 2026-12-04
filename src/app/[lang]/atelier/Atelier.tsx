"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { mettreEnScene, type Ciel } from "@/components/theatre/enScene";

const Theatre = dynamic(() => import("@/components/theatre/Theatre"), { ssr: false });
const FOND: Partial<Record<Ciel, string>> = { guerre: "#1a1312", futur: "#eef5f7" };

export function Atelier() {
  const [ciel, setCiel] = useState<Ciel>("passe");
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const c = (q.get("c") as Ciel) ?? "passe";
    setCiel(c);
    mettreEnScene({ modele: q.get("m") ?? "cadran", ciel: c });
  }, []);
  return (
    <>
      <div style={{ position: "fixed", inset: 0, background: FOND[ciel] ?? "#f3ece0" }} />
      <Theatre />
    </>
  );
}
