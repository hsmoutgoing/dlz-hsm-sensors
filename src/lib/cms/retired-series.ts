export const retiredDocuments = new Set([
  'area:renewable-power', 'area:electrification',
  'product_line:gofa', 'product_line:emax-3', 'product_line:azipod',
  'article:story:workforce-for-energy-resilience',
  'article:story:learn-connect-grow-career-development',
  'article:story:energy-resilience-and-decarbonization',
  'article:press:news-1', 'article:press:news-2', 'article:press:news-5',
  'article:press:trade-1', 'article:press:trade-2', 'article:press:trade-4', 'article:press:adhoc-1',
]);

const legacyModel = /HSM[\s-]?WZ(?![- ]?(?:121|211)\b)|\bLR01\b|\bWZ22[1-4]\b|CQCIT26\.0267X/i;
const legacyClaims = /24\s*(?:\/\s*12\.8\s*)?kHz|262[, ]?144|4G\s*CAT1|split high-vibration|5-in-1 wireless|3D magnetic flux/i;

export function legacyPromotion(value: unknown) {
  return typeof value === 'string' && (legacyModel.test(value) || legacyClaims.test(value));
}
