import type { PluginOption } from 'vite'

import generate from '@babel/generator'
import { parse } from '@babel/parser'
import traverse from '@babel/traverse'
import * as t from '@babel/types'

import { generateKey, getComponentName } from './utils/i18n'

export function i18nKey(): PluginOption {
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

  function transformJS(code: string, id: string): string {
    const componentName = getComponentName(id)

    const ast = parse(code, {
      plugins: ['typescript'],
      sourceType: 'module',
    })

    function unwrapCallee(callee: t.CallExpression['callee']): t.Expression {
      if (t.isImport(callee) || t.isSuper(callee) || t.isV8IntrinsicIdentifier(callee)) {
        return t.identifier('__invalid__')
      }

      if (t.isImport(callee) || t.isSuper(callee)) {
        return t.identifier('__invalid__')
      }

      // 🔥 ВАЖНО: обработка _unref(t)
      if (
        t.isCallExpression(callee) &&
        t.isIdentifier(callee.callee, { name: '_unref' }) &&
        callee.arguments.length === 1 &&
        t.isIdentifier(callee.arguments[0])
      ) {
        return callee.arguments[0] // 👉 возвращаем t
      }

      if (t.isCallExpression(callee)) {
        return unwrapCallee(callee.callee)
      }

      if (t.isMemberExpression(callee)) {
        if (t.isIdentifier(callee.property)) {
          return callee.property
        }

        if (t.isExpression(callee.object)) {
          return callee.object
        }

        return t.identifier('__invalid__')
      }

      return callee
    }
    function isTCall(node: t.CallExpression): boolean {
      const rawCallee = node.callee

      // ❗ игнорируем currentI18n.t(...)
      if (
        t.isMemberExpression(rawCallee) &&
        t.isIdentifier(rawCallee.object, { name: 'currentI18n' }) &&
        t.isIdentifier(rawCallee.property, { name: 't' })
      ) {
        return false
      }

      const callee = unwrapCallee(rawCallee)

      return t.isIdentifier(callee, { name: 't' })
    }

    // if (/AccountSubscriptions/.test(id)) {
    //   console.log('LOG_KEY', id, code)
    // }
    traverse(ast, {
      CallExpression(path) {
        if (!isTCall(path.node)) {
          return
        }
        const args = path.node.arguments

        // ❌ если нет аргументов
        if (args.length === 0) {
          throw new Error(`[i18n] t() must have a string literal. File: ${id}`)
        }

        const firstArg = args[0]
        const original = getStaticText(firstArg)

        // ❌ если НЕ статическая строка → падаем
        if (original === null) {
          throw new Error(
            `[i18n] Dynamic value in t() is forbidden.\n File: ${id}\n Code: ${generate(path.node).code}`,
          )
        }

        // ✅ нормальный кейс
        const key = generateKey(original, componentName)

        path.node.arguments[0] = t.stringLiteral(key)
      },
    })

    return generate(ast).code
  }

  return {
    enforce: 'post', // 🔥 ключевой момент
    name: 'i18n-transform',

    transform(code: string, id: string) {
      if (id.includes('node_modules')) {
        return
      }

      const isVueScript = id.includes('.vue') && !id.endsWith('.css')
      const isJS = id.includes('.js') || id.includes('.ts')

      if (!isVueScript && !isJS) {
        return
      }

      const nextCode = transformJS(code, id)

      return {
        code: nextCode,
        map: null,
      }
    },
  }
}
