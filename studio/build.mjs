// Bundles src/exhibition.ts (and the site's own 3D libraries it imports via '@/') into one ES module the film loads.
import * as esbuild from 'esbuild'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const here = path.dirname(fileURLToPath(import.meta.url))
const site = path.resolve(here, '..')
const threeDir = path.join(here, 'node_modules', 'three')
await esbuild.build({
  // EXHIBITION_ENTRY: another film's 3-D bundle (src/clients.ts for pci-clients)
  entryPoints: [path.join(here, 'src', process.env.EXHIBITION_ENTRY ?? 'exhibition.ts')],
  // EXHIBITION_OUT: build elsewhere (a test copy of the film) without touching the bundle a running render loads
  outfile: process.env.EXHIBITION_OUT ?? path.join(here, 'pci-exhibition', 'lib', 'exhibition.js'),
  bundle: true, format: 'esm', target: 'es2022', minify: false, sourcemap: false, logLevel: 'warning',
  alias: { '@': site },
  // The site's files import 'three' from the site's node_modules; resolve them all to this folder's copy.
  plugins: [{ name: 'three', setup(b) {
    b.onResolve({ filter: /^three(\/.*)?$/ }, a => {
      if (a.path === 'three') return { path: path.join(threeDir, 'build', 'three.module.js') }
      return { path: path.join(threeDir, 'examples', 'jsm', a.path.replace(/^three\/addons\//, '').replace(/^three\/examples\/jsm\//, '')) }
    })
  } }],
})
console.log('built ' + (process.env.EXHIBITION_OUT ?? 'pci-exhibition/lib/exhibition.js'))
