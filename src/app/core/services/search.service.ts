import { Injectable } from '@angular/core';
import { Subject, Observable } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import { DocsService } from './docs.service';
import { SearchResult } from '../models/doc.model';

@Injectable({ providedIn: 'root' })
export class SearchService {
  private querySubject = new Subject<string>();

  results$: Observable<SearchResult[]> = this.querySubject.pipe(
    debounceTime(300),
    distinctUntilChanged(),
    switchMap(q => this.docsService.search(q))
  );

  constructor(private docsService: DocsService) {}

  search(query: string): void {
    this.querySubject.next(query);
  }
}
