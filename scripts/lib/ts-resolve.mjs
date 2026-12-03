// Hook ESM : résout les imports relatifs sans extension (« ./collection ») vers « .ts ».
// Node ≥ 22.18 retire déjà les types TypeScript ; ce hook lui apprend seulement la convention d'import de src/data.
export async function resolve(specifier, context, next) {
  try {
    return await next(specifier, context);
  } catch (e) {
    if (e?.code === "ERR_MODULE_NOT_FOUND" && specifier.startsWith(".") && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      return next(`${specifier}.ts`, context);
    }
    throw e;
  }
}
