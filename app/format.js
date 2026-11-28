// Small formatting helpers and the verdict scale, shared by the views.

// Money as $1,399.99 - always two decimals, thousands grouped.
export function money(n) {
  return '$' + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// Dollars saved, snapped to whole cents: 2499.99 - 799.99 in binary
// floating point is 1700.0000000000002, and while money() would hide that,
// the "biggest $ saved" sort compares these raw values.
export function saved(deal) {
  return Math.round((deal.usual - deal.sale) * 100) / 100;
}

// Percentage off, rounded to a whole number.
export function percentOff(deal) {
  if (deal.usual <= 0) return 0;
  return Math.round((1 - deal.sale / deal.usual) * 100);
}

// The verdict scale, best first. `rank` drives the "best verdict" sort and
// the pill colour in the stylesheet (class verdict-<key>).
export const VERDICTS = {
  lowest: { label: 'Lowest seen', rank: 0 },
  strong: { label: 'Strong deal', rank: 1 },
  good: { label: 'Good deal', rank: 2 },
  modest: { label: 'Modest cut', rank: 3 },
  thin: { label: 'Barely a deal', rank: 4 },
  check: { label: 'Check the math', rank: 5 },
};

export function verdictOf(deal) {
  return VERDICTS[deal.verdict] || VERDICTS.modest;
}

// Discount bands for the discount filter, as [key, label, test].
export const DISCOUNT_BANDS = [
  ['any', 'Any discount', () => true],
  ['50', '50% off or more', (d) => percentOff(d) >= 50],
  ['30', '30% off or more', (d) => percentOff(d) >= 30],
  ['15', '15% off or more', (d) => percentOff(d) >= 15],
  ['under15', 'Under 15% off', (d) => percentOff(d) < 15],
];

export function bandTest(key) {
  const band = DISCOUNT_BANDS.find((b) => b[0] === key);
  return band ? band[2] : DISCOUNT_BANDS[0][2];
}
