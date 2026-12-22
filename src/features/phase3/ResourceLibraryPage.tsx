import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../app/AuthProvider';
import { apiFetch } from '../../lib/api';
import { AsyncErrorState } from './AsyncErrorState';
import { buildResourcePath, isApprovedResourceUrl, type ResourceFilters } from './presentation';
import type { ResourceResponse, ResourceItem } from './resources.types';
import { Card, CardContent, CardFooter, CardTitle } from '../../components/ui/Card';
import { Badge, Chip } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Select, type SelectOption } from '../../components/ui/Select';

const EMPTY_FILTERS: ResourceFilters = { topic: '', skill: '', level: '', format: '', cost: '' };

// shortcut: Great for Gigs URL — set VITE_GREAT_FOR_GIGS_URL env var to enable the outbound button
// without modifying this file. Default: empty (badge shows "Verified link pending").
const GREAT_FOR_GIGS_URL = import.meta.env.VITE_GREAT_FOR_GIGS_URL ?? '';

// Category chips mapping to API topic/skill filters; gigs categories open the Great for Gigs resource
const CATEGORIES = [
  { id: 'all', label: 'All', topic: '', skill: '', gigs: false },
  { id: 'programming', label: 'Programming', topic: 'web_developer', skill: 'html-css', gigs: false },
  { id: 'data-analytics', label: 'Data Analytics', topic: 'data_analyst', skill: 'sql', gigs: false },
  { id: 'ai', label: 'Artificial Intelligence', topic: 'data_analyst', skill: 'python-data-analysis', gigs: false },
  { id: 'web-dev', label: 'Web Development', topic: 'web_developer', skill: 'react', gigs: false },
  { id: 'cloud', label: 'Cloud Computing', topic: 'data_analyst', skill: 'dashboarding', gigs: false },
  { id: 'cs-fundamentals', label: 'CS Fundamentals', topic: '', skill: 'spreadsheet-fundamentals', gigs: false },
  { id: 'career', label: 'Career Development', topic: 'web_developer', skill: 'portfolio-project', gigs: false },
  { id: 'cpp', label: 'C++', topic: '', skill: '', gigs: true },
  { id: 'dsa', label: 'DSA', topic: '', skill: '', gigs: true },
  { id: 'aptitude', label: 'Aptitude', topic: '', skill: '', gigs: true },
  { id: 'communication', label: 'Communication', topic: '', skill: '', gigs: true },
] as const;

const SORT_OPTIONS: SelectOption[] = [
  { value: 'recommended', label: 'Recommended for you' },
  { value: 'beginner-first', label: 'Beginner first' },
  { value: 'free-only', label: 'Free only' },
];

type SortOption = (typeof SORT_OPTIONS)[number]['value'];

function getFreePaidBadge(cost: 'free' | 'paid'): React.ReactElement {
  if (cost === 'free') {
    return <Badge variant="success" size="sm">Free</Badge>;
  }
  return <Badge variant="warning" size="sm">Paid · Audit Free</Badge>;
}

function ResourceCard({
  resource,
  isBookmarked,
  onBookmark,
}: {
  resource: ResourceItem;
  isBookmarked: boolean;
  onBookmark: (id: string) => void;
}) {
  const allTags = [...resource.skill_tags, ...resource.goal_tags];

  return (
    <Card variant="action" padding="md" className="h-full">
      <CardContent className="flex flex-col gap-3 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-shrink-0">{getFreePaidBadge(resource.cost)}</div>
          <Button
            variant="ghost"
            size="sm"
            className="p-1 text-muted hover:text-emerald-primary"
            onClick={() => onBookmark(resource.id)}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark resource'}
          >
            <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: isBookmarked ? "'FILL' 1" : "'FILL' 0" }} aria-hidden="true">
              bookmark
            </span>
          </Button>
        </div>
        <div>
          <CardTitle size="md" className="text-text">{resource.title}</CardTitle>
          <p className="mt-1 text-body-sm text-muted">
            {resource.provider} · {resource.format.charAt(0).toUpperCase() + resource.format.slice(1)} ·{' '}
            {resource.level.charAt(0).toUpperCase() + resource.level.slice(1)}
          </p>
        </div>
        <p className="text-body-sm text-muted">
          {resource.estimated_hours ? `Estimated ${resource.estimated_hours} hrs` : 'Self-paced'} · Verified {resource.last_verified_at ? new Date(resource.last_verified_at).toLocaleDateString() : 'catalogue'} resource
        </p>
        {allTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5" aria-label="Resource tags">
            {allTags.slice(0, 4).map((tag) => (
              <Badge key={tag} variant="default" size="sm" className="text-xs">
                {tag.replace(/-/g, ' ')}
              </Badge>
            ))}
            {allTags.length > 4 && (
              <Badge variant="default" size="sm" className="text-xs">
                +{allTags.length - 4} more
              </Badge>
            )}
          </div>
        )}
      </CardContent>
      <CardFooter className="flex items-center justify-between pt-3">
        <Badge variant="default" size="sm" className="text-muted">
          {resource.goal_tags[0]?.replace(/_/g, ' ') || 'General'}
        </Badge>
        {isApprovedResourceUrl(resource.canonical_url) ? (
          <Button
            variant="primary"
            size="sm"
            rightIcon={<span className="material-symbols-outlined text-[14px]" aria-hidden="true">open_in_new</span>}
            onClick={() => window.open(resource.canonical_url, '_blank', 'noopener,noreferrer')}
          >
            Open resource
          </Button>
        ) : (
          <span className="text-body-sm text-muted">No approved link</span>
        )}
      </CardFooter>
    </Card>
  );
}

