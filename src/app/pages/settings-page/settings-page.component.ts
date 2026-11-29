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
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPageComponent implements OnInit {
  private readonly chatGpt = inject(ChatGptService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);

  public readonly localLink = this.chatGpt.localLink;
  public readonly connection = signal<ChatGptConnection | null>(null);
  public readonly busy = signal(false);
  public readonly error = signal<string | null>(null);
  public readonly notice = signal<string | null>(null);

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
    if (this.busy()) {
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
    if (!this.localLink || this.busy()) {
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
    if (this.busy() || !this.connection()?.linked) {
      return;
    }

    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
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
