import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';

export type Profile = {
  name: string;
  title: string;
  intro: string;
  about: string;
  contactPitch: string;
  location: string;
  focus: string;
  primaryStack: string;
  strengths: string;
  interests: string[];
  highlights: string[];
  education: {
    school: string;
    degree: string;
    period: string;
    cgpa?: string;
  };
  skills: Array<{ name: string; items: string[] }>;
  experience: Array<{
    role: string;
    org: string;
    location: string;
    period: string;
    bullets: string[];
  }>;
  links: {
    email: string;
    github: string;
    linkedin?: string;
  };
};

@Injectable({ providedIn: 'root' })
export class ProfileService {
  readonly profile = signal<Profile | null>(null);

  constructor(private readonly http: HttpClient) {}

  load() {
    if (this.profile()) return;
    this.http.get<Profile>('/assets/data/profile.json').subscribe({
      next: (p) => this.profile.set(p),
      error: () => this.profile.set(null),
    });
  }
}

