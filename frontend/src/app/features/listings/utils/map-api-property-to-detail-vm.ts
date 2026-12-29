import { ListingsApiProperty } from '../../../core/models/listing.models';
import {
  PropertyAmenityItem,
  PropertyDetailViewModel,
  PropertyVideoItem
} from '../../../core/models/property-detail.vm';
import { resolvePropertyImageUrlForDisplay } from './property-image-url.util';
import { formatListingPrice } from './format-listing-price.util';

const DEFAULT_AGENT_IMAGE = 'assets/svgs/agent_avatar.svg';

function ownerUserId(property: ListingsApiProperty): string | undefined {
  const u = property.userId;
  if (typeof u === 'string' && u.trim()) return u.trim();
  if (u && typeof u === 'object' && '_id' in u && typeof u._id === 'string') {
    return u._id.trim();
  }
  return undefined;
}

function ownerIsVerified(property: ListingsApiProperty): boolean {
  const u = property.userId;
  return !!u && typeof u === 'object' && u.isIdentityVerified === true;
}

function ownerDisplayName(property: ListingsApiProperty): string {
  const u = property.userId;
  if (!u || typeof u !== 'object') return '';
  return [u.firstName, u.lastName].filter(Boolean).join(' ').trim();
}

/** The badge belongs to the verified account, not a different contact name typed on the listing. */
function shownAgentIsVerified(property: ListingsApiProperty): boolean {
  if (!ownerIsVerified(property)) return false;
  const contact = property.contactName?.trim().toLowerCase();
  const owner = ownerDisplayName(property).toLowerCase();
  return !!contact && !!owner && contact === owner;
}

function displayStat(value: unknown): string | undefined {
  if (value === null || value === undefined) return undefined;
  const text = String(value).trim();
  return !text || text === 'null' || text === 'undefined' ? undefined : text;
}

function amenityItems(property: ListingsApiProperty): PropertyAmenityItem[] {
  const rows: Array<{ flag?: boolean; icon: string; label: string }> = [
    { flag: property.hasWifi, icon: 'wifi', label: 'Wi‑Fi' },
    { flag: property.hasSwimmingPool, icon: 'pool', label: 'Swimming pool' },
    { flag: property.hasGym, icon: 'fitness_center', label: 'Gym' },
    { flag: property.hasGarage, icon: 'garage', label: 'Garage' },
    { flag: property.hasCentralAc, icon: 'ac_unit', label: 'Central AC' },
    { flag: property.hasBalcony, icon: 'balcony', label: 'Balcony' },
    { flag: property.hasSecurity, icon: 'shield', label: 'Security' },
    { flag: property.hasGarden, icon: 'yard', label: 'Garden' },
    { flag: property.hasElevator, icon: 'elevator', label: 'Elevator' },
    { flag: property.hasLaundryRoom, icon: 'local_laundry_service', label: 'Laundry room' },
    { flag: property.isFurnished, icon: 'chair', label: 'Furnished' },
    { flag: property.isPetFriendly, icon: 'pets', label: 'Pet friendly' }
  ];
  return rows.filter((r) => r.flag).map(({ icon, label }) => ({ icon, label }));
}

export function mapApiPropertyToDetailView(property: ListingsApiProperty): PropertyDetailViewModel {
  const areaValue = `${property.areaSize ?? ''} ${property.areaUnit ?? ''}`.trim();
  const propertyType = property.propertyType?.trim() ?? '';
  const sortedImages = [...(property.images ?? [])].sort((a, b) => a.orderIndex - b.orderIndex);
  const thumb = sortedImages.find((img) => img.isThumbnail) ?? sortedImages[0];
  const imageUrls = sortedImages.map((img) => resolvePropertyImageUrlForDisplay(img.url));
  const primaryImage = resolvePropertyImageUrlForDisplay(thumb?.url ?? '');

  const price = formatListingPrice(property.price, property.purpose);

  const aboutText = (property.propertyDescription ?? '').trim();
  const paragraphs = aboutText
    ? aboutText.split(/\n\s*\n/).filter((p) => p.trim())
    : ['No description provided for this listing.'];

  const items = amenityItems(property);
  if (property.subtype?.trim()) {
    items.unshift({ icon: 'category', label: property.subtype.trim() });
  }

  const videoTour = property.videoTourUrl?.trim();

  let videos: PropertyDetailViewModel['videos'];
  if (videoTour) {
    const tour: PropertyVideoItem = {
      id: `${property._id}-tour`,
      title: 'Video tour',
      videoUrl: videoTour,
      imageUrl: primaryImage
    };
    videos = {
      title: 'Property videos',
      subtitle: 'Walkthrough and neighborhood context.',
      viewAllLabel: 'View all videos',
      items: [tour]
    };
  }

  const line2 = [property.neighborhood, property.city].filter(Boolean).join(' · ');
  const breadcrumbLabel = line2 || property.listingTitle;
  const stats: PropertyDetailViewModel['stats'] = [];
  const bedrooms = displayStat(property.numBedrooms);
  const bathrooms = displayStat(property.numBathrooms);

  if (bedrooms !== undefined) stats.push({ value: bedrooms, label: 'Bedrooms', icon: 'bed' });
  if (bathrooms !== undefined) stats.push({ value: bathrooms, label: 'Bathrooms', icon: 'bathtub' });
  if (areaValue) stats.push({ value: areaValue, label: 'Living area', icon: 'straighten' });
  if (propertyType) stats.push({ value: propertyType, label: 'Type', icon: 'apartment' });

  return {
    id: property._id,
    listingKey: property.listingKey,
    listingTitle: property.listingTitle,
    purpose: property.purpose,
    breadcrumbLabel,
    statusChip: property.status,
    mapLink: property.mapLink?.trim() || undefined,
    gallery: {
      primaryImage,
      images: imageUrls,
      moreCount: imageUrls.length > 1 ? Math.max(0, imageUrls.length - 5) : undefined,
      featuredTag: property.isFeatured ? 'Featured' : undefined,
      hotTag: property.isHot ? 'Hot' : undefined,
      videoTag: videoTour ? 'Video tour' : undefined,
      showPlay: Boolean(videoTour)
    },
    price,
    addressLine: property.fullAddress,
    stats,
    about: {
      title: 'About this property',
      paragraphs
    },
    amenities: {
      title: 'Highlights & amenities',
      items: items.length ? items : [{ icon: 'info', label: 'See description for details' }]
    },
    videos,
    agent: {
      name: property.contactName?.trim() || 'Property contact',
      role: 'Property agent',
      imageUrl: DEFAULT_AGENT_IMAGE,
      userId: ownerUserId(property),
      blurb: '',
      email: property.contactEmail,
      phone: property.contactPhoneNumber,
      verified: shownAgentIsVerified(property)
    },
    inquiry: {
      submitLabel: 'Request a tour',
      secondary1: 'Request a tour',
      secondary2: 'Ask a question',
      defaultMessage: `I am interested in ${property.listingTitle} and would like to schedule a tour.`
    }
  };
}
