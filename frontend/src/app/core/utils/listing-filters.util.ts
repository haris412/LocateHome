import { ParamMap } from '@angular/router';

import {
  FilterValues,
  ListingFeature,
  ListingFilterDefinition
} from '../models/listing-config.models';

/** A removable chip describing one active filter. */
export interface ActiveFilterChip {
  id: string;
  label: string;
  /** The filter values that remain once this chip is removed. */
  valuesWithoutChip: FilterValues;
}

/** "tenantPreference" → "Tenant preference". */
export function filterLabel(definition: ListingFilterDefinition): string {
  const words = definition.key.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Query param names a filter writes, e.g. bedrooms → ['minBedrooms', 'maxBedrooms']. */
export function filterParams(definition: ListingFilterDefinition): string[] {
  return definition.type === 'range' ? [definition.min, definition.max] : [definition.param];
}

/** Keeps only the values that belong to `definitions` (drops filters that no longer apply). */
export function keepApplicableValues(
  values: FilterValues,
  definitions: ListingFilterDefinition[]
): FilterValues {
  const allowed = new Set(definitions.flatMap(filterParams));
  return Object.fromEntries(Object.entries(values).filter(([param]) => allowed.has(param)));
}

/** Reads advanced filter values from the page URL, ignoring anything invalid. */
export function readFilterValues(
  params: ParamMap,
  definitions: ListingFilterDefinition[]
): FilterValues {
  const values: FilterValues = {};

  for (const definition of definitions) {
    for (const param of filterParams(definition)) {
      const raw = params.get(param)?.trim();
      if (raw && isValidValue(definition, raw)) {
        values[param] = raw;
      }
    }
  }

  return values;
}

/** How many filters have a value (a range with min and max counts once). */
export function countActiveFilters(
  values: FilterValues,
  definitions: ListingFilterDefinition[]
): number {
  return definitions.filter((definition) => filterParams(definition).some((param) => values[param]))
    .length;
}

/** One chip per active filter (one per selected feature), in config order. */
export function describeActiveFilters(
  values: FilterValues,
  definitions: ListingFilterDefinition[],
  features: ListingFeature[]
): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];
  const without = (...params: string[]): FilterValues => {
    const next = { ...values };
    params.forEach((param) => delete next[param]);
    return next;
  };

  for (const definition of definitions) {
    const label = filterLabel(definition);

    switch (definition.type) {
      case 'range': {
        const min = values[definition.min];
        const max = values[definition.max];
        if (!min && !max) break;
        const range =
          min && max ? `${formatNumber(min)} – ${formatNumber(max)}`
          : min ? `${formatNumber(min)}+`
          : `up to ${formatNumber(max)}`;
        chips.push({
          id: definition.key,
          label: `${label}: ${range}`,
          valuesWithoutChip: without(definition.min, definition.max)
        });
        break;
      }

      case 'min':
      case 'enum':
      case 'bool': {
        const value = values[definition.param];
        if (!value) break;
        const text =
          definition.type === 'min' ? `${value}+`
          : definition.type === 'bool' ? (value === 'true' ? 'Yes' : 'No')
          : value;
        chips.push({
          id: definition.key,
          label: `${label}: ${text}`,
          valuesWithoutChip: without(definition.param)
        });
        break;
      }

      case 'features': {
        const selected = splitList(values[definition.param]);
        for (const slug of selected) {
          const remaining = selected.filter((item) => item !== slug);
          chips.push({
            id: `${definition.key}:${slug}`,
            label: features.find((feature) => feature.slug === slug)?.name ?? slug,
            valuesWithoutChip: remaining.length
              ? { ...values, [definition.param]: remaining.join(',') }
              : without(definition.param)
          });
        }
        break;
      }
    }
  }

  return chips;
}

/** "wifi,furnished" → ['wifi', 'furnished']. */
export function splitList(value: string | undefined): string[] {
  return (value ?? '').split(',').map((item) => item.trim()).filter(Boolean);
}

export function formatNumber(value: string | number): string {
  const num = Number(value);
  return Number.isFinite(num) ? num.toLocaleString() : String(value);
}

function isValidValue(definition: ListingFilterDefinition, raw: string): boolean {
  switch (definition.type) {
    case 'range':
    case 'min': {
      const num = Number(raw);
      return Number.isFinite(num) && num >= 0;
    }
    case 'enum':
      return definition.options.includes(raw);
    case 'bool':
      return raw === 'true' || raw === 'false';
    case 'features':
      return splitList(raw).length > 0;
  }
}
