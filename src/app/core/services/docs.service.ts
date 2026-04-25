import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, catchError, forkJoin, map, of } from 'rxjs';
import { DocSection, SearchResult, FavoriteItem, ApiEndpoint, TocItem } from '../models/doc.model';

@Injectable({ providedIn: 'root' })
export class DocsService {
  private favoritesKey = 'devdocs_favorites';
  private favorites$ = new BehaviorSubject<FavoriteItem[]>(this.loadFavorites());
  private readonly navTreeSubject = new BehaviorSubject<DocSection[]>([]);
  readonly navTree$ = this.navTreeSubject.asObservable();
  private readonly externalCategoryId = 'external-sources';
  private externalDocIds = new Set<string>();

  navTree: DocSection[] = [
    {
      id: 'getting-started', title: 'Getting Started', icon: 'rocket_launch', type: 'category',
      children: [
        { id: 'introduction', title: 'Introduction', icon: 'description', type: 'page' },
        { id: 'installation', title: 'Installation', icon: 'download', type: 'page',
          children: [
            { id: 'quick-start', title: 'Quick Start', type: 'page' },
            { id: 'env-setup', title: 'Environment Setup', type: 'page' },
          ]
        },
        { id: 'configuration', title: 'Configuration', icon: 'tune', type: 'page' },
      ]
    },
    {
      id: 'core-concepts', title: 'Core Concepts', icon: 'lightbulb', type: 'category',
      children: [
        { id: 'architecture', title: 'Architecture', icon: 'account_tree', type: 'page' },
        { id: 'routing', title: 'Routing', icon: 'route', type: 'page' },
        { id: 'authentication', title: 'Authentication', icon: 'lock', type: 'page' },
        { id: 'rate-limiting', title: 'Rate Limiting', icon: 'speed', type: 'page' },
      ]
    },
    {
      id: 'api-reference', title: 'API Reference', icon: 'api', type: 'category',
      children: [
        { id: 'endpoints', title: 'Endpoints', icon: 'electrical_services', type: 'api' },
        { id: 'auth-api', title: 'Authentication', icon: 'key', type: 'api' },
        { id: 'users-api', title: 'Users', icon: 'group', type: 'api' },
        { id: 'docs-api', title: 'Documents', icon: 'folder', type: 'api' },
      ]
    },
    {
      id: 'guides', title: 'Guides', icon: 'menu_book', type: 'category',
      children: [
        { id: 'migrations', title: 'Migrations', icon: 'update', type: 'page' },
        { id: 'best-practices', title: 'Best Practices', icon: 'verified', type: 'page' },
        { id: 'troubleshooting', title: 'Troubleshooting', icon: 'help', type: 'page' },
      ]
    }
  ];

