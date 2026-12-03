/**
 * Documentation Swagger (OpenAPI) de la version terminal « curl-moi ça ».
 * Les fichiers (Swagger UI hébergé, openapi.json|yaml, galerie des écrans) sont dans public/api-docs/,
 * générés par `node scripts/openapi-build.mjs` : aucune ressource réseau.
 */
export const dynamic = "force-static";

export function GET(request: Request) {
  return Response.redirect(new URL("/api-docs/index.html", request.url), 307);
}
