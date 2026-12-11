import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { GooglePlacePrediction } from '../models/google-places.models';
import { environment } from '../../../environments/environment';

const CITY_LEVEL_TYPES = new Set([
  'locality',
  'administrative_area_level_1',
  'administrative_area_level_2'
]);

@Injectable({ providedIn: 'root' })
export class LocationCatalogService {
  private readonly http = inject(HttpClient);

  readonly selectedCityName = signal<string | null>(null);
  readonly selectedProvince = signal<string>('any');

  setSelectedCityName(name: string | null): void {
    this.selectedCityName.set(name);
  }

  setSelectedProvince(province: string): void {
    this.selectedProvince.set(province?.toLowerCase().trim() || 'any');
  }

  // Direct call to Google Places API — replaced by backend proxy below (see searchPlaces).
  // searchPlaces(query: string): Observable<GooglePlacePrediction[]> {
  //   if (!query.trim()) return of([]);
  //
  //   return this.http.post<GooglePlacesAutocompleteResponse>(
  //     PLACES_AUTOCOMPLETE_URL,
  //     { input: query },
  //     { headers: { 'X-Goog-Api-Key': this.apiKey } }
  //   ).pipe(
  //     map(res => res.suggestions?.map(s => s.placePrediction) ?? []),
  //     catchError(() => of([]))
  //   );
  // }

  searchPlaces(query: string): Observable<GooglePlacePrediction[]> {
    if (!query.trim()) return of([]);

    return this.http.post<{ data: { suggestions: GooglePlacePrediction[] } }>(
      `${environment.apiUrl}/api/places/autocomplete`,
      { input: query }
    ).pipe(
      map(res => res?.data.suggestions ?? []),
      catchError(() => of([]))
    );
  }

  /** Reverse-geocodes a lat/lng coordinate via backend (API key stays server-side). */
  reverseGeocode(lat: number, lng: number): Observable<string | null> {
    return this.http
      .get<{ success?: boolean; data?: { city?: string | null }; city?: string | null }>(
        `${environment.apiUrl}/api/places/reverse-geocode`,
        {
          params: { lat: String(lat), lng: String(lng) },
        },
      )
      .pipe(
        map((res) => {
          const city = res?.data?.city ?? res?.city;
          return typeof city === 'string' && city.trim() ? city.trim() : null;
        }),
        catchError((err) => {
          console.warn('reverseGeocode failed', err);
          return of(null);
        }),
      );
  }

  /**
   * Splits a prediction into city and neighborhood.
   * locality / admin-area → city = mainText, neighborhood = ''
   * sublocality / neighbourhood → city = first token of secondaryText, neighborhood = mainText
   */
  parsePlaceCityNeighborhood(pred: GooglePlacePrediction): { city: string; neighborhood: string } {
    const main      = pred.structuredFormat.mainText.text;
    const secondary = pred.structuredFormat.secondaryText?.text ?? '';
    const isCityLevel = pred.types.some(t => CITY_LEVEL_TYPES.has(t));

    if (isCityLevel) return { city: main, neighborhood: '' };

    const cityFromSecondary = secondary.split(',')[0].trim();
    return cityFromSecondary
      ? { city: cityFromSecondary, neighborhood: main }
      : { city: main, neighborhood: '' };
  }
}
