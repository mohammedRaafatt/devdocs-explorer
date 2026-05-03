import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type ThemeMode = 'dark' | 'light' | 'system';
export type FontSizeMode = 'small' | 'medium' | 'large';

export interface DisplaySettings {
  theme: ThemeMode;
  fontSize: FontSizeMode;
  codeFont: string;
  tocEnabled: boolean;
  animationsEnabled: boolean;
}

@Injectable({ providedIn: 'root' })
export class UserPreferencesService {
  private readonly displaySettingsKey = 'devdocs_display_settings';
  private readonly apiSourcesKey = 'devdocs_api_sources';

  private readonly defaultDisplaySettings: DisplaySettings = {
    theme: 'dark',
    fontSize: 'medium',
    codeFont: 'fira-code',
    tocEnabled: true,
    animationsEnabled: true
  };

  private readonly displaySettingsSubject = new BehaviorSubject<DisplaySettings>(this.loadDisplaySettings());
  readonly displaySettings$ = this.displaySettingsSubject.asObservable();

  constructor() {
    this.applyDisplaySettings(this.displaySettingsSubject.value);
  }

  getDisplaySettings(): DisplaySettings {
    return this.displaySettingsSubject.value;
  }

  setDisplaySettings(settings: DisplaySettings): void {
    this.displaySettingsSubject.next(settings);
    localStorage.setItem(this.displaySettingsKey, JSON.stringify(settings));
    this.applyDisplaySettings(settings);
  }

  updateDisplaySettings(partial: Partial<DisplaySettings>): void {
    this.setDisplaySettings({ ...this.getDisplaySettings(), ...partial });
  }

  loadApiSources<T>(defaults: T): T {
    try {
      const raw = localStorage.getItem(this.apiSourcesKey);
      return raw ? ({ ...defaults, ...JSON.parse(raw) } as T) : defaults;
    } catch {
      return defaults;
    }
  }

  saveApiSources(value: unknown): void {
    localStorage.setItem(this.apiSourcesKey, JSON.stringify(value));
  }

  private loadDisplaySettings(): DisplaySettings {
    try {
      const raw = localStorage.getItem(this.displaySettingsKey);
      if (!raw) return this.defaultDisplaySettings;
      return { ...this.defaultDisplaySettings, ...JSON.parse(raw) };
    } catch {
      return this.defaultDisplaySettings;
    }
  }

  private applyDisplaySettings(settings: DisplaySettings): void {
    const root = document.documentElement;
    const body = document.body;
    const actualTheme =
      settings.theme === 'system'
        ? (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
        : settings.theme;

    root.setAttribute('data-theme', actualTheme);
    body.classList.toggle('material-theme-light', actualTheme === 'light');
    body.classList.toggle('material-theme-dark', actualTheme === 'dark');
    body.classList.toggle('animations-disabled', !settings.animationsEnabled);

    const fontMap: Record<FontSizeMode, string> = {
      small: '14px',
      medium: '16px',
      large: '18px'
    };
    root.style.setProperty('--app-font-size', fontMap[settings.fontSize]);

    const codeFontMap: Record<string, string> = {
      'fira-code': '"Fira Code", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
      'jetbrains-mono': '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
      'cascadia': '"Cascadia Mono", "Cascadia Code", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
      'source-code-pro': '"Source Code Pro", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace'
    };
    root.style.setProperty('--code-font-family', codeFontMap[settings.codeFont] || codeFontMap['fira-code']);
  }
}
