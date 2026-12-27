import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'

/** Puts the text recognition next to the app, so no other server is ever asked. */
export function ocrFiles(): Plugin {
  return {
    name: 'crash-your-math-ocr',
    config() {
      const to = join(process.cwd(), 'public/ocr')
      const core = join(process.cwd(), 'node_modules/tesseract.js-core')
      const from = [
        join(process.cwd(), 'node_modules/tesseract.js/dist/worker.min.js'),
        ...readdirSync(core).filter((f) => f.endsWith('lstm.wasm.js')).map((f) => join(core, f)),
        ...['eng', 'deu'].map((l) => join(process.cwd(), `node_modules/@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`)),
      ]
      mkdirSync(to, { recursive: true })
      for (const file of from) {
        const target = join(to, file.split(/[\\/]/).at(-1)!)
        if (!existsSync(target)) copyFileSync(file, target)
      }
    },
  }
}
