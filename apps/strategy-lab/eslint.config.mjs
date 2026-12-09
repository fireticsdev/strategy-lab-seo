import { createLintConfig } from '@brickflow/lint'

const iconNameRestriction = {
  message: "Do not use 'as IconName'.",
  selector: "TSAsExpression > TSTypeReference[typeName.name='IconName']",
}

const eslintConfig = createLintConfig({
  includeVue: true,
  tailwindcssConfigPath: new URL('./ui.css', import.meta.url).pathname,
})

const baseConfig = eslintConfig.map((item) => {
  const noRestrictedSyntax = item?.rules?.['no-restricted-syntax']

  if (!Array.isArray(noRestrictedSyntax)) {
    return item
  }

  return {
    ...item,
    rules: {
      ...item.rules,
      'no-restricted-syntax': [...noRestrictedSyntax, iconNameRestriction],
    },
  }
})

export default [
  {
    ignores: ['.output/**', 'dist/**'],
  },
  ...baseConfig,
  {
    files: ['**/*.vue'],
    rules: {
      'tailwindcss/no-custom-classname': ['error', { whitelist: ['global.*', 'lab-.*', 'catalog-.*', 'home-.*'] }],
    },
  },
]
