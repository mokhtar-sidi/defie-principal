import { notFound } from "next/navigation";
import { Atelier } from "./Atelier";

/** Atelier de développement : présente un modèle du théâtre (?m=identifiant). Désactivé en production. */
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Atelier />;
}
