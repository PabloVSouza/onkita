// Lets `node --test` follow the "@/..." imports (src/), as Vite does.
import { registerHooks } from "node:module";

registerHooks({
  resolve: (name, context, next) => next(name.startsWith("@/") ? new URL(`../src/${name.slice(2)}.ts`, import.meta.url).href : name, context),
});
