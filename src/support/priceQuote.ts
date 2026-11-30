import { isSupportProductId } from "./catalog";
import type { SupportDisplayProduct } from "./purchaseState";
import type { SupportStoreProduct } from "./storeTypes";

export type SupportPriceQuote = {
  price: number;
  currency: string;
  storefront: string;
};

/** Keep StoreKit's formatted price; never infer currency from `$` or app locale. */
export function supportPriceLabel(displayPrice: string, currency?: string) {
  return currency && !displayPrice.includes(currency)
    ? `${displayPrice} ${currency}`
    : displayPrice;
}

export function supportQuotedProducts(
  products: readonly SupportStoreProduct[],
): SupportDisplayProduct[] {
  return products.flatMap((product) => {
    if (
      !isSupportProductId(product.productId) ||
      !product.displayPrice?.trim() ||
      typeof product.price !== "number" ||
      !Number.isFinite(product.price) ||
      product.price <= 0 ||
      !/^[A-Z]{3}$/.test(product.currency ?? "") ||
      !/^[A-Z]{3}$/.test(product.storefront ?? "") ||
      products.filter((other) => other.productId === product.productId)
        .length !== 1
    )
      return [];
    return [
      {
        id: product.productId,
        displayPrice: product.displayPrice.trim(),
        quote: {
          price: product.price,
          currency: product.currency,
          storefront: product.storefront,
        },
      },
    ];
  });
}

export function sameSupportPrice(
  previous: SupportDisplayProduct | undefined,
  latest: SupportDisplayProduct | undefined,
) {
  return (
    !!previous?.quote &&
    !!latest?.quote &&
    previous.id === latest.id &&
    previous.displayPrice === latest.displayPrice &&
    previous.quote.price === latest.quote.price &&
    previous.quote.currency === latest.quote.currency &&
    previous.quote.storefront === latest.quote.storefront
  );
}

/** Only time out catalog reads, never an ambiguous payment request. */
export async function readSupportPrices<T>(read: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      read,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("support_price_timeout")),
          15_000,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
