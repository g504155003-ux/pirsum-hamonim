import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

// The communities a user can belong to and a business can serve.
// Base list + every community that users or business owners typed in (Community entity) — the list grows from the site itself.
// Used by the personal-area preferences, the business page editor and the "מה חדש בקהילה שלי" filter.
// Base list is PROVISIONAL — she will complete it (reminder 16.11.2026).
export const COMMUNITIES = [
  'חסידי',
  'ליטאי',
  'ספרדי',
  'חב"ד',
  'ברסלב',
  'גור',
  'בעלז',
  'חרדי מודרני',
  'דתי לאומי',
];

const clean = (s) => (s || '').trim().replace(/\s+/g, ' ');

export function useCommunities() {
  const { data: typed = [] } = useQuery({
    queryKey: ['communities-typed'],
    staleTime: 1000 * 60 * 10,
    queryFn: async () => (await base44.entities.Community.list('name', 500).catch(() => [])).map((c) => clean(c.name)).filter(Boolean),
  });
  return [...new Set([...COMMUNITIES, ...typed])];
}

// Adds the communities that are not on the list yet, so the next people see them too
export async function registerCommunities(names, known) {
  const fresh = [...new Set((names || []).map(clean).filter((n) => n && !known.includes(n)))];
  await Promise.all(fresh.map((name) => base44.entities.Community.create({ name }).catch(() => null)));
}