  docContent: Record<string, any> = {
    'introduction': {
      title: 'Getting Started',
      breadcrumb: ['Docs', 'Getting Started', 'Introduction'],
      toc: [
        { id: 'overview', title: 'Overview', level: 2 },
        { id: 'quick-init', title: 'Quick Initialization', level: 2 },
        { id: 'core-features', title: 'Core Features', level: 2 },
        { id: 'configuration', title: 'Configuration Parameters', level: 2 },
        { id: 'next-steps', title: 'Next Steps', level: 2 },
      ],
      content: `
## Overview

The DevDocs ecosystem is designed for high-concurrency environments. Whether you're building a simple automation script or a global microservices architecture, our tools provide the consistency you need.

> "DevDocs has reduced our deployment time by 40% while maintaining 99.99% uptime." — Engineering Lead, Acme Corp

## Quick Initialization

Install the core package using your preferred package manager:

\`\`\`bash
npm install @devdocs/core
\`\`\`

Then initialize the client in your application:

\`\`\`javascript
import { Client } from '@devdocs/core';

const client = new Client({
  apiKey: process.env.DEVDOCS_API_KEY,
  environment: 'production',
  timeout: 5000
});

// Initialize the session
await client.init();
console.log("DevDocs initialized successfully");
\`\`\`

## Core Features

| Feature | Description |
|---------|-------------|
| Low Latency | Global edge nodes ensure <10ms response times |
| Secure by Design | AES-256 encryption for all data at rest and in transit |
| Auto-scaling | Scales seamlessly from 1 to 1M+ requests/day |
| Webhooks | Real-time event delivery to your endpoints |

## Configuration Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| \`apiKey\` | string | — | Your unique project authentication key |
| \`environment\` | string | \`production\` | Target environment (production / staging) |
| \`timeout\` | number | \`5000\` | Request timeout in milliseconds |
| \`retries\` | number | \`3\` | Number of automatic retry attempts |
| \`debug\` | boolean | \`false\` | Enable verbose debug logging |

## Next Steps

Once initialized, explore the [API Reference](/api-reference) for a complete listing of available endpoints, or jump into the [Quick Start Guide](/quick-start) for practical examples.
      `
    },
    'architecture': {
      title: 'Architecture Overview',
      breadcrumb: ['Docs', 'Core Concepts', 'Architecture'],
      toc: [
        { id: 'overview', title: 'System Overview', level: 2 },
        { id: 'layers', title: 'Architectural Layers', level: 2 },
        { id: 'data-flow', title: 'Data Flow', level: 2 },
      ],
      content: `
## System Overview

DevDocs uses a layered, modular architecture that separates concerns cleanly across presentation, business logic, and data access layers.

## Architectural Layers

The system is composed of four primary layers:

1. **Presentation Layer** — Angular frontend with lazy-loaded feature modules
2. **Gateway Layer** — Handles authentication, rate limiting, and routing
3. **Service Layer** — Business logic microservices
4. **Data Layer** — Distributed database clusters with read replicas

## Data Flow

\`\`\`
Client Request
    │
    ▼
API Gateway (Auth + Rate Limit)
    │
    ▼
Load Balancer
    │
    ├──▶ Documents Service
    ├──▶ Users Service
    └──▶ Search Service
\`\`\`

Each service is independently deployable and communicates via gRPC internally for maximum performance.
      `
    },
    'routing': {
      title: 'Routing',
      breadcrumb: ['Docs', 'Core Concepts', 'Routing'],
      toc: [{ id: 'overview', title: 'Overview', level: 2 }, { id: 'nested', title: 'Nested Routes', level: 2 }, { id: 'guards', title: 'Route Guards', level: 2 }],
      content: `
## Overview

DevDocs Explorer uses Angular's powerful nested routing system to maintain a persistent shell while only re-rendering the content area on navigation.

## Nested Routes

\`\`\`typescript
export const routes: Routes = [
  {
    path: '',
    component: ShellComponent,
    children: [
      { path: 'docs/:id', component: DocsComponent },
      { path: 'search', component: SearchComponent },
      { path: 'favorites', component: FavoritesComponent },
      { path: 'settings', component: SettingsComponent },
      { path: '', redirectTo: 'docs/introduction', pathMatch: 'full' }
    ]
  }
];
\`\`\`

## Route Guards

Use \`CanActivate\` guards to protect premium documentation pages that require authentication.
      `
    },
    'installation': {
      title: 'Installation',
      breadcrumb: ['Docs', 'Getting Started', 'Installation'],
      toc: [
        { id: 'prerequisites', title: 'Prerequisites', level: 2 },
        { id: 'local-setup', title: 'Local Setup', level: 2 },
        { id: 'verify-installation', title: 'Verify Installation', level: 2 }
      ],
      content: `
## Prerequisites

Before running DevOps Explorer locally, make sure you have:

- Node.js 20+
- npm 10+
- Git
- A modern browser (Chromium/Firefox)

## Local Setup

\`\`\`bash
git clone https://github.com/your-org/devops-explorer.git
cd devops-explorer
npm install
npm start
\`\`\`

The app starts by default on \`http://localhost:4200\`.

## Verify Installation

After startup, confirm these checks:

1. Sidebar navigation loads all documentation sections.
2. Search returns results when typing keywords like \`pipeline\` or \`alerts\`.
3. Opening a page renders markdown content and table of contents.
      `
    },
    'quick-start': {
      title: 'Quick Start',
      breadcrumb: ['Docs', 'Getting Started', 'Quick Start'],
      toc: [
        { id: 'first-5-minutes', title: 'First 5 Minutes', level: 2 },
        { id: 'import-your-first-doc', title: 'Import Your First Doc', level: 2 },
        { id: 'team-workflow', title: 'Suggested Team Workflow', level: 2 }
      ],
      content: `
## First 5 Minutes

Use this quick path to see value fast:

1. Open **Settings** and configure your preferred display mode.
2. Navigate to **API Reference** to inspect available endpoints.
3. Run a search query for a service name (for example: \`deploy\`).
4. Save one page to **Favorites** for easy revisit.

## Import Your First Doc

DevOps Explorer is designed for documentation-driven operations. Start with a high-impact runbook:

- Deployment rollback runbook
- Incident severity matrix
- On-call escalation policy

Write in markdown and keep sections short, actionable, and versioned.

## Suggested Team Workflow

- **Platform engineers:** maintain CI/CD and infra docs
- **SREs:** maintain incident, monitoring, and reliability docs
- **App teams:** maintain service ownership and release docs
      `
    },
    'env-setup': {
      title: 'Environment Setup',
      breadcrumb: ['Docs', 'Getting Started', 'Environment Setup'],
      toc: [
        { id: 'environment-strategy', title: 'Environment Strategy', level: 2 },
        { id: 'configuration-model', title: 'Configuration Model', level: 2 },
        { id: 'secrets-management', title: 'Secrets Management', level: 2 }
      ],
      content: `
## Environment Strategy

Adopt a minimum 3-stage promotion model:

- **dev**: rapid feedback and experimentation
- **staging**: production-like validation
- **prod**: controlled, auditable deployments

## Configuration Model

Prefer explicit and typed configuration:

\`\`\`yaml
app:
  logLevel: info
  requestTimeoutMs: 5000
  featureFlags:
    docsPreview: false
\`\`\`

Promote the same artifact between environments; only configuration should change.

## Secrets Management

Never store secrets in source control. Use:

- secret managers (Vault, AWS Secrets Manager, Azure Key Vault)
- short-lived credentials
- scoped tokens with least privilege
      `
    },
    'configuration': {
      title: 'Configuration',
      breadcrumb: ['Docs', 'Getting Started', 'Configuration'],
      toc: [
        { id: 'core-options', title: 'Core Options', level: 2 },
        { id: 'feature-flags', title: 'Feature Flags', level: 2 },
        { id: 'operational-defaults', title: 'Operational Defaults', level: 2 }
      ],
      content: `
## Core Options

The platform should expose clear runtime options:

| Option | Purpose | Recommended |
|--------|---------|-------------|
| \`requestTimeoutMs\` | upstream timeout budget | \`5000\` |
| \`maxRetries\` | resilience against transient errors | \`2-3\` |
| \`logLevel\` | verbosity of logs | \`info\` |

## Feature Flags

Use feature flags for progressive delivery:

- release to internal users first
- monitor error rate and latency
- then roll out gradually by percentage

## Operational Defaults

Good defaults reduce risk:

- secure-by-default settings
- conservative retry policies
- safe fallbacks for missing data
      `
    },
    'authentication': {
      title: 'Authentication',
      breadcrumb: ['Docs', 'Core Concepts', 'Authentication'],
      toc: [
        { id: 'auth-model', title: 'Auth Model', level: 2 },
        { id: 'token-lifecycle', title: 'Token Lifecycle', level: 2 },
        { id: 'hardening-checklist', title: 'Hardening Checklist', level: 2 }
      ],
      content: `
## Auth Model

DevOps Explorer expects token-based authentication for API integrations and identity-aware access in UI routes.

Typical model:

- identity provider issues access token
- UI sends token to backend gateway
- gateway validates signature, scope, and expiry

## Token Lifecycle

Implement short token lifetimes with controlled refresh:

1. Access token (short-lived)
2. Refresh token (rotated)
3. Revocation on suspicious activity

## Hardening Checklist

- enforce HTTPS everywhere
- rotate keys and tokens on schedule
- add role-based access checks on sensitive endpoints
- audit authentication failures and lockout events
      `
    },
    'rate-limiting': {
      title: 'Rate Limiting',
      breadcrumb: ['Docs', 'Core Concepts', 'Rate Limiting'],
      toc: [
        { id: 'why-rate-limits', title: 'Why Rate Limits Matter', level: 2 },
        { id: 'algorithm-options', title: 'Algorithm Options', level: 2 },
        { id: 'operational-guidance', title: 'Operational Guidance', level: 2 }
      ],
      content: `
## Why Rate Limits Matter

Rate limiting protects shared infrastructure from abuse, sudden traffic spikes, and accidental loops.

## Algorithm Options

Common options:

- **Token bucket** for burst-friendly APIs
- **Fixed window** for simple implementations
- **Sliding window** for smoother fairness

## Operational Guidance

- include limit headers in responses
- provide clear retry-after hints
- monitor rejection rates per tenant/service
- use separate policies for internal vs external traffic
      `
    },
    'migrations': {
      title: 'Migrations',
      breadcrumb: ['Docs', 'Guides', 'Migrations'],
      toc: [
        { id: 'migration-plan', title: 'Migration Plan', level: 2 },
        { id: 'rollout-pattern', title: 'Rollout Pattern', level: 2 },
        { id: 'rollback-strategy', title: 'Rollback Strategy', level: 2 }
      ],
      content: `
## Migration Plan

A reliable migration has clear checkpoints:

1. Inventory affected services, schemas, and dashboards.
2. Define success metrics and abort thresholds.
3. Dry-run in staging with production-like data volume.

## Rollout Pattern

Use phased rollout:

- canary small traffic slice
- observe errors and latency
- expand in controlled increments

## Rollback Strategy

Every migration must define:

- reversible change path
- owner and communication channel
- max time to recovery objective
      `
    },
    'best-practices': {
      title: 'Best Practices',
      breadcrumb: ['Docs', 'Guides', 'Best Practices'],
      toc: [
        { id: 'reliability-basics', title: 'Reliability Basics', level: 2 },
        { id: 'observability', title: 'Observability', level: 2 },
        { id: 'delivery-discipline', title: 'Delivery Discipline', level: 2 }
      ],
      content: `
## Reliability Basics

- define service-level objectives for critical user journeys
- alert on symptoms (latency, error rate), not only infrastructure
- reduce mean time to recovery with clear runbooks

## Observability

Each service should emit:

- structured logs with correlation IDs
- request and dependency traces
- RED metrics (rate, errors, duration)

## Delivery Discipline

- keep PRs small and reviewable
- run automated tests in CI for every change
- require successful checks before merge
- publish change logs for operational visibility
      `
    },
    'troubleshooting': {
      title: 'Troubleshooting',
      breadcrumb: ['Docs', 'Guides', 'Troubleshooting'],
      toc: [
        { id: 'blank-page', title: 'Blank Page or Broken Layout', level: 2 },
        { id: 'search-not-returning-results', title: 'Search Not Returning Results', level: 2 },
        { id: 'favorites-not-persisting', title: 'Favorites Not Persisting', level: 2 }
      ],
      content: `
## Blank Page or Broken Layout

Checklist:

1. Confirm dependencies are installed (\`npm install\`).
2. Verify app boots successfully (\`npm start\`).
3. Check browser console for runtime errors.
4. Ensure global styles and CSS variables are loaded.

## Search Not Returning Results

- confirm query input updates URL/search state
- verify debounce pipeline is active
- check if docs content contains expected keywords

## Favorites Not Persisting

- verify browser storage is not blocked
- confirm localStorage read/write keys are correct
- ensure favorites are serialized/deserialized with valid dates
      `
    }
  };