function GigsResourceCard({ label }: { label: string }) {
  return (
    <section aria-labelledby="gigs-title" className="rounded-card border border-border bg-surface p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-full bg-emerald-primary/10 text-emerald-primary flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">work_outline</span>
        </div>
        <div>
          <Badge variant="mint" size="sm">Great for Gigs</Badge>
          <h2 id="gigs-title" className="mt-2 text-xl font-semibold text-text">{label} · Gig preparation</h2>
          <p className="mt-1 text-body-sm text-muted">Practice and interview prep for {label.toLowerCase()} through Great for Gigs.</p>
        </div>
      </div>
      {GREAT_FOR_GIGS_URL ? (
        <Button
          variant="primary"
          size="sm"
          rightIcon={<span className="material-symbols-outlined text-[14px]" aria-hidden="true">open_in_new</span>}
          onClick={() => window.open(GREAT_FOR_GIGS_URL, '_blank', 'noopener,noreferrer')}
        >
          Open Great for Gigs
        </Button>
      ) : (
        <Badge variant="warning" size="sm" className="w-fit">Verified link pending</Badge>
      )}
    </section>
  );
}

function EmptyState({ onClearFilters }: { onClearFilters: () => void }) {
  return (
    <section className="rounded-card border border-border bg-surface p-10 text-center" aria-labelledby="empty-title">
      <div className="mx-auto w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mb-4" aria-hidden="true">
        <span className="material-symbols-outlined text-4xl text-muted">menu_book</span>
      </div>
      <h2 id="empty-title" className="text-xl font-semibold text-text">
        No approved resources match these filters
      </h2>
      <p className="mt-2 text-sm text-muted max-w-xs mx-auto">
        Try a different category or clear your filters to see all resources.
      </p>
      <Button variant="outline" className="mt-6" onClick={onClearFilters}>
        Clear all filters
      </Button>
    </section>
  );
}

const BOOKMARK_KEY = 'digital-ace:resource-bookmarks';

