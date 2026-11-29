import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, finalize, switchMap, tap } from 'rxjs';

import { ChatGptService } from '../../chatgpt.service';
import { AiTestService } from '../../ai-test.service';
import { AiTestResult } from '../../models/ai-test.models';
import { ChatGptConnection } from '../../models/chatgpt.models';
import {
  SynButtonComponent,
  SynCardComponent,
  SynContainerComponent,
  SynPageShellComponent,
  SynSectionHeaderComponent,
  SynStackComponent,
} from '../../ui';

@Component({
  selector: 'app-settings-page',
  imports: [
    SynButtonComponent,
    SynCardComponent,
    SynContainerComponent,
    SynPageShellComponent,
    SynSectionHeaderComponent,
    SynStackComponent,
  ],
  templateUrl: './settings-page.component.html',
  styleUrl: './settings-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPageComponent implements OnInit {
  private readonly chatGpt = inject(ChatGptService);
  private readonly aiTest = inject(AiTestService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);

  public readonly localLink = this.chatGpt.localLink;
  public readonly connection = signal<ChatGptConnection | null>(null);
  public readonly busy = signal(false);
  public readonly error = signal<string | null>(null);
  public readonly notice = signal<string | null>(null);
  public readonly testing = signal(false);
  public readonly testResult = signal<AiTestResult | null>(null);
  public readonly testError = signal<string | null>(null);

  /**
   * Loads provider settings on entry.
   */
  public ngOnInit(): void {
    this.refresh();
  }

  /**
   * Refreshes connection status after returning from authorization.
   */
  public refresh(): void {
    if (this.busy() || this.testing()) {
      return;
    }

    this.busy.set(true);
    this.error.set(null);
    this.chatGpt.load().pipe(
      finalize((): void => this.busy.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (connection: ChatGptConnection): void => {
        this.connection.set(connection);
      },
      error: (error: unknown): void => this.showError(error),
    });
  }

  /**
   * Navigates the current browser to local ChatGPT authorization.
   */
  public link(): void {
    if (!this.localLink || this.busy() || this.testing()) {
      return;
    }

    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    this.chatGpt.link().pipe(
      finalize((): void => this.busy.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: ({ url }): void => {
        this.document.location.assign(url);
      },
      error: (error: unknown): void => this.showError(error),
    });
  }

  /**
   * Disconnects ChatGPT and reloads the active provider.
   */
  public unlink(): void {
    if (this.busy() || this.testing() || !this.connection()?.linked) {
      return;
    }

    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    this.testResult.set(null);
    this.testError.set(null);
    this.chatGpt.unlink().pipe(
      tap(({ revoked }): void => {
        this.connection.set({ linked: false, model: null });
        this.notice.set(revoked
          ? 'ChatGPT disconnected. Future requests use Together AI.'
          : 'ChatGPT disconnected. Future requests use Together AI. '
            + 'Finish revoking access in ChatGPT settings.');
      }),
      switchMap((): Observable<ChatGptConnection> => this.chatGpt.load()),
      finalize((): void => this.busy.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (connection: ChatGptConnection): void => {
        this.connection.set(connection);
      },
      error: (error: unknown): void => this.showError(error),
    });
  }

  /**
   * Runs a user-requested inference test without retrying paid usage.
   */
  public testConnection(): void {
    if (this.busy() || this.testing()) {
      return;
    }

    this.testing.set(true);
    this.testResult.set(null);
    this.testError.set(null);
    this.aiTest.test().pipe(
      finalize((): void => this.testing.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (result: AiTestResult): void => this.testResult.set(result),
      error: (error: unknown): void => {
        const body: unknown = error instanceof HttpErrorResponse
          ? error.error
          : null;
        const message: unknown = typeof body === 'string'
          ? body
          : (body as { message?: unknown } | null)?.message;

        this.testError.set(typeof message === 'string' ? message
          : 'Unable to test the AI connection. Please try again.');
      },
    });
  }

  /**
   * Presents an API failure without changing providers.
   *
   * @param error Failed request response.
   */
  private showError(error: unknown): void {
    const message: unknown = error instanceof HttpErrorResponse
      ? error.error?.message
      : null;

    this.error.set(typeof message === 'string' ? message
      : 'Unable to update AI provider settings. Please try again.');
  }
}
