import { ListingPurpose } from '../../../core/models/listing.models';

/**
 * The public property contract currently provides a numeric price but no
 * per-property currency code. Keep the existing display contract consistent
 * without inventing a currency symbol or converting values.
 */
export function formatListingPrice(price: number, purpose: ListingPurpose): string {
  const formatted = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(price);
  return purpose === 'For Rent' ? `${formatted} / mo` : formatted;
}
