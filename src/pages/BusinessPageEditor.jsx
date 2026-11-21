import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { createBusinessUrl } from '@/components/business/businessSlug';
import { Button, SectionHead } from '@/components/ds';
import BusinessSetup from '@/components/business-setup/BusinessSetup';

// Editing an existing business in the same 8 steps as adding one (her call, 21.11.2026).
// What's new compared to the old form is marked "חדש". On an active business (non-admin) changes are saved
// as pending for admin approval; deals and products are published right away.

export default function BusinessPageEditor() {
  const qc = useQueryClient();
  const id = new URLSearchParams(window.location.search).get('id');

  const { data: user, isLoading: userLoading } = useQuery({ queryKey: ['me'], queryFn: () => base44.auth.me().catch(() => null) });
  const { data: business, isLoading } = useQuery({
    queryKey: ['editor-business', id],
    enabled: !!id && !!user,
    queryFn: async () => (await base44.entities.Business.filter({ id }))[0] || null,
  });

  const isAdmin = user?.role === 'admin';
  const canEdit = !!business && (isAdmin || user?.email === business.owner_email || user?.email === business.created_by);

  if (userLoading || (user && isLoading)) return <div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-[var(--ds-blue)]" /></div>;
  if (!user) {
    base44.auth.redirectToLogin(window.location.href);
    return null;
  }
  if (!business || !canEdit) {
    return <div className="ds-root mx-auto max-w-xl py-24 text-center"><h1 className="ds-h2">אין גישה לעסק הזה</h1><Link to={createPageUrl('Dashboard')} className="ds-body mt-4 inline-block underline">חזרה לאזור האישי</Link></div>;
  }

  const pageUrl = createBusinessUrl(business.id, business.name);

  return (
    <div dir="rtl" className="ds-root min-h-screen bg-white pb-28">
      <div className="mx-auto max-w-[1200px] px-4 pt-8">
        <Link to={createPageUrl('Dashboard')} className="ds-sm inline-flex items-center gap-1 font-semibold hover:underline"><ArrowRight className="h-4 w-4" />חזרה לאזור האישי</Link>
        <div className="mb-6 mt-4 flex flex-wrap items-end justify-between gap-4">
          <SectionHead title="עריכת דף" highlight="העסק" subtitle={business.name} />
          <Button as="a" href={pageUrl} target="_blank" rel="noopener noreferrer" variant="outline" size="sm"><ExternalLink className="h-4 w-4" />צפייה בדף</Button>
        </div>
        {business.has_pending_changes && <p className="ds-sm mb-6 rounded-[var(--ds-r-md)] bg-[var(--ds-yellow-tint)] px-4 py-3">⏳ יש שינויים שמחכים לאישור. אפשר להמשיך לערוך, והם יתווספו לאותה בקשה.</p>}

        <BusinessSetup
          mode="edit"
          business={business}
          user={user}
          isAdmin={isAdmin}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ['editor-business', id] });
            qc.invalidateQueries({ queryKey: ['business-clean'] });
            qc.invalidateQueries({ queryKey: ['userBusinesses'] });
          }}
        />
      </div>
    </div>
  );
}

// 8-step setup (21.11.2026)
