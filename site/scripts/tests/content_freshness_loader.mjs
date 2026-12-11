import { pathToFileURL } from "node:url";

const sourceUrl = pathToFileURL(process.env.CONTENT_FRESHNESS_TEST_SOURCE).href;

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "../data/content-lastmod.json" && context.parentURL) {
    const parentUrl = new URL(context.parentURL);
    parentUrl.search = "";
    parentUrl.hash = "";

    if (parentUrl.href === sourceUrl) {
      const uniqueModule = `data:text/javascript,export%20default%20globalThis.__contentLastmodManifest%3B#${encodeURIComponent(context.parentURL)}`;
      return { url: uniqueModule, shortCircuit: true };
    }
  }

  return nextResolve(specifier, context);
}
