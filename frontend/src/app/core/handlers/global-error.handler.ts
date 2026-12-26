import { ErrorHandler, Injectable, inject } from '@angular/core';
import { ToastrService } from 'ngx-toastr';

import { ClientLogService } from '../services/client-log.service';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly clientLog = inject(ClientLogService);
  private readonly toastr = inject(ToastrService);
  private lastToastAt = 0;

  handleError(error: unknown): void {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error(err);

    this.clientLog.log({
      message: err.message || 'Unhandled client error',
      stack: err.stack ?? null,
      name: err.name,
    });

    const now = Date.now();
    if (now - this.lastToastAt > 4000) {
      this.lastToastAt = now;
      try {
        this.toastr.error('Something went wrong. You can keep using the site.', 'Unexpected error');
      } catch {
        /* toastr may be unavailable during bootstrap */
      }
    }
  }
}
