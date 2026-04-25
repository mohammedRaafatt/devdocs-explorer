import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DisplaySettings, UserPreferencesService } from '../../core/services/user-preferences.service';
import { DocsService } from '../../core/services/docs.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.scss']
})
export class SettingsComponent {
  githubToken = '';
  githubOrg = '';
  showToken = false;
  savedSuccess = false;

  apiSources = [
    { id: 'github', label: 'GitHub API', enabled: true, icon: 'code' },
    { id: 'spacex', label: 'SpaceX API', enabled: false, icon: 'rocket_launch' },
    { id: 'npm', label: 'npm Registry', enabled: false, icon: 'inventory_2' },
  ];

  displaySettings: DisplaySettings;

  constructor(
    private readonly userPreferencesService: UserPreferencesService,
    private readonly docsService: DocsService
  ) {
    this.displaySettings = this.userPreferencesService.getDisplaySettings();
    this.githubToken = localStorage.getItem('devdocs_github_token') || '';
    this.githubOrg = localStorage.getItem('devdocs_github_org') || '';
    const savedSources = this.userPreferencesService.loadApiSources<Record<string, boolean>>({});
    this.apiSources = this.apiSources.map((source) => ({
      ...source,
      enabled: savedSources[source.id] ?? source.enabled
    }));
  }

  saveToken() {
    localStorage.setItem('devdocs_github_token', this.githubToken);
    localStorage.setItem('devdocs_github_org', this.githubOrg);
    this.docsService.refreshExternalDocs();
    this.savedSuccess = true;
    setTimeout(() => this.savedSuccess = false, 2500);
  }

  toggleSource(source: any) {
    source.enabled = !source.enabled;
    const sources = Object.fromEntries(this.apiSources.map((item) => [item.id, item.enabled]));
    this.userPreferencesService.saveApiSources(sources);
    this.docsService.refreshExternalDocs();
  }

  setTheme(theme: DisplaySettings['theme']): void {
    this.displaySettings = { ...this.displaySettings, theme };
    this.userPreferencesService.updateDisplaySettings({ theme });
  }

  setFontSize(fontSize: DisplaySettings['fontSize']): void {
    this.displaySettings = { ...this.displaySettings, fontSize };
    this.userPreferencesService.updateDisplaySettings({ fontSize });
  }

  onCodeFontChange(codeFont: string): void {
    this.displaySettings = { ...this.displaySettings, codeFont };
    this.userPreferencesService.updateDisplaySettings({ codeFont });
  }

  toggleTocEnabled(): void {
    const tocEnabled = !this.displaySettings.tocEnabled;
    this.displaySettings = { ...this.displaySettings, tocEnabled };
    this.userPreferencesService.updateDisplaySettings({ tocEnabled });
  }

  toggleAnimationsEnabled(): void {
    const animationsEnabled = !this.displaySettings.animationsEnabled;
    this.displaySettings = { ...this.displaySettings, animationsEnabled };
    this.userPreferencesService.updateDisplaySettings({ animationsEnabled });
  }

  clearAllData() {
    if (confirm('This will clear all favorites and settings. Are you sure?')) {
      localStorage.clear();
      window.location.reload();
    }
  }
}
