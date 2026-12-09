export function formatMoney(value: number, locale = 'en', currency = 'USD'): string {
  return new Intl.NumberFormat(locale, {
    currency,
    maximumFractionDigits: Math.abs(value) >= 1000 ? 0 : 2,
    minimumFractionDigits: 0,
    style: 'currency',
  }).format(value)
}

export function formatNumber(value: number, locale = 'en', digits = 0): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value)
}

export function formatPercent(value: number, locale = 'en', digits = 1): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: digits, style: 'percent' }).format(value)
}

export function formatSignedMoney(value: number, locale = 'en', currency = 'USD'): string {
  const money = formatMoney(Math.abs(value), locale, currency)
  if (value > 0) {
    return `+${money}`
  }
  return value < 0 ? `−${money}` : money
}

export function sprintfTranslate(
  translate: string,
  params: (number | string)[] | Record<string, number | string>,
): string {
  if (Array.isArray(params)) {
    let result = translate
    for (const param of params) {
      result = result.replace('%s', param.toString())
    }
    return result
  }
  return translate.replace(/%\(([^),]+)\)s/g, (_, key: string) => String(params[key] ?? ''))
}

export function toNiceAmount(value: number): number {
  if (!(value > 0)) {
    return 0.01
  }
  const power = 10 ** Math.floor(Math.log10(value))
  const nice = [5, 2.5, 2, 1].find((step) => step * power <= value * (1 + 1e-9)) ?? 1
  return Math.max(0.01, Math.round(nice * power * 100) / 100)
}

/** Largest "round" amount (1, 2, 2.5 or 5 × 10^n) that is not above the value; never below 0.01. */
/** Rounds a money amount to two significant digits: 7903.4 → 7900, 1.37 → 1.4. */
export function toRoundAmount(value: number): number {
  if (!(value > 0)) {
    return 0
  }
  const power = 10 ** (Math.floor(Math.log10(value)) - 1)
  return Math.max(0.01, Math.round(Math.round(value / power) * power * 100) / 100)
}
