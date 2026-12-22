import { ApplicationConfig, ErrorHandler, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withNavigationErrorHandler } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { timeoutInterceptor } from './core/interceptors/timeout.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { GlobalErrorHandler } from './core/handlers/global-error.handler';
import { navigationErrorHandler } from './core/handlers/navigation-error.handler';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideNativeDateAdapter } from '@angular/material/core';
import { provideToastr } from 'ngx-toastr';

import { appRoutes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    // Batch multiple DOM events fired in the same tick into one change detection cycle.
    provideZoneChangeDetection({ eventCoalescing: true }),

    provideRouter(appRoutes, withNavigationErrorHandler(navigationErrorHandler)),
    { provide: ErrorHandler, useClass: GlobalErrorHandler },

    // withFetch() — Node.js has no XMLHttpRequest; HttpClient must use the fetch API during SSR
    // so that HTTP calls made on the server (e.g. loading listings) actually resolve.
    provideHttpClient(withFetch(), withInterceptors([authInterceptor, errorInterceptor, timeoutInterceptor])),

    provideAnimationsAsync(),
    provideNativeDateAdapter(),
    provideToastr(),

    // Tells Angular to reuse server-rendered HTML instead of re-rendering on the client.
    // withEventReplay() queues user interactions that happen before hydration completes.
    provideClientHydration(withEventReplay()),
  ]
};
