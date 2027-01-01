import path from 'node:path'
import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import tseslint from 'typescript-eslint'

// The part of a path that names its boundary: the core of a service or one of its features.
const BOUNDARY = /\/[^/]+-service\/src\/(?:core|features(?:\/[^/]+)?)(?=\/|$)/

const boundaryOf = file => BOUNDARY.exec(file.split(path.sep).join('/'))?.[0]

// A local rule, because the boundary depends on where the importing file is: path patterns cannot tell
// '../../x' inside one feature from '../../x' that leaves it.
const featureBoundaries = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      featureToFeature: 'A feature must not import from another feature. Move what both need to src/core/.',
      coreToFeature: 'src/core/ must not import from a feature.',
    },
  },
  create(context) {
    const from = boundaryOf(context.filename)
    if (!from) return {}

    const check = specifier => {
      if (typeof specifier?.value !== 'string' || !specifier.value.startsWith('.')) return
      const to = boundaryOf(path.resolve(path.dirname(context.filename), specifier.value))
      if (!to?.includes('/src/features') || to === from) return
      const messageId = from.endsWith('/src/core') ? 'coreToFeature' : 'featureToFeature'
      context.report({ node: specifier, messageId })
    }

    return {
      'ImportDeclaration, ExportNamedDeclaration, ExportAllDeclaration, ImportExpression': node => check(node.source),
      TSImportType: node => check(node.source),
    }
  },
}

export default defineConfig(
  globalIgnores([
    '.claude/',
    '.tools/',
    'docs/',
    '**/*.md',
    '**/dist/',
    '**/coverage/',
    '**/.next/',
    '**/next-env.d.ts',
  ]),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    // Plain JavaScript run by Node in the workflows.
    files: ['.github/scripts/**/*.mjs'],
    languageOptions: { globals: { console: 'readonly', process: 'readonly' } },
  },
  {
    files: ['*-service/src/**/*.ts'],
    plugins: { local: { rules: { 'feature-boundaries': featureBoundaries } } },
    rules: { 'local/feature-boundaries': 'error' },
  },
)
