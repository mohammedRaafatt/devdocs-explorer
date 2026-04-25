import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { Subscription } from 'rxjs';
import { DocsService } from '../../../core/services/docs.service';
import { DocSection } from '../../../core/models/doc.model';

@Component({
  selector: 'app-side-nav',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './side-nav.component.html',
  styleUrls: ['./side-nav.component.scss']
})
export class SideNavComponent implements OnInit, OnDestroy {
  private readonly navTreeSignal = signal<DocSection[]>([]);
  private readonly filterQuerySignal = signal('');
  private readonly activeIdSignal = signal('introduction');
  private readonly expandedSectionsSignal = signal<Set<string>>(new Set(['getting-started', 'api-reference']));

  private autoExpandedSections: Set<string> = new Set();
  private navTreeSub?: Subscription;
  @Input() isOpen = false;
  @Input() set globalFilterQuery(value: string) {
    this.filterQuerySignal.set(value ?? '');
    this.autoExpandedSections = new Set();
  }
  @Output() closeMenu = new EventEmitter<void>();

  get navTree(): DocSection[] {
    return this.navTreeSignal();
  }

  get activeId(): string {
    return this.activeIdSignal();
  }

  constructor(private docsService: DocsService, private router: Router) {}

  ngOnInit() {
    this.navTreeSignal.set(this.docsService.navTree);
    this.navTreeSub = this.docsService.navTree$.subscribe((tree) => {
      this.navTreeSignal.set(tree);
    });
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe((e: any) => {
      const sectionId = this.getApiSectionFromUrl(e.url);
      if (sectionId) {
        this.activeIdSignal.set(sectionId);
        return;
      }
      const urlId = e.url.split('/').pop()?.split('?')[0];
      if (urlId) {
        this.activeIdSignal.set(urlId);
      }
    });
    // Set initial active from URL
    const initialSection = this.getApiSectionFromUrl(this.router.url);
    if (initialSection) {
      this.activeIdSignal.set(initialSection);
      return;
    }
    const parts = this.router.url.split('/');
    const id = parts[parts.length - 1].split('?')[0];
    if (id) this.activeIdSignal.set(id);
  }

  ngOnDestroy(): void {
    this.navTreeSub?.unsubscribe();
  }

  toggleSection(id: string, event: Event) {
    event.stopPropagation();
    const updatedSections = new Set(this.expandedSectionsSignal());
    if (updatedSections.has(id)) updatedSections.delete(id);
    else updatedSections.add(id);
    this.expandedSectionsSignal.set(updatedSections);
  }

  isExpanded(id: string) { return this.expandedSectionsSignal().has(id) || this.autoExpandedSections.has(id); }
  get filteredNavTree(): DocSection[] {
    const query = this.filterQuerySignal().trim().toLowerCase();
    if (!query) {
      return this.navTree;
    }
    return this.filterSections(this.navTree, query);
  }

  navigate(section: DocSection, event: Event) {
    event.preventDefault();
    this.activeIdSignal.set(section.id);
    if (section.type === 'api') {
      this.router.navigate(['/api-reference'], { queryParams: { section: section.id } });
    } else if (section.type === 'page') {
      this.router.navigate(['/docs', section.id]);
    }
    if (section.children?.length) {
      const updatedSections = new Set(this.expandedSectionsSignal());
      updatedSections.add(section.id);
      this.expandedSectionsSignal.set(updatedSections);
    }
    if (window.innerWidth <= 1024) {
      this.closeMenu.emit();
    }
  }

  isActive(id: string) { return this.activeIdSignal() === id; }

  private filterSections(sections: DocSection[], query: string): DocSection[] {
    const filtered: DocSection[] = [];
    for (const section of sections) {
      const titleMatches = section.title.toLowerCase().includes(query);
      const children = section.children?.length ? this.filterSections(section.children, query) : [];
      if (titleMatches || children.length > 0) {
        if (children.length > 0) {
          this.autoExpandedSections.add(section.id);
        }
        filtered.push({ ...section, children: children.length ? children : section.children });
      }
    }
    return filtered;
  }

  private getApiSectionFromUrl(url: string): string | null {
    const [path, queryString] = url.split('?');
    if (!path?.includes('/api-reference') || !queryString) {
      return null;
    }
    const params = new URLSearchParams(queryString);
    return params.get('section');
  }
}
