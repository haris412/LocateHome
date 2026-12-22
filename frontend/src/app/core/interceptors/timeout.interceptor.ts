import { HttpInterceptorFn } from '@angular/common/http';
import { timeout } from 'rxjs';

import { REQUEST_TIMEOUT_MS } from '../http/http-context.tokens';

export const timeoutInterceptor: HttpInterceptorFn = (req, next) => {
  const ms = req.context.get(REQUEST_TIMEOUT_MS);
  if (!ms || ms <= 0) return next(req);
  return next(req).pipe(timeout({ first: ms }));
};
