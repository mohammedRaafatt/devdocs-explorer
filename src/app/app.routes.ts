import { Routes } from '@angular/router';
import { ShellComponent } from './features/shell/shell.component';

export const routes: Routes = [
  {
    path: '',
    component: ShellComponent,
    children: [
      {
        path: 'docs/:id',
        loadComponent: () =>
          import('./features/docs/docs.component').then(m => m.DocsComponent)
      },
      {
        path: 'search',
        loadComponent: () =>
          import('./features/search/search.component').then(m => m.SearchComponent)
      },
      {
        path: 'favorites',
        loadComponent: () =>
          import('./features/favorites/favorites.component').then(m => m.FavoritesComponent)
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/settings/settings.component').then(m => m.SettingsComponent)
      },
      {
        path: 'api-reference',
        loadComponent: () =>
          import('./features/api-reference/api-reference.component').then(m => m.ApiReferenceComponent)
      },
      {
        path: '',
        redirectTo: 'docs/introduction',
        pathMatch: 'full'
      }
    ]
  },
  {
    path: '**',
    redirectTo: 'docs/introduction'
  }
];
