import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { DocsService } from '../../core/services/docs.service';
import { ApiEndpoint, FavoriteItem } from '../../core/models/doc.model';

@Component({
  selector: 'app-api-reference',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './api-reference.component.html',
  styleUrls: ['./api-reference.component.scss']
})
export class ApiReferenceComponent implements OnInit, OnDestroy {
  endpoints: ApiEndpoint[] = [];
  expandedEndpoints: Set<string> = new Set();
  activeSection = '';
  copiedId = '';
  bookmarkedIds: Set<string> = new Set();
  private sub!: Subscription;
  private readonly sectionEndpointMap: Record<string, string[]> = {
    endpoints: ['get-docs', 'get-doc', 'get-search'],
    'auth-api': ['post-user-login'],
    'users-api': ['put-user'],
    'docs-api': ['get-docs', 'get-doc', 'post-bookmark', 'delete-bookmark']
  };

  constructor(private docsService: DocsService, private route: ActivatedRoute) {}

  ngOnInit() {
    this.endpoints = this.docsService.apiEndpoints;
    this.sub = this.route.queryParamMap.subscribe(params => {
      const section = params.get('section');
      if (section) {
        this.activeSection = section;
        const targetIds = this.getSectionEndpointIds(section);
        this.expandedEndpoints.clear();
        targetIds.forEach((id) => this.expandedEndpoints.add(id));

        const firstTarget = targetIds[0] || section;
        // Scroll to section after view
        setTimeout(() => {
          const el = document.getElementById(firstTarget);
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      } else {
        this.activeSection = '';
        this.expandedEndpoints.clear();
      }
    });
    // Check saved favorites
    this.endpoints.forEach(ep => {
      if (this.docsService.isFavorite(ep.id)) this.bookmarkedIds.add(ep.id);
    });
  }

  toggleEndpoint(id: string) {
    if (this.expandedEndpoints.has(id)) this.expandedEndpoints.delete(id);
    else this.expandedEndpoints.add(id);
  }

  isExpanded(id: string) { return this.expandedEndpoints.has(id); }

  copyEndpoint(ep: ApiEndpoint) {
    const text = `curl -X ${ep.method} https://api.devdocs.io${ep.path} \\\n  -H "Authorization: Bearer YOUR_TOKEN"`;
    navigator.clipboard.writeText(text);
    this.copiedId = ep.id;
    setTimeout(() => this.copiedId = '', 1500);
  }

  toggleBookmark(ep: ApiEndpoint) {
    const item: Omit<FavoriteItem, 'savedAt'> = {
      id: ep.id,
      title: ep.summary,
      section: 'API Reference',
      url: `/api-reference?section=${ep.id}`,
      type: 'api'
    };
    const added = this.docsService.toggleFavorite(item);
    if (added) this.bookmarkedIds.add(ep.id);
    else this.bookmarkedIds.delete(ep.id);
  }

  isBookmarked(id: string) { return this.bookmarkedIds.has(id); }

  get displayedEndpoints(): ApiEndpoint[] {
    const sectionIds = this.getSectionEndpointIds(this.activeSection);
    if (!sectionIds.length) {
      return this.endpoints;
    }

    const allowed = new Set(sectionIds);
    return this.endpoints.filter((ep) => allowed.has(ep.id));
  }

  methodClass(method: string) {
    return `chip chip-${method.toLowerCase()}`;
  }

  getStatusClass(status: number): string {
    if (status >= 200 && status < 300) return 'status-ok';
    if (status >= 400 && status < 500) return 'status-err';
    return 'status-warn';
  }

  ngOnDestroy() { this.sub?.unsubscribe(); }

  private getSectionEndpointIds(section: string): string[] {
    return this.sectionEndpointMap[section] || [];
  }
}
