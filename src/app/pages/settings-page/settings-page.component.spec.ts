import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { ChatGptService } from '../../chatgpt.service';
import { SettingsPageComponent } from './settings-page.component';

describe('SettingsPageComponent', (): void => {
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
      providers: [{ provide: ChatGptService, useValue: api }],
    });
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
