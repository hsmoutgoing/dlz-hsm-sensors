import type { CategorySlug, Product } from "@/lib/content-types";
import { flowProducts } from "./flow";
import { levelProducts } from "./level";
import { pressureProducts } from "./pressure";
import { temperatureProducts } from "./temperature";
import { ultrasonicProducts } from "./ultrasonic";
import { gasProducts } from "./gas";
import { displacementProducts } from "./displacement";
import { analyticalProducts } from "./analytical";
import { iotProducts } from "./iot";
import { wirelessTemperatureVibration } from './hsmwz-211';
import { temperatureVibration } from './temperature-vibration';
import { motionProducts } from "./motion";

/**
 * The catalogue, assembled in the order products should be offered within
 * each category: workhorse models first, specials after.
 */
export const products: readonly Product[] = [
  ...flowProducts,
  ...levelProducts,
  ...pressureProducts,
  ...temperatureProducts,
  ...ultrasonicProducts,
  ...gasProducts,
  ...displacementProducts,
  ...analyticalProducts,
  ...iotProducts,
  ...motionProducts,
  temperatureVibration,
  wirelessTemperatureVibration,
];

const bySlug = new Map(products.map((p) => [p.slug, p]));

export function getProduct(slug: string): Product | undefined {
  return bySlug.get(slug);
}

export function getProductsByCategory(category: CategorySlug): readonly Product[] {
  return products.filter((p) => p.category === category);
}

export function getProductSlugs(): readonly string[] {
  return products.map((p) => p.slug);
}

/** Products featured on the home page and the "all products" index. */
export const featuredSlugs: readonly string[] = [
  "hsm10-thermal-flow-switch",
  "hwt10-magnetic-level-transmitter",
  "pdd3051-differential-pressure-transmitter",
  "tpt10-integrated-temperature-transmitter",
  "ub300-ultrasonic-sensor",
  "hps10-submersible-level-transmitter",
  "hms10-magnetostrictive-level-transmitter",
  temperatureVibration.slug,
];

export const featuredProducts: readonly Product[] = featuredSlugs
  .map((slug) => bySlug.get(slug))
  .filter((p): p is Product => p !== undefined);

/** Product count per category, used for the navigation and index pages. */
export function categoryCounts(): Record<CategorySlug, number> {
  const counts = {} as Record<CategorySlug, number>;
  for (const product of products) {
    counts[product.category] = (counts[product.category] ?? 0) + 1;
  }
  return counts;
}
