import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { ChatGptService } from '../../chatgpt.service';
import { AiTestService } from '../../ai-test.service';
import { AiTestResult } from '../../models/ai-test.models';
import { SettingsPageComponent } from './settings-page.component';

describe('SettingsPageComponent', (): void => {
  const inference = { test: vi.fn() };
  const api = {
    localLink: true,
    load: vi.fn(),
    link: vi.fn(),
    unlink: vi.fn(),
  };

  beforeEach((): void => {
    vi.resetAllMocks();
    api.load.mockReturnValue(of({ linked: false, model: null }));
    TestBed.configureTestingModule({
      imports: [SettingsPageComponent],
      providers: [
        { provide: ChatGptService, useValue: api },
        { provide: AiTestService, useValue: inference },
      ],
    });
  });

  it('runs inference only on demand and prevents duplicate tests',
    (): void => {
      const pending = new Subject<AiTestResult>();
      inference.test.mockReturnValue(pending);
      const fixture = TestBed.createComponent(SettingsPageComponent);
      fixture.detectChanges();
      expect(inference.test).not.toHaveBeenCalled();
      const element = fixture.nativeElement as HTMLElement;
      const button = Array.from(element.querySelectorAll('button'))
        .find((item: HTMLButtonElement): boolean =>
        item.textContent?.includes('Test AI connection') ?? false,
      )!;
      button.click();
      fixture.detectChanges();
      expect(button.disabled).toBe(true);
      expect(button.textContent).toContain('Testing AI connection');
      fixture.componentInstance.testConnection();
      expect(inference.test).toHaveBeenCalledTimes(1);
      pending.next({
        provider: 'together',
        model: 'test-model',
        thinkingEffort: 'provider-default',
        reply: '{"reply":"<b>Raw text</b>"}',
      });
      pending.complete();
      fixture.detectChanges();
      expect(fixture.componentInstance.testing()).toBe(false);
      expect(fixture.nativeElement.textContent).toContain('test-model');
      expect(fixture.nativeElement.textContent).toContain('provider-default');
      expect(fixture.nativeElement.textContent).toContain(
        '{"reply":"<b>Raw text</b>"}',
      );
      expect(fixture.nativeElement.querySelector(
        '.settings-test-reply b',
      )).toBeNull();
    });

  it('shows inference errors without falling back or retaining old results',
    (): void => {
      inference.test.mockReturnValue(throwError((): HttpErrorResponse =>
        new HttpErrorResponse({
          status: 502,
          error: { message: 'ChatGPT inference failed' },
        }),
      ));
      const fixture = TestBed.createComponent(SettingsPageComponent);
      fixture.detectChanges();
      fixture.componentInstance.testResult.set({
        provider: 'chatgpt',
        model: 'old-model',
        thinkingEffort: 'provider-default',
        reply: 'Old reply',
      });
      fixture.componentInstance.testConnection();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('[role="alert"]')
        .textContent).toContain('ChatGPT inference failed');
      expect(fixture.componentInstance.testResult()).toBeNull();
      expect(fixture.componentInstance.testing()).toBe(false);
      expect(inference.test).toHaveBeenCalledTimes(1);
      expect(api.link).not.toHaveBeenCalled();
    });

  it('shows Together AI and local linking when disconnected', (): void => {
    const fixture = TestBed.createComponent(SettingsPageComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Together AI');
    expect(fixture.nativeElement.textContent).toContain('Link ChatGPT');
  });

  it('displays an older connection without requiring model selection',
    (): void => {
      api.load.mockReturnValue(of({ linked: true, model: null }));
      const fixture = TestBed.createComponent(SettingsPageComponent);
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain(
        'Assigned on your first AI request',
      );
      expect(fixture.nativeElement.textContent).toContain('Unlink');
    });

  it('refreshes after unlink and explains unconfirmed revocation',
    (): void => {
      api.load.mockReturnValue(of({ linked: true, model: 'model' }));
      api.unlink.mockReturnValue(of({ revoked: false }));
      const fixture = TestBed.createComponent(SettingsPageComponent);
      fixture.detectChanges();
      api.load.mockReturnValue(of({ linked: false, model: null }));
      fixture.componentInstance.unlink();
      expect(fixture.componentInstance.connection()?.linked).toBe(false);
      expect(fixture.componentInstance.notice()).toContain(
        'Finish revoking access in ChatGPT settings',
      );
      expect(api.load).toHaveBeenCalledTimes(2);
    });

  it('surfaces API errors and allows retry', (): void => {
    api.load.mockReturnValue(throwError((): HttpErrorResponse =>
      new HttpErrorResponse({
        status: 409,
        error: { message: 'Token refresh in progress. Retry shortly.' },
      }),
    ));
    const fixture = TestBed.createComponent(SettingsPageComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.error()).toContain('Retry shortly');
    expect(fixture.componentInstance.busy()).toBe(false);
  });

  it('directs hosted users to their local instance', (): void => {
    TestBed.overrideProvider(ChatGptService, {
      useValue: { ...api, localLink: false },
    });
    const fixture = TestBed.createComponent(SettingsPageComponent);
    fixture.detectChanges();
    fixture.componentInstance.link();
    expect(api.link).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain(
      'open your local Synaptic',
    );
    expect(fixture.nativeElement.textContent).not.toContain('Link ChatGPT');
  });
});
