import { z } from "zod";
import { categories } from "@/lib/categories";

const safeMedia = z.string().trim().max(2000).refine(value => !value || value.startsWith("https://") || (value.startsWith("/") && !value.startsWith("//") && !value.includes(String.fromCharCode(92))));
const date = z.union([z.literal(""), z.string().datetime()]);
export const featuredProductSchema = z.object({
  target: z.string().regex(/^(model|series):[a-z0-9-]{1,120}$/),
  titleZh: z.string().trim().max(120), titleEn: z.string().trim().max(120),
  summaryZh: z.string().trim().max(300), summaryEn: z.string().trim().max(300),
  imageSrc: safeMedia, videoSrc: safeMedia, start: date, end: date,
}).refine(value => !value.start || !value.end || Date.parse(value.start) < Date.parse(value.end), "结束时间须晚于开始时间");

export const catalogueCategorySchema = z.object({
  slug: z.string().refine(slug => categories.some(category => category.slug === slug)),
  labelZh: z.string().trim().min(1).max(40), labelEn: z.string().trim().min(1).max(40),
});

export type FeaturedProduct = z.infer<typeof featuredProductSchema>;
export type CatalogueCategoryDisplay = z.infer<typeof catalogueCategorySchema>;

export function activeFeature(feature: FeaturedProduct, now: number) {
  return (!feature.start || Date.parse(feature.start) <= now) && (!feature.end || now < Date.parse(feature.end));
}

export function uniqueBy<Item>(items: readonly Item[], key: keyof Item) {
  return new Set(items.map(item => item[key])).size === items.length;
}
