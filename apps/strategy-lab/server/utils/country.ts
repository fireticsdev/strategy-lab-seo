/** Two-letter country of a CF-IPCountry header, or null: no Cloudflare in front (local runs), XX (unknown) or T1 (Tor). */
export function getVisitorCountry(header: string | undefined): null | string {
  const country = header?.trim().toUpperCase() ?? ''
  return /^[A-Z]{2}$/.test(country) && country !== 'XX' ? country : null
}
