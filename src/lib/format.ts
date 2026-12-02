const euro = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });

/** 1490 → "1.490 €", with from = true → "ab 1.490 €". */
export function formatEuro(amount: number, from = false): string {
  return `${from ? 'ab ' : ''}${euro.format(amount)} €`;
}
