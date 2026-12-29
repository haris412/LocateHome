export type ListingPurpose = 'For Sale' | 'For Rent';
export type ListingStatus = 'Draft' | 'Published';

export interface ListingsApiImage {
  url: string;
  orderIndex: number;
  isThumbnail: boolean;
}

/** Room-sharing details of a Shared listing. */
export interface ListingsApiSharedDetails {
  totalBedrooms?: number | null;
  totalBathrooms?: number | null;
  roomsAvailable?: number;
  occupancy?: string;
  bathroom?: string;
  kitchen?: string;
  tenantPreference?: string;
  utilitiesIncluded?: boolean;
}

/** Populated `userId` on GET /api/properties */
export interface ListingsApiPropertyOwnerRef {
  _id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  isIdentityVerified?: boolean;
}

export interface ListingsApiProperty {
  _id: string;
  purpose: ListingPurpose;
  propertyType: string;
  /** Mongoose `subtype` */
  subtype?: string;
  listingTitle: string;
  propertyDescription?: string;
  price: number;
  areaSize: number;
  areaUnit: string;
  /** Null for Shared listings — use `sharedDetails.totalBedrooms` instead. */
  numBedrooms: number | null;
  /** Null for Shared listings — use `sharedDetails.totalBathrooms` instead. */
  numBathrooms: number | null;
  /** Only present on Shared listings. */
  sharedDetails?: ListingsApiSharedDetails;
  hasWifi?: boolean;
  hasSwimmingPool?: boolean;
  hasGym?: boolean;
  hasGarage?: boolean;
  hasCentralAc?: boolean;
  hasBalcony?: boolean;
  hasSecurity?: boolean;
  hasGarden?: boolean;
  hasElevator?: boolean;
  hasLaundryRoom?: boolean;
  isFurnished?: boolean;
  isPetFriendly?: boolean;
  images: ListingsApiImage[];
  videoTourUrl?: string;
  city: string;
  neighborhood?: string;
  fullAddress: string;
  mapLink?: string;
  latitude?: number | null;
  longitude?: number | null;
  contactName: string;
  contactEmail: string;
  contactPhoneNumber: string;
  contactLocation?: string;
  isFeatured?: boolean;
  /** True only when this listing is in the area's view-ranked hot pool. */
  isHot?: boolean;
  /** Listing owner; string id or populated subdocument */
  userId?: string | ListingsApiPropertyOwnerRef;
  /** Optional stable CRM / frontend key */
  listingKey?: string;
  status: ListingStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ListingsApiResponse {
  success: boolean;
  data: {
    properties: ListingsApiProperty[];
    count: number;
    total: number;
    page: number;
    totalPages: number;
  };
}

export type ListingBadgeVariant =
  | 'sale'
  | 'rent'
  | 'featured'
  | 'hot'
  | 'viewed'
  | 'new'
  | 'verified';

export interface ListingItem {
  id: string;
  title: string;
  address: string;
  price: string;
  badge?: string;
  badgeVariant?: ListingBadgeVariant;
  imageUrl: string;
  beds: number | null;
  baths: number | null;
  area: string;
  favorite?: boolean;
  rent?: boolean;
  isFeatured?: boolean;
  isHot?: boolean;
  latitude?: number;
  longitude?: number;
}
