import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useCommunities, registerCommunities } from '@/lib/communities';
import ISRAEL_CITIES from '@/lib/israelCities.json';
import TagPicker from '@/components/ds/TagPicker';
import { Button, Card } from '@/components/ds';
import Select from '@/components/ds/Select';

// "ההעדפות שלי" in the personal area: communities, home city and interests.
// They drive the "מה חדש" filters on the home page (בקהילה שלי / קרוב אליי). Saved on the user record.


export default function MyPreferences({ user }) {
  const qc = useQueryClient();
  const communityOptions = useCommunities();
  const [communities, setCommunities] = useState([]);
  const [city, setCity] = useState('');
  const [interests, setInterests] = useState([]);
  const [state, setState] = useState('idle'); // idle | saving | saved | error
  const [base, setBase] = useState(null); // last saved values

  useEffect(() => {
    if (!user) return;
    const b = { communities: user.communities || [], city: user.home_city || '', interests: user.interests || [] };
    setBase(b);
    setCommunities(b.communities);
    setCity(b.city);
    setInterests(b.interests);
  }, [user]);

  const { data: cities = [] } = useQuery({
    queryKey: ['pref-cities'],
    staleTime: 1000 * 60 * 30,
    // every locality in Israel (CBS list) + the cities already used on the site
    queryFn: async () => [...new Set([...ISRAEL_CITIES, ...(await base44.entities.City.list('name', 500).catch(() => [])).map((c) => c.name?.trim())].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'he')),
  });
  const { data: categories = [] } = useQuery({
    queryKey: ['pref-categories'],
    staleTime: 1000 * 60 * 30,
    queryFn: async () => (await base44.entities.SuperCategory.list('order', 200)).map((c) => c.name?.trim()).filter(Boolean),
  });

  const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
  const dirty = !!base && (!same(communities, base.communities) || city !== base.city || !same(interests, base.interests));

  const save = async () => {
    setState('saving');
    try {
      await base44.auth.updateMe({ communities, home_city: city || null, interests });
      await registerCommunities(communities, communityOptions);
      setBase({ communities, city, interests });
      qc.invalidateQueries();
      setState('saved');
      setTimeout(() => setState('idle'), 2500);
    } catch {
      setState('error');
    }
  };

  if (!user) return null;

  return (
    <div className="ds-root" dir="rtl">
      <Card className="flex flex-col gap-6 p-6 md:p-8">
        <div>
          <h2 className="ds-h3">ההעדפות שלי</h2>
          <p className="ds-sm mt-1 text-[var(--ds-ink-muted)]">לפי הסימונים כאן נראה לך בדף הבית מה חדש בקהילה שלך וקרוב אלייך.</p>
        </div>

        <section className="flex flex-col gap-3">
          <h3 className="ds-sm font-bold">לאיזו קהילה אני משתייך/ת?</h3>
          <TagPicker options={communityOptions} value={communities} onChange={setCommunities} addPlaceholder="הקהילה שלי לא ברשימה — הקלידו והוסיפו" />
        </section>

        <section className="flex flex-col gap-3">
          <h3 className="ds-sm font-bold">באיזו עיר אני גר/ה?</h3>
          <div className="max-w-[320px] rounded-[var(--ds-r-sm)] border border-[var(--ds-border-soft)] bg-white px-3">
            <Select creatable value={city} onChange={setCity} options={cities} allLabel="לא נבחרה עיר" searchPlaceholder="חיפוש או הקלדת עיר…" />
          </div>
        </section>

        {categories.length > 0 && (
          <section className="flex flex-col gap-3">
            <h3 className="ds-sm font-bold">תחומי עניין</h3>
            <TagPicker options={categories} value={interests} onChange={setInterests} addPlaceholder="תחום נוסף? הקלידו והוסיפו" />
          </section>
        )}

        <div className="flex items-center gap-3 border-t border-[var(--ds-border-soft)] pt-5">
          <Button type="button" onClick={save} disabled={!dirty || state === 'saving'}>
            {state === 'saving' && <Loader2 className="h-4 w-4 animate-spin" />}שמירת ההעדפות
          </Button>
          {state === 'saved' && <span className="ds-sm font-bold text-[var(--ds-green)]">נשמר ✓</span>}
          {state === 'error' && <span className="ds-sm font-bold text-[var(--ds-danger)]">השמירה נכשלה, נסו שוב</span>}
        </div>
      </Card>
    </div>
  );
}
