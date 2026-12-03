/**
 * Outil de développement (agent « kit ») : banc d'essai de HelpHint, OpacitySlider et de l'ambiance sonore.
 *   /dev/kit
 * Désactivé en production.
 */
import { notFound } from "next/navigation";
import KitDemo from "./KitDemo";

export const metadata = { title: "Kit : aide, transparence, ambiance (développement)" };

export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <KitDemo />;
}
