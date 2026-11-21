import React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import Select from '@/components/ds/Select';
import { useCommunities } from '@/lib/communities';

// The shared "באזור | בתחום | בקהילה" filter row (home page lists + index pages).
// Each is a multi-pick dropdown; nothing picked = no limit. A nationwide business counts as being in every area.

export const EMPTY_FILTER = { areas: [], fields: [], communities: [] };
export const filterActive = (f) => f.areas.length + f.fields.length + f.communities.length > 0;

const NATIONWIDE = ['ארצי', 'כל הארץ', 'בכל הארץ'];

// cities of a raw Business record (addresses + service areas)
export const businessCities = (b) => [...new Set([...(b?.addresses || []).map((a) => a?.city), ...(b?.locations || [])].filter(Boolean))];

// cities: the record's city list; field: its field name; communities: its community list
// field: one field name, or fields: several (a business can pick a few sub-categories)
export const matchFilter = ({ cities = [], field = null, fields = null, communities = [] }, f) =>
  (!f.areas.length || cities.some((c) => NATIONWIDE.includes(c)) || f.areas.some((c) => cities.includes(c)))
  && (!f.fields.length || (fields || [field]).some((x) => f.fields.includes(x)))
  && (!f.communities.length || communities.some((c) => f.communities.includes(c)));

// the area options found in a list of raw Business records
export const areaOptions = (businesses) =>
  [...new Set((businesses || []).flatMap(businessCities).filter((c) => !NATIONWIDE.includes(c)))].sort((a, b) => a.localeCompare(b, 'he'));

const pillClass = (on) => cn(
  'h-8 w-auto gap-1.5 rounded-full px-4 text-[13px] font-semibold',
  on ? 'bg-[var(--ds-blue)] text-white [&_svg]:text-white' : 'border border-[var(--ds-border-soft)] bg-white text-[var(--ds-blue)] hover:border-[var(--ds-blue)]'
);

// areas / fields: option lists (an empty fields list hides "בתחום", e.g. on a page that is already one field)
export default function PlaceFieldCommunityFilter({ areas = [], fields = [], value, onChange }) {
  const communities = useCommunities();
  const set = (k) => (list) => onChange({ ...value, [k]: list });
  return (
    <>
      <Select multiple value={value.areas} onChange={set('areas')} options={areas} placeholder="באזור" searchPlaceholder="חיפוש עיר…" triggerClassName={pillClass(value.areas.length > 0)} />
      {fields.length > 0 && <Select multiple value={value.fields} onChange={set('fields')} options={fields} placeholder="בתחום" searchPlaceholder="חיפוש תחום…" triggerClassName={pillClass(value.fields.length > 0)} />}
      <Select multiple value={value.communities} onChange={set('communities')} options={communities} placeholder="בקהילה" searchPlaceholder="חיפוש קהילה…" triggerClassName={pillClass(value.communities.length > 0)} />
      {filterActive(value) && (
        <button type="button" onClick={() => onChange(EMPTY_FILTER)} className="inline-flex h-8 items-center gap-1 rounded-full px-3 text-[13px] font-semibold text-[var(--ds-ink-muted)] hover:text-[var(--ds-blue)]">
          <X className="h-3.5 w-3.5" />ניקוי
        </button>
      )}
    </>
  );
}
