// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
/**
 * Vite plugin: add <link rel="preload" as="font"> for the hashed font files the first paint needs
 * (Playfair Display 400 Latin for headings, Inter variable Latin for body, Cinzel 600 Latin for the logo wordmark). Build only; dev is unchanged.
 */
const DEFAULT_PATTERNS = [
  /playfair-display-latin-400-normal-[\w-]+\.woff2$/,
  /inter-latin-wght-normal-[\w-]+\.woff2$/,
  /cinzel-latin-600-normal-[\w-]+\.woff2$/,
];

export default function preloadFonts(patterns = DEFAULT_PATTERNS) {
  let base = '/';
  return {
    name: 'ae-preload-fonts',
    apply: 'build',
    configResolved(config) { base = config.base || '/'; },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const files = Object.keys(ctx.bundle || {}).filter((file) => patterns.some((p) => p.test(file)));
        return files.map((file) => ({
          tag: 'link',
          attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `${base}${file}`, crossorigin: '' },
          injectTo: 'head-prepend',
        }));
      },
    },
  };
}
