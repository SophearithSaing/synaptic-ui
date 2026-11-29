import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../environments/environment';
import { ChatGptService } from './chatgpt.service';

describe('ChatGptService', (): void => {
  let service: ChatGptService;
  let http: HttpTestingController;

  beforeEach((): void => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ChatGptService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach((): void => http.verify());

  it('loads the current connection without a user ID', (): void => {
    service.load().subscribe();
    const request = http.expectOne(`${environment.API_BASE_URL}/chatgpt`);
    expect(request.request.method).toBe('GET');
    request.flush({ linked: true, model: 'assigned-model' });
  });

  it('starts authorization without a request body', (): void => {
    service.link().subscribe();
    const request = http.expectOne(
      `${environment.API_BASE_URL}/chatgpt/link`,
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeNull();
    request.flush({ url: 'https://example.com/authorize' });
  });

  it('disconnects the current account', (): void => {
    service.unlink().subscribe();
    const request = http.expectOne(`${environment.API_BASE_URL}/chatgpt`);
    expect(request.request.method).toBe('DELETE');
    request.flush({ revoked: false });
  });
});
