import { HttpClient } from '@angular/common/http';
import { Injectable, computed, signal } from '@angular/core';

type GithubUser = {
  login: string;
  html_url: string;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string;
  updated_at: string;
};

type GithubRepo = {
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  archived: boolean;
  disabled: boolean;
  fork: boolean;
  homepage: string | null;
  updated_at: string;
};

export type FeaturedProject = {
  title: string;
  oneLiner: string;
  description: string;
  tech: string[];
  url: string;
  homepage?: string;
  language?: string;
  stars: number;
  forks: number;
  updatedAt: string;
};

type CuratedProjects = {
  featured: FeaturedProject[];
  hiddenDuplicates: string[];
};

const CACHE_KEY = 'portfolio_github_cache_v1';
const CACHE_TTL_MS = 1000 * 60 * 60 * 12;

@Injectable({ providedIn: 'root' })
export class GithubService {
  private readonly _repos = signal<GithubRepo[] | null>(null);
  private readonly _user = signal<GithubUser | null>(null);
  private readonly _curated = signal<CuratedProjects | null>(null);

  readonly featuredProjects = computed(() => this._curated()?.featured ?? []);

  readonly githubStats = computed(() => {
    const repos = this._repos() ?? [];
    const user = this._user();
    const totalStars = repos.reduce((acc, r) => acc + (r.stargazers_count ?? 0), 0);
    const lastUpdated = repos
      .map((r) => r.updated_at)
      .filter(Boolean)
      .sort()
      .at(-1);

    return user
      ? {
          username: user.login,
          publicRepos: user.public_repos,
          followers: user.followers,
          following: user.following,
          totalStars,
          lastUpdated: lastUpdated ? new Date(lastUpdated) : new Date(user.updated_at),
        }
      : null;
  });

  constructor(private readonly http: HttpClient) {}

  load() {
    if (this._curated()) return;

    const cached = this.readCache();
    if (cached) {
      this._user.set(cached.user);
      this._repos.set(cached.repos);
      this._curated.set(cached.curated);
      return;
    }

    // Load bundled fallback first (fast + no rate-limit), then refresh from API in background.
    this.http.get<CuratedProjects>('/assets/data/projects.json').subscribe({
      next: (cur) => this._curated.set(cur),
    });

    const user$ = this.http.get<GithubUser>('https://api.github.com/users/santoshi-33');
    const repos$ = this.http.get<GithubRepo[]>(
      'https://api.github.com/users/santoshi-33/repos?per_page=100&sort=updated',
    );

    user$.subscribe({
      next: (u) => this._user.set(u),
    });
    repos$.subscribe({
      next: (repos) => {
        const clean = repos.filter((r) => !r.archived && !r.disabled && !r.fork);
        this._repos.set(clean);
        const curated = curateProjects(clean);
        this._curated.set(curated);
        this.writeCache({ user: this._user(), repos: clean, curated });
      },
    });
  }

  private readCache(): { user: GithubUser | null; repos: GithubRepo[]; curated: CuratedProjects } | null {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as {
        ts: number;
        user: GithubUser | null;
        repos: GithubRepo[];
        curated: CuratedProjects;
      };
      if (!parsed?.ts || Date.now() - parsed.ts > CACHE_TTL_MS) return null;
      return { user: parsed.user, repos: parsed.repos ?? [], curated: parsed.curated };
    } catch {
      return null;
    }
  }

  private writeCache(v: { user: GithubUser | null; repos: GithubRepo[]; curated: CuratedProjects }) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), ...v }));
    } catch {
      // ignore quota errors
    }
  }
}

function normName(name: string) {
  return name
    .toLowerCase()
    .replace(/[-_]/g, '')
    .replace(/\s+/g, '')
    .replace(/system|sytem/g, 'system')
    .replace(/recommend(or|er)/g, 'recommendor');
}

function pickTech(repo: GithubRepo): string[] {
  const n = repo.name.toLowerCase();
  const out = new Set<string>();
  if (repo.language) out.add(repo.language);

  if (n.includes('fastapi') || (repo.description ?? '').toLowerCase().includes('fastapi')) out.add('FastAPI');
  if (n.includes('flask') || (repo.description ?? '').toLowerCase().includes('flask')) out.add('Flask');
  if (n.includes('django') || (repo.description ?? '').toLowerCase().includes('django')) out.add('Django');
  if (n.includes('react') || (repo.description ?? '').toLowerCase().includes('react')) out.add('React');
  if (n.includes('powerbi') || (repo.description ?? '').toLowerCase().includes('power bi')) out.add('Power BI');
  if (n.includes('iot') || (repo.description ?? '').toLowerCase().includes('iot')) out.add('IoT');
  if (n.includes('ml') || (repo.description ?? '').toLowerCase().includes('machine learning')) out.add('Machine learning');
  if ((repo.description ?? '').toLowerCase().includes('csv')) out.add('CSV');
  if ((repo.description ?? '').toLowerCase().includes('api')) out.add('REST API');
  return Array.from(out);
}

function scoreRepo(r: GithubRepo) {
  const desc = (r.description ?? '').trim();
  const hasDesc = desc.length > 40 ? 1 : desc.length > 0 ? 0.6 : 0;
  const stars = r.stargazers_count ?? 0;
  const forks = r.forks_count ?? 0;
  const updated = Date.parse(r.updated_at || '') || 0;
  const recency = updated ? Math.min(1, (Date.now() - updated) / (1000 * 60 * 60 * 24 * 365 * 2)) : 1;
  // lower is better for recency, invert
  const recencyScore = 1 - recency;
  const sizeHeuristic = Math.min(1, (desc.length + (r.language ? 12 : 0)) / 180);

  return stars * 3 + forks * 2 + hasDesc * 3 + recencyScore * 2 + sizeHeuristic * 2;
}

function curateProjects(repos: GithubRepo[]): CuratedProjects {
  const hiddenDuplicates: string[] = [];
  const byNorm = new Map<string, GithubRepo[]>();

  for (const r of repos) {
    const key = normName(r.name);
    byNorm.set(key, [...(byNorm.get(key) ?? []), r]);
  }

  const deduped: GithubRepo[] = [];
  for (const group of byNorm.values()) {
    if (group.length === 1) {
      deduped.push(group[0]);
      continue;
    }

    const best = [...group].sort((a, b) => scoreRepo(b) - scoreRepo(a))[0]!;
    deduped.push(best);
    for (const r of group) {
      if (r.full_name !== best.full_name) hiddenDuplicates.push(r.full_name);
    }
  }

  const featured = [...deduped]
    .filter((r) => (r.description ?? '').trim().length > 0 || r.stargazers_count > 0 || r.forks_count > 0)
    .sort((a, b) => scoreRepo(b) - scoreRepo(a))
    .slice(0, 8)
    .map((r) => {
      const title = r.name.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      const tech = pickTech(r);
      const oneLiner =
        r.description?.split('.').at(0)?.trim() ??
        'A project from my GitHub focusing on practical engineering and problem-solving.';

      const description =
        (r.description ?? '').trim() ||
        'A project from my GitHub focusing on practical engineering and problem-solving.';

      return {
        title,
        oneLiner,
        description,
        tech,
        url: r.html_url,
        homepage: r.homepage || undefined,
        language: r.language || undefined,
        stars: r.stargazers_count ?? 0,
        forks: r.forks_count ?? 0,
        updatedAt: r.updated_at,
      } satisfies FeaturedProject;
    });

  return { featured, hiddenDuplicates };
}

