import type { Product } from "@/lib/content-types";

export function newModelPath(product: Pick<Product, "category" | "slug">): string {
  return `/new/products/models/${product.category}/${product.slug}`;
}
