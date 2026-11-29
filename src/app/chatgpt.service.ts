import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../environments/environment';
import {
  ChatGptConnection,
  ChatGptLink,
  ChatGptUnlink,
} from './models/chatgpt.models';

@Injectable({ providedIn: 'root' })
export class ChatGptService {
  public readonly localLink = environment.CHATGPT_LOCAL_LINK;

  public constructor(private readonly http: HttpClient) {}

  /**
   * Loads the signed-in user's AI connection.
   *
   * @returns Current connection and assigned model.
   */
  public load(): Observable<ChatGptConnection> {
    return this.http.get<ChatGptConnection>(
      `${environment.API_BASE_URL}/chatgpt`,
    );
  }

  /**
   * Starts authorization through the local API.
   *
   * @returns Browser authorization URL.
   */
  public link(): Observable<ChatGptLink> {
    return this.http.post<ChatGptLink>(
      `${environment.API_BASE_URL}/chatgpt/link`,
      null,
    );
  }

  /**
   * Removes the signed-in user's ChatGPT connection.
   *
   * @returns Whether remote revocation was confirmed.
   */
  public unlink(): Observable<ChatGptUnlink> {
    return this.http.delete<ChatGptUnlink>(
      `${environment.API_BASE_URL}/chatgpt`,
    );
  }
}
