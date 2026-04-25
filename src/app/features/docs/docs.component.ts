import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Subscription } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { DocsService } from '../../core/services/docs.service';
import { TocItem, FavoriteItem } from '../../core/models/doc.model';
import { marked } from 'marked';
import { UserPreferencesService } from '../../core/services/user-preferences.service';

@Component({
  selector: 'app-docs',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './docs.component.html',
  styleUrls: ['./docs.component.light.scss']
})
export class DocsComponent implements OnInit, OnDestroy {
  docId = 'introduction';
  doc: any = null;
  toc: TocItem[] = [];
  activeTocId = '';
  isFavorite = false;
  bookmarkSuccess = false;
  copiedCode = false;
  tocEnabled = true;
  parsedSections: Array<{ id: string; title: string; body: string; html: SafeHtml }> = [];
  previousDoc?: { id: string; title: string };
  nextDoc?: { id: string; title: string };
  private readonly docOrder: Array<{ id: string; title: string }>;
  private sub!: Subscription;
  private docLoadSub?: Subscription;
  private settingsSub!: Subscription;
  private contentScrollListener?: () => void;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private docsService: DocsService,
    private sanitizer: DomSanitizer,
    private userPreferencesService: UserPreferencesService
  ) {
    this.docOrder = this.collectDocPages(this.docsService.navTree);
  }


  jsCode = `import { Client } from '@devdocs/core';

const client = new Client({
  apiKey: process.env.DEVDOCS_API_KEY,
  environment: 'production',
  timeout: 5000
});

// Initialize the session
await client.init();
console.log("DevDocs initialized successfully");`;

  features = [
    { icon: 'speed', title: 'Low Latency', desc: 'Global edge nodes ensure your requests are handled in milliseconds.', color: 'var(--primary)' },
    { icon: 'security', title: 'Secure by Design', desc: 'AES-256 encryption for all data at rest and in transit.', color: 'var(--tertiary)' },
    { icon: 'autorenew', title: 'Auto-scaling', desc: 'Scales seamlessly from 1 to 1M+ requests per day.', color: '#4ade80' },
    { icon: 'webhook', title: 'Webhooks', desc: 'Real-time event delivery to your endpoints with retry logic.', color: '#fb923c' },
  ];

  configParams = [
    { name: 'apiKey', type: 'string', default: '—', desc: 'Your unique project authentication key.' },
    { name: 'environment', type: 'string', default: 'production', desc: 'Target environment (production / staging).' },
    { name: 'timeout', type: 'number', default: '5000', desc: 'Request timeout in milliseconds.' },
    { name: 'retries', type: 'number', default: '3', desc: 'Number of automatic retry attempts.' },
    { name: 'debug', type: 'boolean', default: 'false', desc: 'Enable verbose debug logging.' },
  ];

  ngOnInit() {
    this.settingsSub = this.userPreferencesService.displaySettings$.subscribe((settings) => {
      this.tocEnabled = settings.tocEnabled;
    });

    this.sub = this.route.paramMap.subscribe(params => {
      this.docId = params.get('id') || 'introduction';
      this.loadDoc();
      setTimeout(() => this.setupTocScrollSpy(), 0);
    });
  }

  loadDoc() {
    this.docLoadSub?.unsubscribe();
    this.docLoadSub = this.docsService.getDocById(this.docId)
      .pipe(
        switchMap((doc) => {
          this.doc = doc || this.createFallbackDoc(this.docId);
          return this.docsService.getDocSections(this.docId);
        })
      )
      .subscribe((sections) => {
        const sourceToc: TocItem[] = sections.length ? sections : (this.doc.toc || []);
        this.parsedSections = this.parseSections(this.doc?.content || '', sourceToc.map((item) => item.id));
        this.toc = sourceToc.length
          ? sourceToc.map((item, index) => ({
              ...item,
              // Keep TOC IDs aligned with rendered section IDs for reliable scroll spy.
              id: this.parsedSections[index]?.id || item.id
            }))
          : this.parsedSections.map((section) => ({ id: section.id, title: section.title, level: 2 }));
        this.activeTocId = this.toc[0]?.id || '';
        this.isFavorite = this.docsService.isFavorite(this.docId);
        this.updateDocNavigation();
      });
  }

  toggleFavorite() {
    const item: Omit<FavoriteItem, 'savedAt'> = {
      id: this.docId,
      title: this.doc?.title || this.docId,
      section: this.doc?.breadcrumb[1] || 'Documentation',
      url: `/docs/${this.docId}`,
      type: 'doc'
    };
    this.isFavorite = this.docsService.toggleFavorite(item);
    if (this.isFavorite) {
      this.bookmarkSuccess = true;
      setTimeout(() => this.bookmarkSuccess = false, 2000);
    }
  }

  copyCode(code: string) {
    navigator.clipboard.writeText(code).then(() => {
      this.copiedCode = true;
      setTimeout(() => this.copiedCode = false, 1500);
    });
  }

  scrollToSection(id: string, event: Event): void {
    event.preventDefault();
    const section = document.getElementById(id);
    const shellContent = this.getShellContentElement();
    if (!section || !shellContent) {
      return;
    }
    const topOffset = section.getBoundingClientRect().top - shellContent.getBoundingClientRect().top + shellContent.scrollTop - 12;
    shellContent.scrollTo({ top: topOffset, behavior: 'smooth' });
    this.activeTocId = id;
  }

  navigate(page: string) { this.router.navigate(['/docs', page]); }
  navigateToDoc(docId: string): void { this.router.navigate(['/docs', docId]); }

  ngOnDestroy() {
    this.sub?.unsubscribe();
    this.docLoadSub?.unsubscribe();
    this.settingsSub?.unsubscribe();
    this.contentScrollListener?.();
  }

  private renderMarkdown(markdown: string): SafeHtml {
    const html = marked.parse(markdown) as string;
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  private parseSections(
    content: string,
    tocIds: string[] = []
  ): Array<{ id: string; title: string; body: string; html: SafeHtml }> {
    if (!content) return [];
    return content.split('\n## ').slice(1).map((rawSection: string, index: number) => {
      const lines = rawSection.split('\n');
      const title = lines[0].trim();
      const body = lines.slice(1).join('\n').trim();
      return {
        id: tocIds[index] || this.slugify(title),
        title,
        body,
        html: this.renderMarkdown(body)
      };
    });
  }

  private setupTocScrollSpy(): void {
    this.contentScrollListener?.();
    const shellContent = this.getShellContentElement();
    if (!shellContent) return;

    const onScroll = () => {
      const visibleId = this.findVisibleSectionId(shellContent);
      if (visibleId) {
        this.activeTocId = visibleId;
      }
    };

    shellContent.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    this.contentScrollListener = () => shellContent.removeEventListener('scroll', onScroll);
  }

  private findVisibleSectionId(shellContent: HTMLElement): string | undefined {
    const rootTop = shellContent.getBoundingClientRect().top;
    const candidates = this.toc
      .map((item) => {
        const element = document.getElementById(item.id);
        if (!element) return null;
        const top = element.getBoundingClientRect().top - rootTop;
        return { id: item.id, top };
      })
      .filter((item): item is { id: string; top: number } => !!item)
      .sort((a, b) => a.top - b.top);

    if (!candidates.length) {
      return undefined;
    }

    const current = candidates.filter((item) => item.top <= 120).pop();
    return current?.id || candidates[0].id;
  }

  private getShellContentElement(): HTMLElement | null {
    return document.querySelector('.shell-content');
  }

  private slugify(value: string): string {
    return value
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-');
  }

  private updateDocNavigation(): void {
    const currentIndex = this.docOrder.findIndex((item) => item.id === this.docId);
    this.previousDoc = currentIndex > 0 ? this.docOrder[currentIndex - 1] : undefined;
    this.nextDoc = currentIndex >= 0 && currentIndex < this.docOrder.length - 1
      ? this.docOrder[currentIndex + 1]
      : undefined;
  }

  private collectDocPages(
    sections: Array<{ id: string; title: string; type?: string; children?: any[] }>
  ): Array<{ id: string; title: string }> {
    const pages: Array<{ id: string; title: string }> = [];
    for (const section of sections) {
      if (section.type === 'page') {
        pages.push({ id: section.id, title: section.title });
      }
      if (section.children?.length) {
        pages.push(...this.collectDocPages(section.children));
      }
    }
    return pages;
  }

  private createFallbackDoc(id: string): any {
    const formattedTitle = id
      .split('-')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');

    return {
      title: formattedTitle,
      breadcrumb: ['Docs', 'Guides', formattedTitle],
      toc: [{ id: 'overview', title: 'Overview', level: 2 }],
      content: `
## Overview

This page is part of the documentation structure and is now wired correctly in routing and navigation.

### Status

Full content for **${formattedTitle}** is coming soon.
`
    };
  }
}
