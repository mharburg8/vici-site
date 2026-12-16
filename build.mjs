// Builds demo.min.js, the scrambled script the page loads. Both apps' screens (ba-markup.js, cr-markup.js) go in encoded,
// so they aren't readable text in the file. A speed bump for copiers and scrapers, not a lock. Run: npm run build
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';

const encodeMarkup = {
  name: 'encode-cr-markup',
  setup(b) {
    b.onLoad({ filter: /(ba|cr)-markup\.js$/ }, async args => {
      const src = await readFile(args.path, 'utf8');
      const html = src.slice(src.indexOf('`') + 1, src.lastIndexOf('`')).replace(/\n\s*/g, ' ').trim();
      const b64 = Buffer.from(html, 'utf8').toString('base64');
      return { contents: `export default new TextDecoder().decode(Uint8Array.from(atob(${JSON.stringify(b64)}), c => c.charCodeAt(0)));`, loader: 'js' };
    });
  },
};
await build({ entryPoints: ['demo.js'], bundle: true, minify: true, format: 'esm', legalComments: 'none', outfile: 'demo.min.js', plugins: [encodeMarkup], logLevel: 'info' });
