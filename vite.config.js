import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const pkg = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

function walk(dir, base = dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full, base, out);
    else out.push('/' + path.relative(base, full).split(path.sep).join('/'));
  }
  return out;
}

// Injects the list of built files into dist/sw.js so the service worker can precache everything.
function swPrecache() {
  return {
    name: 'sw-precache',
    apply: 'build',
    closeBundle() {
      const dist = path.resolve('dist');
      const swPath = path.join(dist, 'sw.js');
      if (!fs.existsSync(swPath)) return;
      const skip = new Set(['/sw.js', '/_headers', '/_redirects']);
      const files = walk(dist).filter((f) => !skip.has(f));
      files.push('/');
      let src = fs.readFileSync(swPath, 'utf8');
      src = src.replace('"__PRECACHE_LIST__"', JSON.stringify(files)).replace('__BUILD_ID__', String(Date.now()));
      fs.writeFileSync(swPath, src);
    }
  };
}

export default defineConfig({
  base: '/',
  plugins: [react(), swPrecache()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString())
  },
  build: { outDir: 'dist', sourcemap: false, chunkSizeWarningLimit: 900 }
});
