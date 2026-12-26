import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { environment } from '../../../environments/environment';

/** Public endpoints that must match browser address-bar calls (no Authorization header). */
const PUBLIC_API_PATHS = [
  '/api/places/',
  '/api/property-catalog',
  '/api/property-features',
  '/api/price-ranges',
  '/api/agents/',
  '/api/properties',
];

function isPublicApiRequest(url: string): boolean {
  if (!url.startsWith(environment.apiUrl)) return false;
  const path = url.slice(environment.apiUrl.length);
  return PUBLIC_API_PATHS.some((prefix) => path === prefix || path.startsWith(prefix));
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).getToken();

  if (!token || !req.url.startsWith(environment.apiUrl) || isPublicApiRequest(req.url)) {
    return next(req);
  }

  return next(req.clone({
    setHeaders: { Authorization: `Bearer ${token}` }
  }));
};