  readonly apiEndpoints: ApiEndpoint[] = [
    {
      id: 'get-docs', method: 'GET', path: '/api/v1/docs',
      summary: 'List all documents',
      description: 'Returns a paginated list of all documentation pages accessible to the authenticated user.',
      parameters: [
        { name: 'page', in: 'query', type: 'integer', required: false, description: 'Page number (default: 1)' },
        { name: 'limit', in: 'query', type: 'integer', required: false, description: 'Items per page (max: 100)' },
        { name: 'category', in: 'query', type: 'string', required: false, description: 'Filter by category slug' },
      ],
      responses: [
        { status: 200, description: 'Success', example: '{"data": [...], "total": 42, "page": 1}' },
        { status: 401, description: 'Unauthorized — invalid or missing API key' },
      ]
    },
    {
      id: 'get-doc', method: 'GET', path: '/api/v1/docs/{id}',
      summary: 'Get a document by ID',
      description: 'Retrieves a single documentation page by its unique identifier.',
      parameters: [
        { name: 'id', in: 'path', type: 'string', required: true, description: 'The unique document ID' },
      ],
      responses: [
        { status: 200, description: 'Document found and returned' },
        { status: 404, description: 'Document not found' },
      ]
    },
    {
      id: 'post-user-login', method: 'POST', path: '/api/v1/auth/login',
      summary: 'User Login',
      description: 'Authenticates a user with email and password. Returns a JWT access token and refresh token.',
      parameters: [],
      requestBody: { email: 'string', password: 'string' },
      responses: [
        { status: 200, description: 'Login successful', example: '{"access_token": "eyJ...", "refresh_token": "...", "expires_in": 3600}' },
        { status: 401, description: 'Invalid credentials' },
        { status: 422, description: 'Validation error — missing required fields' },
      ]
    },
    {
      id: 'post-bookmark', method: 'POST', path: '/api/v1/bookmarks',
      summary: 'Create a bookmark',
      description: 'Saves a documentation page to the authenticated user\'s favorites.',
      parameters: [],
      requestBody: { doc_id: 'string', note: 'string (optional)' },
      responses: [
        { status: 201, description: 'Bookmark created successfully' },
        { status: 409, description: 'Bookmark already exists' },
      ]
    },
    {
      id: 'delete-bookmark', method: 'DELETE', path: '/api/v1/bookmarks/{id}',
      summary: 'Remove a bookmark',
      description: 'Deletes a specific bookmark from the user\'s favorites.',
      parameters: [
        { name: 'id', in: 'path', type: 'string', required: true, description: 'Bookmark ID' },
      ],
      responses: [
        { status: 204, description: 'Bookmark deleted' },
        { status: 404, description: 'Bookmark not found' },
      ]
    },
    {
      id: 'get-search', method: 'GET', path: '/api/v1/search',
      summary: 'Full-text search',
      description: 'Performs a full-text search across all accessible documentation pages.',
      parameters: [
        { name: 'q', in: 'query', type: 'string', required: true, description: 'Search query string' },
        { name: 'type', in: 'query', type: 'string', required: false, description: 'Filter by type: doc | api' },
      ],
      responses: [
        { status: 200, description: 'Search results returned', example: '{"results": [...], "total": 12}' },
      ]
    },
    {
      id: 'put-user', method: 'PUT', path: '/api/v1/users/{id}',
      summary: 'Update user profile',
      description: 'Updates profile information for the specified user account.',
      parameters: [
        { name: 'id', in: 'path', type: 'string', required: true, description: 'User ID' },
      ],
      requestBody: { name: 'string', email: 'string', avatar_url: 'string' },
      responses: [
        { status: 200, description: 'User updated' },
        { status: 403, description: 'Forbidden — cannot update another user' },
      ]
    }
  ];

