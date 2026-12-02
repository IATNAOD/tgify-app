import { spawnSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const dist = new URL('dist/', new URL('../../', import.meta.url))
const require = createRequire(import.meta.url)
const tsc = require.resolve('typescript/bin/tsc')

// Rebuild from scratch so renamed modules cannot slip into the npm tarball.
rmSync(dist, { recursive: true, force: true })
for (const format of ['esm', 'cjs']) {
  const args = ['-p', 'tsconfig.json', '--outDir', `dist/${format}`]
  if (format === 'cjs') args.push('--module', 'CommonJS', '--moduleResolution', 'Node')
  const result = spawnSync(process.execPath, [tsc, ...args], { cwd: root, stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}

// Node and TypeScript both use the nested package type to interpret CommonJS files.
const cjs = new URL('cjs/', dist)
mkdirSync(cjs, { recursive: true })
writeFileSync(new URL('package.json', cjs), '{"type":"commonjs"}\n')
