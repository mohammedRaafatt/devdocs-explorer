import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { SearchService } from '../../core/services/search.service';
import { SearchResult } from '../../core/models/doc.model';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './search.component.html',
  styleUrls: ['./search.component.scss']
})
export class SearchComponent implements OnInit, OnDestroy {

  suggestions = [
    { icon: 'route', term: 'routing' },
    { icon: 'lock', term: 'authentication' },
    { icon: 'api', term: 'endpoints' },
    { icon: 'download', term: 'installation' },
    { icon: 'speed', term: 'rate limiting' },
    { icon: 'webhook', term: 'webhooks' },
  ];

  private readonly querySignal = signal('');
  private readonly resultsSignal = signal<SearchResult[]>([]);
  private readonly isLoadingSignal = signal(false);

  get query(): string {
    return this.querySignal();
  }

  set query(value: string) {
    this.querySignal.set(value);
  }

  get results(): SearchResult[] {
    return this.resultsSignal();
  }

  set results(value: SearchResult[]) {
    this.resultsSignal.set(value);
  }

  get isLoading(): boolean {
    return this.isLoadingSignal();
  }

  set isLoading(value: boolean) {
    this.isLoadingSignal.set(value);
  }
  private sub!: Subscription;
  private routeSub!: Subscription;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private searchService: SearchService
  ) {}

  ngOnInit() {
    this.sub = this.searchService.results$.subscribe(results => {
      this.results = results;
      this.isLoading = false;
    });

    this.routeSub = this.route.queryParamMap.subscribe(params => {
      const q = params.get('q') || '';
      this.query = q;
      if (!q.trim()) {
        this.results = [];
        this.isLoading = false;
        return;
      }
      this.isLoading = true;
      this.searchService.search(q);
    });
  }

  onSearch(q: string) {
    const trimmed = q.trim();
    this.router.navigate([], { queryParams: trimmed ? { q: trimmed } : {}, replaceUrl: true });
    if (!trimmed) {
      this.results = [];
      this.isLoading = false;
      return;
    }
    this.isLoading = true;
    this.searchService.search(trimmed);
  }

  highlight(text: string, query: string): string {
    if (!query) return text;
    const re = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return text.replace(re, '<mark>$1</mark>');
  }

  navigateTo(result: SearchResult) {
    if (result.type === 'api') this.router.navigate(['/api-reference'], { queryParams: { section: result.id } });
    else this.router.navigate(['/docs', result.id]);
  }

  ngOnDestroy() { this.sub?.unsubscribe(); this.routeSub?.unsubscribe(); }
}