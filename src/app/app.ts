import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { UserPreferencesService } from './core/services/user-preferences.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `<router-outlet></router-outlet>`,
  styles: [`
    :host { display: block; height: 100%; }
  `]
})
export class App {
  constructor(private readonly userPreferencesService: UserPreferencesService) {}
}