  constructor(private readonly http: HttpClient) {
    this.navTreeSubject.next([...this.navTree]);
    this.refreshExternalDocs();
  }

  refreshExternalDocs(): void {
    this.loadExternalDocs().subscribe();
  }

  getDocById(id: string): Observable<any | null> {
    return of(this.docContent[id] || null);
  }

  getDocSections(id: string): Observable<TocItem[]> {
    const doc = this.docContent[id];
    return of(doc?.toc || []);
  }

  search(query: string): Observable<SearchResult[]> {
    if (!query.trim()) return of([]);
    const q = query.toLowerCase();
    const results: SearchResult[] = [];

    Object.entries(this.docContent).forEach(([id, doc]) => {
      if (doc.title.toLowerCase().includes(q) || doc.content.toLowerCase().includes(q)) {
        const idx = doc.content.toLowerCase().indexOf(q);
        const excerpt = idx >= 0
          ? doc.content.slice(Math.max(0, idx - 60), idx + 100).replace(/[#*`]/g, '').trim()
          : doc.content.slice(0, 120).replace(/[#*`]/g, '').trim();
        results.push({ id, title: doc.title, excerpt: '...' + excerpt + '...', section: doc.breadcrumb[1], breadcrumb: doc.breadcrumb, type: 'doc', highlight: query });
      }
    });

    this.apiEndpoints.forEach(ep => {
      if (ep.path.toLowerCase().includes(q) || ep.summary.toLowerCase().includes(q) || ep.description.toLowerCase().includes(q)) {
        results.push({ id: ep.id, title: ep.summary, excerpt: ep.description, section: 'API Reference', breadcrumb: ['Docs', 'API Reference', ep.summary], type: 'api', highlight: query });
      }
    });

    return of(results);
  }

  getFavorites(): Observable<FavoriteItem[]> { return this.favorites$.asObservable(); }

  toggleFavorite(item: Omit<FavoriteItem, 'savedAt'>): boolean {
    const current = this.favorites$.value;
    const exists = current.findIndex(f => f.id === item.id);
    if (exists >= 0) {
      const updated = current.filter(f => f.id !== item.id);
      this.favorites$.next(updated);
      this.saveFavorites(updated);
      return false;
    } else {
      const updated = [...current, { ...item, savedAt: new Date() }];
      this.favorites$.next(updated);
      this.saveFavorites(updated);
      return true;
    }
  }

  isFavorite(id: string): boolean { return this.favorites$.value.some(f => f.id === id); }

  private loadFavorites(): FavoriteItem[] {
    try { return JSON.parse(localStorage.getItem(this.favoritesKey) || '[]').map((f: any) => ({ ...f, savedAt: new Date(f.savedAt) })); }
    catch { return []; }
  }

  private saveFavorites(items: FavoriteItem[]): void {
    localStorage.setItem(this.favoritesKey, JSON.stringify(items));
  }

  private loadExternalDocs(): Observable<void> {
    const token = localStorage.getItem('devdocs_github_token') || '';
    const org = localStorage.getItem('devdocs_github_org') || '';
    const sources = this.loadApiSources();
    const requests: Array<Observable<ExternalDoc[]>> = [];

    if (sources.github && token.trim()) {
      requests.push(this.fetchGithubDocs(token, org));
    }
    if (sources.spacex) {
      requests.push(this.fetchSpaceXDocs());
    }

    if (!requests.length) {
      this.applyExternalDocs([]);
      return of(void 0);
    }

    return forkJoin(requests).pipe(
      map((groups) => groups.flat()),
      map((docs) => {
        this.applyExternalDocs(docs);
      }),
      catchError(() => {
        this.applyExternalDocs([]);
        return of(void 0);
      })
    );
  }

  private loadApiSources(): ApiSources {
    try {
      const raw = localStorage.getItem('devdocs_api_sources');
      return { github: true, spacex: false, ...(raw ? JSON.parse(raw) : {}) };
    } catch {
      return { github: true, spacex: false };
    }
  }

  private applyExternalDocs(docs: ExternalDoc[]): void {
    for (const id of this.externalDocIds) {
      delete this.docContent[id];
    }
    this.externalDocIds.clear();

    for (const doc of docs) {
      this.docContent[doc.id] = {
        title: doc.title,
        breadcrumb: ['Docs', 'External Sources', doc.title],
        toc: doc.toc,
        content: doc.content
      };
      this.externalDocIds.add(doc.id);
    }

    const externalSection: DocSection = {
      id: this.externalCategoryId,
      title: 'External Sources',
      icon: 'public',
      type: 'category',
      children: docs.map((doc) => ({
        id: doc.id,
        title: doc.title,
        icon: doc.icon,
        type: 'page'
      }))
    };

    const withoutExternal = this.navTree.filter((section) => section.id !== this.externalCategoryId);
    this.navTree = docs.length ? [...withoutExternal, externalSection] : withoutExternal;
    this.navTreeSubject.next([...this.navTree]);
  }

  private fetchGithubDocs(token: string, organization: string): Observable<ExternalDoc[]> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    });
    const reposUrl = organization.trim()
      ? `https://api.github.com/orgs/${encodeURIComponent(organization.trim())}/repos?sort=updated&per_page=10`
      : 'https://api.github.com/user/repos?sort=updated&per_page=10';

    return this.http.get<GithubRepo[]>(reposUrl, { headers }).pipe(
      map((repos) => repos.slice(0, 10).map((repo) => this.mapGithubRepoToDoc(repo))),
      catchError(() => of([]))
    );
  }

  private fetchSpaceXDocs(): Observable<ExternalDoc[]> {
    const body = {
      query: {},
      options: {
        sort: { date_utc: 'desc' },
        limit: 10
      }
    };
    return this.http.post<SpaceXQueryResponse>('https://api.spacexdata.com/v4/launches/query', body).pipe(
      map((response) => response.docs.map((launch) => this.mapSpaceXLaunchToDoc(launch))),
      catchError(() => of([]))
    );
  }

  private mapGithubRepoToDoc(repo: GithubRepo): ExternalDoc {
    const id = `github-repo-${this.slugify(repo.full_name)}`;
    const visibility = repo.private ? 'Private' : 'Public';
    return {
      id,
      title: `GitHub: ${repo.full_name}`,
      icon: 'code',
      toc: [
        { id: 'overview', title: 'Overview', level: 2 },
        { id: 'metadata', title: 'Metadata', level: 2 },
        { id: 'clone-and-links', title: 'Clone and Links', level: 2 }
      ],
      content: `
## Overview

Repository **${repo.full_name}** (${visibility}) from GitHub.

${repo.description || 'No description provided.'}

## Metadata

- Primary language: ${repo.language || 'Unknown'}
- Stars: ${repo.stargazers_count}
- Open issues: ${repo.open_issues_count}
- Default branch: ${repo.default_branch}
- Last pushed: ${new Date(repo.pushed_at).toLocaleString()}

## Clone and Links

- HTML URL: ${repo.html_url}
- Clone URL: ${repo.clone_url}
`
    };
  }

  private mapSpaceXLaunchToDoc(launch: SpaceXLaunch): ExternalDoc {
    const id = `spacex-launch-${launch.id}`;
    return {
      id,
      title: `SpaceX: ${launch.name}`,
      icon: 'rocket_launch',
      toc: [
        { id: 'overview', title: 'Overview', level: 2 },
        { id: 'launch-details', title: 'Launch Details', level: 2 },
        { id: 'links', title: 'Links', level: 2 }
      ],
      content: `
## Overview

Mission **${launch.name}** from SpaceX data API.

## Launch Details

- Date (UTC): ${launch.date_utc}
- Success: ${launch.success === null ? 'Unknown' : launch.success ? 'Yes' : 'No'}
- Flight number: ${launch.flight_number}
- Upcoming: ${launch.upcoming ? 'Yes' : 'No'}
- Launchpad: ${launch.launchpad || 'Unknown'}

## Links

- Webcast: ${launch.links?.webcast || 'Not available'}
- Article: ${launch.links?.article || 'Not available'}
- Wikipedia: ${launch.links?.wikipedia || 'Not available'}
`
    };
  }

  private slugify(value: string): string {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  }
}

interface ExternalDoc {
  id: string;
  title: string;
  icon: string;
  toc: TocItem[];
  content: string;
}

interface GithubRepo {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
  html_url: string;
  clone_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  open_issues_count: number;
  default_branch: string;
  pushed_at: string;
}

interface SpaceXQueryResponse {
  docs: SpaceXLaunch[];
}

interface SpaceXLaunch {
  id: string;
  name: string;
  date_utc: string;
  success: boolean | null;
  upcoming: boolean;
  flight_number: number;
  launchpad?: string;
  links?: {
    webcast?: string | null;
    article?: string | null;
    wikipedia?: string | null;
  };
}

interface ApiSources {
  github: boolean;
  spacex: boolean;
}
