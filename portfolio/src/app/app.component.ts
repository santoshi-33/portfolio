import { ChangeDetectionStrategy, Component, computed, effect, signal } from '@angular/core';
import { AsyncPipe, DatePipe, NgFor, NgIf } from '@angular/common';

import { GithubService } from './data/github.service';
import { ProfileService } from './data/profile.service';
import { ThemeService } from './theme/theme.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [NgIf, NgFor, AsyncPipe, DatePipe],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  protected readonly profile = this.profileService.profile;
  protected readonly featured = this.githubService.featuredProjects;
  protected readonly githubStats = this.githubService.githubStats;

  protected readonly year = signal(new Date());
  protected readonly theme = computed(() => this.themeService.theme());

  constructor(
    private readonly themeService: ThemeService,
    private readonly profileService: ProfileService,
    private readonly githubService: GithubService,
  ) {
    effect(() => {
      // ensure initial data loads
      this.profileService.load();
      this.githubService.load();
    });
  }

  toggleTheme() {
    this.themeService.toggle();
  }

  scrollTo(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

