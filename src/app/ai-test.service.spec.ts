import {
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Observable, of } from 'rxjs';

import { environment } from '../environments/environment';
import { AiTestService } from './ai-test.service';
import { authHttpInterceptor } from './auth-http.interceptor';
import { CsrfService } from './csrf.service';
import { AiTestResult } from './models/ai-test.models';

describe('AiTestService', (): void => {
  it('posts no body with credentials and CSRF to the configured API',
    (): void => {
      TestBed.configureTestingModule({
        providers: [
          provideHttpClient(withInterceptors([authHttpInterceptor])),
          provideHttpClientTesting(),
          {
            provide: CsrfService,
            useValue: { token: (): Observable<string> =>
              of('test-csrf-token') },
          },
        ],
      });
      const http = TestBed.inject(HttpTestingController);
      const result: AiTestResult = {
        provider: 'chatgpt',
        model: 'assigned-model',
        thinkingEffort: 'provider-default',
        reply: '{"reply":"Test completion"}',
      };
      let received: AiTestResult | undefined;

      TestBed.inject(AiTestService).test().subscribe(
        (response: AiTestResult): void => { received = response; },
      );
      const request = http.expectOne(`${environment.API_BASE_URL}/ai/test`);
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toBeNull();
      expect(request.request.withCredentials).toBe(true);
      expect(request.request.headers.get('X-CSRF-Token'))
        .toBe('test-csrf-token');
      request.flush(result);
      expect(received).toEqual(result);
      http.verify();
    });
});
