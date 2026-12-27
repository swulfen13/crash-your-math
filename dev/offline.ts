import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import type { Plugin } from 'vite'

/** Writes the service worker after the build, with the list of files that make the app work without a connection. */
export function offline(): Plugin {
  let out = 'dist'
  return {
    name: 'crash-your-math-offline',
    apply: 'build',
    configResolved(config) {
      out = config.build.outDir
    },
    closeBundle() {
      const root = join(process.cwd(), out)
      const all = readdirSync(root, { recursive: true, encoding: 'utf8' })
        .filter((f) => statSync(join(root, f)).isFile())
        .map((f) => `./${relative(root, join(root, f)).replaceAll('\\', '/')}`)
      // The files for reading photos are big. They are kept once somebody has used them.
      const files = all.filter((f) => !f.startsWith('./ocr/') && f !== './sw.js' && !/\.(ttf|woff)$/.test(f))
      const version = createHash('sha256')
      for (const f of files.sort()) version.update(f).update(readFileSync(join(root, f)))
      const source = readFileSync(join(process.cwd(), 'dev/sw.js'), 'utf8')
      writeFileSync(join(root, 'sw.js'), source.replace('__VERSION__', version.digest('hex').slice(0, 12)).replace("['__FILES__']", JSON.stringify(files.map((f) => (f === './index.html' ? './' : f)))))
    },
  }
}
