const nodePath = require('node:path')

const uiPath = nodePath.resolve(__dirname, './ui.css')
const mainPath = nodePath.resolve(__dirname, './assets/css/main.css')
const labPath = nodePath.resolve(__dirname, './assets/css/ecosystem.css')

module.exports = {
  extends: ['stylelint-config-standard', 'stylelint-config-recommended-vue'],
  ignoreFiles: ['public/fonts/**/*.css', 'dist/**/*', '.output/**/*'],
  plugins: ['stylelint-value-no-unknown-custom-properties'],
  rules: {
    'alpha-value-notation': ['number'],
    'at-rule-empty-line-before': null,
    'at-rule-no-unknown': [
      true,
      {
        ignoreAtRules: ['variant', 'source', 'theme'],
      },
    ],
    'color-function-alias-notation': null,
    'color-function-notation': ['legacy', { ignore: ['with-var-inside'] }],
    'color-hex-length': ['long'],
    'csstools/value-no-unknown-custom-properties': [
      true,
      {
        importFrom: [uiPath, mainPath, labPath],
      },
    ],
    'custom-property-empty-line-before': null,
    'custom-property-pattern': null,
    'declaration-empty-line-before': null,
    'import-notation': null,
    'keyframes-name-pattern': [/^[a-z][a-zA-Z0-9]+$/],
    'media-feature-range-notation': ['prefix'],
    'no-descending-specificity': null,
    'no-duplicate-selectors': null,
    'no-empty-source': null,
    'property-no-vendor-prefix': null,
    'rule-empty-line-before': null,
    'selector-class-pattern': null,
    'selector-pseudo-class-no-unknown': [
      true,
      {
        ignorePseudoClasses: [/global/, /local/],
      },
    ],
    'value-keyword-case': null,
  },
}
