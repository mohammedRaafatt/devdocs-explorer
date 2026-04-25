import { Component, ElementRef, EventEmitter, HostListener, Output, ViewChild, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-top-nav',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './top-nav.component.html',
  styleUrls: ['./top-nav.component.scss']
})
export class TopNavComponent implements OnInit, OnDestroy {
  @Output() globalFilterChange = new EventEmitter<string>();
  @Output() menuToggle = new EventEmitter<void>();
  @ViewChild('globalFilterInput') globalFilterInput?: ElementRef<HTMLInputElement>;
  
  private readonly searchTextSignal = signal('');
  private searchSubject = new Subject<string>();
  private sub!: Subscription;

  get searchText(): string {
    return this.searchTextSignal();
  }

  set searchText(value: string) {
    this.searchTextSignal.set(value);
  }

  constructor(private router: Router) {}

  ngOnInit() {
    this.sub = this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(q => {
      this.globalFilterChange.emit(q);
      const trimmed = q.trim();
      this.router.navigate(['/search'], {
        queryParams: trimmed ? { q: trimmed } : {},
        replaceUrl: true
      });
    });
  }

  onSearch(value: string) {
    this.searchTextSignal.set(value);
    this.searchSubject.next(value);
  }

  ngOnDestroy() { this.sub?.unsubscribe(); }

  @HostListener('window:keydown', ['$event'])
  onWindowKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.focusGlobalFilter();
    }
  }

  goToFavorites() { this.router.navigate(['/favorites']); }
  goToSettings() { this.router.navigate(['/settings']); }
  toggleMenu() { this.menuToggle.emit(); }

  private focusGlobalFilter(): void {
    const input = this.globalFilterInput?.nativeElement;
    if (!input) return;
    input.focus();
    input.select();
  }
}