function readBookmarks(): string[] {
  try {
    const saved = localStorage.getItem(BOOKMARK_KEY);
    const parsed: unknown = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function ResourceLibraryPage() {
  const { getAccessToken } = useAuth();
  const [response, setResponse] = useState<ResourceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<(typeof CATEGORIES)[number]['id']>('all');
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [bookmarks, setBookmarks] = useState<string[]>(readBookmarks);
  const [savedOnly, setSavedOnly] = useState(false);
  const selectedGigs = CATEGORIES.find((c) => c.id === selectedCategory)?.gigs ?? false;

  const toggleBookmark = (id: string) => {
    setBookmarks((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      try {
        localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage failures in private browsing.
      }
      return next;
    });
  };

  // Map category to API filters
  const categoryFilters = useMemo(() => {
    const cat = CATEGORIES.find((c) => c.id === selectedCategory) || CATEGORIES[0];
    return { topic: cat.topic, skill: cat.skill };
  }, [selectedCategory]);

  // Combine category filters with other filters (level, format, cost could be added later)
  const activeFilters = useMemo(() => ({
    ...EMPTY_FILTERS,
    ...categoryFilters,
  }), [categoryFilters]);

  useEffect(() => {
    if (selectedGigs) {
      setLoading(false);
      setLoadError(null);
      setResponse([]);
      return;
    }
    let active = true;
    setLoading(true);
    setLoadError(null);

    apiFetch<ResourceResponse>(buildResourcePath(activeFilters), getAccessToken)
      .then((result) => {
        if (active) setResponse(result);
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error instanceof Error ? error.message : 'Unable to load resources.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [activeFilters, getAccessToken, reload, selectedGigs]);

  // Client-side sorting
  const sortedResources = useMemo(() => {
    if (!response) return [];
    const resources = response.filter((resource) => !savedOnly || bookmarks.includes(resource.id));
    switch (sortBy) {
      case 'beginner-first':
        return resources.sort((a, b) => {
          const levelOrder = { beginner: 0, intermediate: 1, advanced: 2 };
          return (levelOrder[a.level as keyof typeof levelOrder] ?? 3) - (levelOrder[b.level as keyof typeof levelOrder] ?? 3);
        });
      case 'free-only':
        return resources.filter((r) => r.cost === 'free');
      case 'recommended':
      default:
        return resources; // API returns recommended order
    }
  }, [response, sortBy, savedOnly, bookmarks]);

  const handleClearFilters = () => {
    setSelectedCategory('all');
    setSortBy('recommended');
    setSavedOnly(false);
    setReload((value) => value + 1);
  };

  const hasActiveFilters = selectedCategory !== 'all' || sortBy !== 'recommended' || savedOnly;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted">Curated learning catalogue</p>
        <h1 className="text-3xl font-bold sm:text-4xl">Resource Library</h1>
        <p className="max-w-2xl text-sm text-muted">Search approved learning resources and open only verified catalogue links.</p>
      </header>

      {/* Sort Select */}
      <div className="flex justify-end sm:justify-start">
        <Select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortOption)}
          options={SORT_OPTIONS}
          placeholder="Sort by"
          className="w-auto min-w-[200px]"
          aria-label="Sort resources"
        />
      </div>

      {/* Category Filter Chips */}
      <section aria-label="Resource categories" className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((cat) => (
          <Chip
            key={cat.id}
            variant={selectedCategory === cat.id ? 'selected' : 'filter'}
            onClick={() => setSelectedCategory(cat.id)}
            className="whitespace-nowrap"
          >
            {cat.label}
          </Chip>
        ))}
        <Chip
          variant={savedOnly ? 'selected' : 'filter'}
          onClick={() => { setSavedOnly((current) => !current); setSelectedCategory('all'); }}
          className="whitespace-nowrap"
        >
          Saved ({bookmarks.length})
        </Chip>
      </section>

      {selectedGigs ? (
        <GigsResourceCard label={CATEGORIES.find((c) => c.id === selectedCategory)?.label ?? 'Great for Gigs'} />
      ) : null}

      {loading ? (
        <p role="status" aria-live="polite" aria-busy="true" className="py-4 text-muted">
          Loading approved resources…
        </p>
      ) : null}

      {!loading && loadError ? (
        <AsyncErrorState title="Could not load resources" message={loadError} onRetry={() => setReload((value) => value + 1)} />
      ) : null}

      {!loading && !loadError && !selectedGigs && sortedResources.length === 0 ? (
        <EmptyState onClearFilters={handleClearFilters} />
      ) : null}

      {!loading && !loadError && !selectedGigs && sortedResources.length > 0 ? (
        <section aria-labelledby="resources-list-title">
          <div className="flex items-center justify-between mb-4">
            <h2 id="resources-list-title" className="text-2xl font-semibold">
              Verified resources <span className="text-base font-normal text-muted">({sortedResources.length})</span>
            </h2>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={handleClearFilters} className="text-muted hover:text-text">
                Clear filters
              </Button>
            )}
          </div>
          <ul className="grid gap-5 grid-cols-1 md:grid-cols-2 lg:grid-cols-3" role="list">
            {sortedResources.map((resource) => (
              <li key={resource.id}>
                <ResourceCard
                  resource={resource}
                  isBookmarked={bookmarks.includes(resource.id)}
                  onBookmark={toggleBookmark}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="text-sm text-muted">
        Want a learning sequence? View your{' '}
        <Link className="font-semibold underline focus-visible:ring-2 focus-visible:ring-focal" to="/roadmap">
          roadmap
        </Link>
        .
      </p>
    </div>
  );
}