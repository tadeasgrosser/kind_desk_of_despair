import { build } from 'vite'
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

await build({ base: './', build: { outDir: 'dist-standalone', emptyOutDir: true }, logLevel: 'warn' })

let html = readFileSync('dist-standalone/index.html', 'utf8')

html = html.replace(
  /<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/,
  (_, src) => {
    const js = readFileSync(`dist-standalone/${src.replace(/^\.\//, '')}`, 'utf8').replace(/<\/script/g, '<\\/script')
    return `<script type="module">\n${js}\n</script>`
  },
)

html = html.replace(
  /<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/,
  (_, href) => `<style>\n${readFileSync(`dist-standalone/${href.replace(/^\.\//, '')}`, 'utf8')}\n</style>`,
)

rmSync('standalone', { recursive: true, force: true })
mkdirSync('standalone', { recursive: true })
writeFileSync('standalone/index.html', html)
cpSync('public/rounds', 'standalone/rounds', { recursive: true })
rmSync('dist-standalone', { recursive: true, force: true })

console.log('standalone/index.html written')
