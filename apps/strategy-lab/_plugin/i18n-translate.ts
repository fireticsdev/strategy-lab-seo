import type { PluginOption } from 'vite'

import { parse } from '@babel/parser'
import traverse from '@babel/traverse'
import * as t from '@babel/types'
import fs from 'fs'

import { generateKey, getComponentName, getTranslationPaths } from './utils/i18n'

export function i18nTranslate(): PluginOption {
  function isTCall(node: t.CallExpression): boolean {
    const callee = node.callee

    if (t.isIdentifier(callee) && callee.name === 't') {
      return true
    }

    if (t.isMemberExpression(callee) && t.isIdentifier(callee.property) && callee.property.name === 't') {
      if (t.isIdentifier(callee.object, { name: 'currentI18n' })) {
        return false
      }
      return true
    }

    return false
  }

  function getStaticText(node: null | t.Node | undefined): null | string {
    if (!node) {
      return null
    }

    if (t.isStringLiteral(node)) {
      return node.value
    }

    if (t.isTemplateLiteral(node) && node.expressions.length === 0) {
      return node.quasis.map((quasi) => quasi.value.cooked ?? quasi.value.raw).join('')
    }

    return null
  }

  function extractStrings(code: string, id: string): Map<string, string> {
    const ast = parse(code, {
      plugins: ['typescript'],
      sourceType: 'module',
    })

    const result = new Map<string, string>()
    const component = getComponentName(id)

    traverse(ast, {
      CallExpression(pathAst) {
        if (!isTCall(pathAst.node)) {
          return
        }

        const arg = pathAst.node.arguments[0]
        const text = getStaticText(arg)

        if (text === null) {
          return
        }

        const key = generateKey(text, component)

        result.set(key, text)
      },
    })

    return result
  }

  function removeDir(dir: string): void {
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { force: true, recursive: true })
    }
  }

  return {
    apply: 'serve',

    name: 'i18n-translate',

    transform(code, id) {
      if (id.includes('node_modules') || /[?&]vue&type=/.test(id)) {
        return
      }

      const paths = getTranslationPaths(id)

      if (!paths) {
        return
      }

      const strings = extractStrings(code, id)
      const { baseDir, samplePath } = paths

      if (strings.size === 0) {
        removeDir(baseDir)
        return
      }

      fs.mkdirSync(baseDir, { recursive: true })

      let sample: Record<string, string> = {}

      if (fs.existsSync(samplePath)) {
        try {
          sample = JSON.parse(fs.readFileSync(samplePath, 'utf-8'))
        } catch {
          sample = {}
        }
      }

      const next: Record<string, string> = {}

      for (const [key, value] of strings) {
        next[key] = value
      }

      const isSame =
        Object.keys(sample).length === Object.keys(next).length &&
        Object.keys(sample).every((k) => sample[k] === next[k])

      if (!isSame) {
        fs.writeFileSync(samplePath, JSON.stringify(next, null, 2))
      }
    },
  }
}
