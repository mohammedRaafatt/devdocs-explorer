import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { DocsService } from '../../core/services/docs.service';
import { FavoriteItem } from '../../core/models/doc.model';

@Component({
  selector: 'app-favorites',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './favorites.component.html',
  styleUrls: ['./favorites.component.scss']
})
export class FavoritesComponent implements OnInit, OnDestroy {
  favorites: FavoriteItem[] = [];
  private sub!: Subscription;

  constructor(private docsService: DocsService, private router: Router) {}

  ngOnInit() {
    this.sub = this.docsService.getFavorites().subscribe(favs => {
      this.favorites = [...favs].sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime());
    });
  }

  remove(item: FavoriteItem) {
    this.docsService.toggleFavorite(item);
  }

  navigateTo(item: FavoriteItem) {
    this.router.navigateByUrl(item.url);
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  ngOnDestroy() { this.sub?.unsubscribe(); }
}
