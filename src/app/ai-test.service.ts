import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../environments/environment';
import { AiTestResult } from './models/ai-test.models';

@Injectable({ providedIn: 'root' })
export class AiTestService {
  public constructor(private readonly http: HttpClient) {}

  /**
   * Runs a small inference using the authenticated user's active provider.
   *
   * @returns Backend metadata and raw completion text.
   */
  public test(): Observable<AiTestResult> {
    return this.http.post<AiTestResult>(
      `${environment.API_BASE_URL}/ai/test`,
      null,
    );
  }
}
