import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { TimeoutError, catchError, throwError } from 'rxjs';
import { ToastrService } from 'ngx-toastr';

import { ClientLogService } from '../services/client-log.service';
import { SKIP_CLIENT_LOG, SKIP_ERROR_TOAST } from '../http/http-context.tokens';

function isMutation(method: string): boolean {
  return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase());
}

function userMessage(error: unknown): string {
  if (error instanceof TimeoutError) {
    return 'The request timed out. Please try again.';
  }
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'Unable to reach the server. Please check your connection.';
    if (error.status === 429) return 'Too many requests. Please try again later.';
    if (error.status >= 500) return 'Something went wrong. Please try again later.';
    const body = error.error;
    if (body && typeof body === 'object' && typeof body.message === 'string' && body.message.trim()) {
      return body.message.trim();
    }
  }
  return 'Request failed. Please try again.';
}

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const clientLog = inject(ClientLogService);
  const toastr = inject(ToastrService);

  return next(req).pipe(
    catchError((error: unknown) => {
      const skipLog = req.context.get(SKIP_CLIENT_LOG);
      const skipToast = req.context.get(SKIP_ERROR_TOAST);
      const httpError = error instanceof HttpErrorResponse ? error : null;
      const statusCode = httpError?.status ?? (error instanceof TimeoutError ? 0 : null);
      const requestId = httpError?.headers?.get('X-Request-Id') ?? null;

      const thirdPartyNetworkError =
        statusCode === 0 &&
        !req.url.includes('/api/') &&
        !req.url.includes('localhost:3000') &&
        !req.url.includes('property.api');

      if (!skipLog && !thirdPartyNetworkError) {
        clientLog.log({
          message: userMessage(error),
          stack: error instanceof Error ? error.stack ?? null : null,
          url: req.urlWithParams,
          path: req.url,
          method: req.method,
          statusCode,
          requestId,
          name: error instanceof Error ? error.name : 'HttpError',
        });
      }

      if (!skipToast && isMutation(req.method)) {
        try {
          toastr.error(userMessage(error), 'Request failed');
        } catch {
          /* ignore toast failures */
        }
      }

      return throwError(() => error);
    }),
  );
};
