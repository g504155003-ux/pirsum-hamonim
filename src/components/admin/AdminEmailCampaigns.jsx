import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Loader2, Play, Pause, Trash2, Mail, Megaphone, Edit, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import CampaignBuilder from './CampaignBuilder';

const STATUS_LABELS = {
  active: { label: 'פעיל', variant: 'default', className: 'bg-green-100 text-green-700' },
  paused: { label: 'מושהה', variant: 'secondary', className: 'bg-amber-100 text-amber-700' },
  completed: { label: 'הושלם', variant: 'secondary', className: 'bg-slate-100 text-slate-600' },
  draft: { label: 'טיוטה', variant: 'secondary', className: 'bg-slate-100 text-slate-500' },
};

export default function AdminEmailCampaigns() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingCampaign, setEditingCampaign] = useState(null);

  const loadCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const list = await base44.entities.EmailCampaign.list('-created_date', 50);
      setCampaigns(list);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadCampaigns(); }, [loadCampaigns]);

  const handleToggleStatus = async (campaign) => {
    const newStatus = campaign.status === 'active' ? 'paused' : 'active';
    await base44.entities.EmailCampaign.update(campaign.id, { status: newStatus });
    loadCampaigns();
  };

  const handleDelete = async (campaign) => {
    if (!confirm(`למחוק את הקמפיין "${campaign.campaign_name}"?`)) return;
    await base44.entities.EmailCampaign.delete(campaign.id);
    loadCampaigns();
  };

  const handleDuplicate = async (campaign) => {
    await base44.entities.EmailCampaign.create({
      campaign_name: `${campaign.campaign_name} (העתק)`,
      subject: campaign.subject,
      body_html: campaign.body_html,
      is_raw_html: campaign.is_raw_html || false,
      target_type: campaign.target_type || 'conditions',
      manual_business_ids: campaign.manual_business_ids || [],
      conditions: campaign.conditions,
      status: 'draft',
      total_recipients: campaign.total_recipients || 0,
      sent_count: 0,
      per_day: campaign.per_day || 50,
      send_days: campaign.send_days || [0, 1, 2, 3, 4],
      send_time: campaign.send_time || '07:00',
      sent_business_ids: [],
      from_name: campaign.from_name || 'פרסום המונים',
      reply_to: campaign.reply_to || null,
    });
    loadCampaigns();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-teal-100 text-teal-600 rounded-xl flex items-center justify-center">
          <Megaphone className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">קמפייני מיילים לעסקים</h2>
          <p className="text-sm text-slate-500">צור ונהל קמפיינים עם סינון חכם, שדות דינמיים והגבלת שליחה יומית</p>
        </div>
      </div>

      {campaigns.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-700">קמפיינים קיימים</h3>
          {campaigns.map((c) => {
            const st = STATUS_LABELS[c.status] || STATUS_LABELS.draft;
            const pct = c.total_recipients > 0 ? Math.round((c.sent_count / c.total_recipients) * 100) : 0;
            return (
              <div key={c.id} className="border border-slate-100 rounded-lg p-3">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Mail className="w-4 h-4 text-slate-400 flex-shrink-0" />
                    <span className="font-medium text-sm text-slate-800 truncate">{c.campaign_name}</span>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${st.className}`}>{st.label}</span>
                </div>
                <div className="mb-2">
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>{c.sent_count} / {c.total_recipients} נשלחו</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-teal-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">{c.per_day} מיילים/יום · {c.send_time || '07:00'}</span>
                  <div className="flex gap-1">
                    {c.status !== 'completed' && (
                      <Button size="sm" variant="ghost" onClick={() => handleToggleStatus(c)} className="h-7 text-xs">
                        {c.status === 'active' ? <><Pause className="w-3 h-3 ml-1" />השהה</> : <><Play className="w-3 h-3 ml-1" />הפעל</>}
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => { setEditingCampaign(c); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="h-7 text-xs" title="עריכה">
                      <Edit className="w-3 h-3" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDuplicate(c)} className="h-7 text-xs" title="שכפל כטיוטה">
                      <Copy className="w-3 h-3" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(c)} className="h-7 text-xs text-red-500 hover:bg-red-50">
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 text-slate-300 animate-spin" /></div>
      ) : (
        <CampaignBuilder onCreated={() => { loadCampaigns(); setEditingCampaign(null); }} editCampaign={editingCampaign} />
      )}
    </div>
  );
}