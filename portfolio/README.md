# Santoshi Swain · Portfolio (Angular)

Modern, responsive developer portfolio built with Angular.

## Features

- Responsive layout (mobile → desktop)
- Dark mode (with persisted preference)
- Projects curated from GitHub (duplicates removed) + live refresh from GitHub API
- Lightweight UI (no heavy component libraries)
- Basic SEO (meta tags + `robots.txt` + `sitemap.xml` + OG image)

## Run locally

### 1. Install Node.js

Angular needs **Node.js** (which includes `npm`). If `node -v` fails in a terminal, install **LTS** from [https://nodejs.org/](https://nodejs.org/), then **close and reopen** your terminal (or Cursor).

On Windows you can also use:

```powershell
winget install OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
```

(You may need to allow the installer when Windows asks.)

### 2. Start the dev server

**Option A — double-click (Windows):** run `start-local.cmd` inside this folder.

**Option B — terminal:**

```bash
cd portfolio
npm install
npm start
```

The app opens at **http://127.0.0.1:4200/** (browser may open automatically).

## Customize content

- Resume/profile data: `src/assets/data/profile.json`
- Fallback curated projects: `src/assets/data/projects.json`

The site will use the fallback data immediately, then refresh from the GitHub API and cache results in the browser.

## Deploy on Netlify

The repo includes a root `netlify.toml` that builds the Angular app in `portfolio/` and publishes `dist/portfolio/browser`.

1. Push this project to **GitHub** (or GitLab / Bitbucket).
2. In [Netlify](https://app.netlify.com/), choose **Add new site** → **Import an existing project**.
3. Pick your Git provider and repository.
4. Netlify reads the root `netlify.toml` (sets `base = "portfolio"`). After the first deploy, confirm **Site settings → Build & deploy → Publish directory** shows `dist/portfolio/browser` (relative to `portfolio/`).
5. Click **Deploy site**.

After deploy, open the generated `*.netlify.app` URL. If the build fails, check the deploy log; ensure **Node 20+** (the config uses Node 22 via `NODE_VERSION`).

