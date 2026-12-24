import { defineConfig, type Plugin } from 'vite';

/** Inlines the bundle and styles so dist/index.html is one file that runs anywhere, even by double-click. */
function singleFile(): Plugin {
  return {
    name: 'eclipse-single-file',
    enforce: 'post',
    generateBundle(_o, bundle) {
      const html = bundle['index.html'];
      if (!html || html.type !== 'asset') return;
      let out = String(html.source);
      for (const [name, item] of Object.entries(bundle)) {
        if (item.type === 'chunk') {
          const code = item.code.replace(/<\/script/g, '<\\/script');
          out = out.replace(/<script[^>]*src="[^"]*"[^>]*><\/script>/, '');
          out = out.replace('</body>', () => `<script type="module">${code}</script></body>`);
          delete bundle[name];
        } else if (name.endsWith('.css')) {
          out = out.replace(/<link[^>]*rel="stylesheet"[^>]*>/, () => `<style>${String(item.source)}</style>`);
          delete bundle[name];
        }
      }
      html.source = out;
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [singleFile()],
  build: { target: 'es2022', assetsInlineLimit: 10_000_000, cssCodeSplit: false, chunkSizeWarningLimit: 4000, rollupOptions: { output: { inlineDynamicImports: true } } },
});
