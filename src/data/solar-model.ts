// 25-year cash-flow model for the 125 kW DC base case. It reproduces the study figures:
// CAD 255,514 NPV, 7.6 years nominal payback, 9.7 years discounted payback.
export const monthly = {
  months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  demand: [53.5, 49.0, 44.6, 36.9, 36.1, 40.8, 41.0, 42.4, 42.4, 42.9, 47.0, 55.9],
  pv: [6, 9, 12, 15, 16.5, 18, 19.5, 18, 13.5, 10.5, 7.5, 4.5],
};
export const losses: [string, number][] = [
  ['Soiling', -1700], ['Snow cover', -4200], ['Shading', -5300], ['Mismatch', -3249], ['DC wiring', -4289], ['Connections', -796],
  ['Light-induced degradation', -2376], ['Nameplate tolerance', -1560], ['Availability', -4634], ['Cold-climate gain', 2997], ['Inverter conversion', -4585],
];
export const nameplate = 177938;
export const netOutput = 148246;

export function cashFlow(costPerWatt = 1.8, escalation = 0.03) {
  const energy = 150000, price = 0.2, rate = 0.05;
  let nominal = -costPerWatt * 125000, discounted = nominal;
  let payback = NaN, discountedPayback = NaN;
  const rows = [{ year: 0, nominal, discounted }];
  for (let y = 1; y <= 25; y++) {
    const net =
      energy * 0.996 ** (y - 1) * price * (1 + escalation) ** (y - 1) - 3000 * 1.025 ** (y - 1) - (y === 13 ? 25000 : 0);
    const pv = net / (1 + rate) ** y;
    if (isNaN(payback) && nominal + net >= 0) payback = y - 1 - nominal / net;
    if (isNaN(discountedPayback) && discounted + pv >= 0) discountedPayback = y - 1 - discounted / pv;
    nominal += net;
    discounted += pv;
    rows.push({ year: y, nominal, discounted });
  }
  return { rows, payback, discountedPayback, npv: discounted };
}
