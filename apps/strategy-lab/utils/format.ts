export function formatMoney(value: number, locale = 'en', currency = 'USD'): string {
  return new Intl.NumberFormat(locale, {
    currency,
    maximumFractionDigits: Math.abs(value) >= 1000 ? 0 : 2,
    minimumFractionDigits: 0,
    style: 'currency',
  }).format(value)
}

/**
 * Money in a data table: cents as two digits ($2.50, not $2.5), a whole amount without them ($66). With `digits`,
 * always that many ($1.00 in a column of cents).
 */
export function formatMoneyExact(value: number, locale = 'en', currency = 'USD', digits?: number): string {
  const decimals = digits ?? (Math.abs(value - Math.round(value)) < 0.005 ? 0 : 2)

  return new Intl.NumberFormat(locale, {
    currency,
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals,
    style: 'currency',
  }).format(value)
}

export function formatNumber(value: number, locale = 'en', digits = 0): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value)
}

export function formatPercent(value: number, locale = 'en', digits = 1): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: digits, style: 'percent' }).format(value)
}

/** A share with a fixed number of decimals (9.0%, not 9%), so a column of shares lines up. */
export function formatPercentFixed(value: number, locale = 'en', digits = 1): string {
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
    style: 'percent',
  }).format(value)
}

export function formatSignedMoney(value: number, locale = 'en', currency = 'USD'): string {
  const money = formatMoney(Math.abs(value), locale, currency)
  if (value > 0) {
    return `+${money}`
  }
  return value < 0 ? `−${money}` : money
}

/** Decimals for a share in 0..1 so that a rare outcome (1 in 65,536) does not read as 0%: 1 above 10%, up to 4. */
export function getPercentDigits(value: number): number {
  if (value >= 0.1) {
    return 1
  }
  if (value >= 0.01) {
    return 2
  }
  if (value >= 0.001) {
    return 3
  }
  return value > 0 && value < 0.00001 ? 7 : 4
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
