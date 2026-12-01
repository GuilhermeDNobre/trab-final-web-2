import { Injectable, ServiceUnavailableException } from '@nestjs/common';

export interface ProductImageSuggestion {
  name: string;
  quantity?: string;
  imageUrl: string;
  thumbnailUrl: string;
}

const IMAGE_ORIGIN = 'https://images.openfoodfacts.org';
const MAX_SUGGESTIONS = 6;

const getImageUrl = (value: unknown): string | undefined => {
  if (typeof value !== 'string' || !URL.canParse(value)) return;
  const url = new URL(value);
  if (
    url.origin === IMAGE_ORIGIN && !url.username && !url.password &&
    /^\/images\/products\/(?:\d+\/)+[^/]+\.jpg$/i.test(url.pathname)
  ) {
    return `${url.origin}${url.pathname}`;
  }
};

@Injectable()
export class ProductImagesService {
  async search(query: string): Promise<ProductImageSuggestion[]> {
    const url = new URL('https://search.openfoodfacts.org/search');
    url.search = new URLSearchParams({
      q: query,
      langs: 'pt',
      page_size: '12',
      fields: 'product_name,quantity,image_front_url,image_front_small_url',
    }).toString();

    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'GeanBebidas/1.0 (product image search)' },
        redirect: 'error',
        signal: AbortSignal.timeout(5_000),
      });
      if (!response.ok) throw new Error(`Open Food Facts returned ${response.status}`);

      const data = await response.json() as { hits?: unknown; timed_out?: boolean };
      if (data?.timed_out || !Array.isArray(data?.hits)) throw new Error('Invalid search response');

      const suggestions: ProductImageSuggestion[] = [];
      const seen = new Set<string>();
      for (const hit of data.hits as unknown[]) {
        if (!hit || typeof hit !== 'object') continue;
        const product = hit as Record<string, unknown>;
        const thumbnailUrl = getImageUrl(product.image_front_small_url);
        const imageUrl = getImageUrl(product.image_front_url) ?? thumbnailUrl;
        if (!imageUrl || seen.has(imageUrl)) continue;

        const name = typeof product.product_name === 'string' && product.product_name.trim();
        const quantity = typeof product.quantity === 'string' && product.quantity.trim();
        suggestions.push({
          name: name || query,
          ...(quantity ? { quantity } : {}),
          imageUrl,
          thumbnailUrl: thumbnailUrl ?? imageUrl,
        });
        seen.add(imageUrl);
        if (suggestions.length === MAX_SUGGESTIONS) break;
      }
      return suggestions;
    } catch {
      throw new ServiceUnavailableException('Open Food Facts image search is unavailable');
    }
  }
}
