import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { updateBusinessRecipients } from '@/functions/updateBusinessRecipients';
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, Mail, Sparkles } from 'lucide-react';
import EmailVerifyWait from './business-setup/EmailVerifyWait';
import PromotionSender from './PromotionSender';
import PlanSelectionStep from './PlanSelectionStep';
import TranzilaPayment from './TranzilaPayment';
import HelpRequestDialog from './HelpRequestDialog';
import PartA from './business-setup/v2/PartA';
import PartB from './business-setup/v2/PartB';
import { Shell, DealStep, Celebrate } from './business-setup/v2/Steps';
import { Strip, scrollToForm } from './business-setup/v2/kit';
import { fromBusiness } from './business-setup/v2/model';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { sendVerificationEmail } from '@/functions/sendVerificationEmail';
import { submitFreePlanBusiness } from '@/functions/submitFreePlanBusiness';
import { getAdminNotificationEmails } from '@/lib/adminRecipients';
import { recordOwnerIdentity } from '@/functions/recordOwnerIdentity';

// Add-a-business flow, v2 (spec: pirsum-hamonim/docs/business-setup-v2.md, variant C + the 14.12.2026 order):
// part A (3 screens, the draft is saved on every step) → deal (optional) → plan & send → payment or
// recipients if needed → email verification (only if not verified) → "הידד" → part B (landing page, optional).
// The business is sent for approval only from the plan screen. Editing an existing business still uses BusinessSetup.

// שמירת מזהה עסק ב-localStorage לזיהוי בעל עסק בצפיות
const saveOwnerBusinessToStorage = (businessId) => {
    try {
        const stored = JSON.parse(localStorage.getItem('owned_business_ids') || '[]');
        if (!stored.includes(businessId)) {
            stored.push(businessId);
            localStorage.setItem('owned_business_ids', JSON.stringify(stored));
        }
    } catch (_) {}
};

// שליחת fingerprint + IP לשרת לזיהוי בעתיד
const registerOwnerIdentity = async (businessId) => {
    try {
        const FingerprintJS = await import('@fingerprintjs/fingerprintjs');
        const fp = await FingerprintJS.load();
        const result = await fp.get();
        await recordOwnerIdentity({ businessId, fingerprint: result.visitorId });
    } catch (_) {
        try { await recordOwnerIdentity({ businessId, fingerprint: null }); } catch (_) {}
    }
};

const MINIMUM_RECIPIENTS = 7;

// where the owner is in the flow, per draft: { stage, aStep, kind, extra, consent }
const v2Key = (id) => `businessSetupV2:${id}`;
const readV2 = (id) => { try { return JSON.parse(localStorage.getItem(v2Key(id)) || 'null') || {}; } catch { return {}; } };
const writeV2 = (id, patch) => { if (!id) return; try { localStorage.setItem(v2Key(id), JSON.stringify({ ...readV2(id), ...patch })); } catch (_) {} };

// what was typed and not saved yet (a refresh, a closed tab): per user, used only if it is newer than the saved draft
const liveKey = (user) => `businessSetupV2:live:${user?.id || user?.email || ''}`;
const serverTime = (iso) => (iso ? new Date(/Z|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`).getTime() : 0);
const readLive = (user, draft) => {
    try {
        const s = JSON.parse(localStorage.getItem(liveKey(user)) || 'null');
        if (!s?.form || (s.id || null) !== (draft?.id || null) || Date.now() - s.at > 30 * 864e5) return null;
        return s.at > serverTime(draft?.updated_date) ? s : null;
    } catch { return null; }
};
const writeLive = (user, data) => { try { localStorage.setItem(liveKey(user), JSON.stringify({ ...data, at: Date.now() })); } catch (_) {} };
const clearLive = (user) => { try { localStorage.removeItem(liveKey(user)); } catch (_) {} };

const notifyAdmins = async (subject, html, from_name = 'מערכת מ׳חדש - התראה אוטומטית') => {
    const admins = await getAdminNotificationEmails();
    for (const to of admins) {
        await sendEmailViaResend({ to, subject, html, raw_html: true, from_name }).catch((err) => console.error(`Failed to notify ${to}:`, err));
    }
};
const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const draftMail = (b, title, where) => `<div dir="rtl">
    <h3>${title}</h3>
    <p><strong>שם העסק:</strong> ${esc(b.name)}</p>
    <p><strong>בעל העסק:</strong> ${esc(b.created_by || b.owner_email)}</p>
    <p><strong>תיאור:</strong> ${esc(b.description || 'לא הוזן')}</p>
    <p><strong>מיקומים:</strong> ${esc(b.locations?.length ? b.locations.join(', ') : 'לא הוזנו')}</p>
    <p><strong>קטגוריות:</strong> ${esc(b.categories?.length ? b.categories.join(', ') : 'לא הוזנו')}</p>
    <h4 style="color: #f59e0b; margin-top: 20px;">📍 איפה המשתמש עצר:</h4>
    <p style="font-size: 16px; font-weight: bold; color: #f59e0b;">${where}</p>
    <p style="margin-top: 20px; color: #666;">המערכת שומרת את ההתקדמות, והמשתמש יכול להמשיך בכל עת.</p>
</div>`;

const URL_STEPS = { 2: 'plan', 3: 'community', 4: 'pay' };

export default function NewBusinessWizard({ user, onSave, onCancel, existingDraft = null, paymentEnabled = false, freeWithoutEmailsEnabled = false, initialStep = null }) {
    const resume = () => {
        const d = existingDraft;
        if (initialStep && URL_STEPS[initialStep] && d?.id) return { stage: URL_STEPS[initialStep], aStep: 3 };
        if (!d?.id || !d.name) return { stage: 'a', aStep: 1 };
        if (d.payment_plan === 'premium' && d.payment_status !== 'paid') return { stage: 'pay', aStep: 3 };
        const credits = d.current_month_recipients_count || 0;
        if (!freeWithoutEmailsEnabled && credits > 0 && credits < MINIMUM_RECIPIENTS) return { stage: 'community', aStep: 3 };
        const s = readV2(d.id);
        if (['a', 'deal', 'plan'].includes(s.stage)) return { stage: s.stage, aStep: s.aStep || 1 };
        return { stage: 'a', aStep: s.aStep || 1 };
    };
    const [start] = useState(resume);
    const [stage, setStageRaw] = useState(start.stage);
    const [aStep, setAStepRaw] = useState(start.aStep);
    const [businessData, setBusinessData] = useState(existingDraft || null);
    const [live] = useState(() => readLive(user, existingDraft));
    const [form, setForm] = useState(() => ({ ...fromBusiness(existingDraft, existingDraft?.id ? readV2(existingDraft.id) : {}), ...(live?.form || {}) }));
    const [consent, setConsentRaw] = useState(() => !!(live?.consent ?? (existingDraft?.id && readV2(existingDraft.id).consent)));
    const [initialBanner, setInitialBanner] = useState('none');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [couponApplied, setCouponApplied] = useState(false);
    const [isSendingVerification, setIsSendingVerification] = useState(false);
    const [showHelpRequest, setShowHelpRequest] = useState(false);
    const pollingIntervalRef = useRef(null);
    const id = businessData?.id || existingDraft?.id || null;

    const setStage = (s) => { setStageRaw(s); setError(''); if (['a', 'deal', 'plan'].includes(s)) writeV2(id, { stage: s }); };
    const setAStep = (n) => { setAStepRaw(n); writeV2(id, { aStep: n, stage: 'a' }); };
    const setConsent = (v) => { setConsentRaw(v); writeV2(id, { consent: v }); };

    // the 3-way business kind and the "ships / home visits" toggle are not fields of their own: keep them per draft
    useEffect(() => { writeV2(id, { kind: form.kind, extra: form.extra }); }, [id, form.kind, form.extra]);

    // every "המשך" / "חזרה" opens at the form, not at the top of the dashboard
    const firstScreen = useRef(true);
    useEffect(() => {
        if (firstScreen.current) { firstScreen.current = false; return; }
        scrollToForm();
    }, [stage, aStep]);

    // keep what is typed, on every change
    const untouched = useRef(form);
    useEffect(() => {
        if (stage !== 'a' || (form === untouched.current && !consent)) return undefined;
        const t = setTimeout(() => writeLive(user, { id, form, consent }), 250);
        return () => clearTimeout(t);
    }, [stage, id, form, consent]);

    // ---------- part A ----------

    const checkName = async (name) => {
        const n = name.trim();
        try {
            const same = await base44.entities.Business.filter({ name: n });
            if ((same || []).some((b) => b.id !== id && !b.is_draft)) return 'כבר יש באתר עסק בשם הזה. אפשר להוסיף לשם עיר או תחום כדי להבדיל.';
        } catch (_) {}
        return null;
    };

    const stepDone = async (n, payload) => {
        let saved;
        if (!id) {
            saved = await base44.entities.Business.create({
                ...payload,
                owner_email: user.email,
                is_active: false,
                is_draft: true,
                current_month_recipients_count: 0,
                total_recipients_sent: 0,
                recipients_history: [],
                pending_recipients_to_send: [],
            });
            writeV2(saved.id, { stage: 'a', aStep: 2, kind: form.kind, extra: form.extra, consent });
            notifyAdmins(`🆕 משתמש חדש התחיל רישום עסק: ${saved.name}`, draftMail(saved, 'משתמש חדש התחיל לרשום עסק', 'מילא את שלב 1 (העסק) בטופס החדש, וטרם שלח לאישור'));
            // older automatic drafts of this owner go away (one draft at a time, as before)
            try {
                const drafts = await base44.entities.Business.filter({ is_draft: true, owner_email: user.email });
                for (const d of drafts) if (d.id !== saved.id) await base44.entities.Business.delete(d.id).catch(() => {});
            } catch (_) {}
            saveOwnerBusinessToStorage(saved.id);
            registerOwnerIdentity(saved.id);
        } else {
            saved = await base44.entities.Business.update(id, { ...payload, is_draft: true });
            if (n === 1 && existingDraft?.id === id && !(saved.current_month_recipients_count > 0)) {
                notifyAdmins(`✏️ משתמש עדכן עסק בטיוטה: ${saved.name}`, draftMail(saved, 'משתמש חזר לעסק שבטיוטה', 'חזר לטופס ועדכן את שלב 1, וטרם שלח לאישור'));
            }
        }
        setBusinessData(saved);
        if (n === 3) { writeV2(saved.id, { stage: 'deal' }); setStageRaw('deal'); }
    };

    const exitDraft = () => (id ? onSave(businessData) : onCancel ? onCancel() : onSave(null));

    // ---------- sending ----------

    const afterSent = async (b) => {
        writeV2(b.id, { stage: 'sent' });
        clearLive(user);
        if (b.email_verified) { setStage('celebrate'); return; }
        setIsSendingVerification(true);
        try {
            await sendVerificationEmail({ businessId: b.id, businessName: b.name, email: user.email });
            setStage('verify');
        } catch (e) {
            console.error('Failed to send verification email:', e);
            setStage('celebrate');
        } finally {
            setIsSendingVerification(false);
        }
    };

    // free plan without recipient emails: the backend marks the business as sent (RLS blocks these fields for owners)
    const handleFreeNoEmailsSubmit = async () => {
        if (!id) return;
        setBusy(true);
        setError('');
        try {
            const response = await submitFreePlanBusiness({ businessId: id });
            const updated = response?.data || response;
            if (!updated || updated.error) throw new Error(updated?.error || 'Failed to submit free plan');
            setBusinessData(updated);
            notifyAdmins(`🎁 עסק חדש (פרסום חינמי 3 חודשים) ממתין לאישור: ${updated.name}`, `<div dir="rtl">
                <h3>עסק חדש במסלול פרסום חינמי ל-3 חודשים</h3>
                <p><strong>שם העסק:</strong> ${esc(updated.name)}</p>
                <p><strong>בעל העסק:</strong> ${esc(updated.created_by)}</p>
                <p style="color: #059669; font-weight: bold;">✅ העסק סומן עם 21 נמענים וירטואליים (3 חודשי פרסום) ומוכן לאישור.</p>
            </div>`, 'מערכת מ׳חדש');
            await afterSent(updated);
        } catch (err) {
            console.error('Failed to submit free plan:', err);
            setError('השליחה לאישור לא הצליחה. נסו שוב בעוד רגע.');
        } finally {
            setBusy(false);
        }
    };

    const handlePromotionSuccess = async (recipients, history, credits, invalidEmails = []) => {
        if (!id) { setError('שגיאה: לא נמצא מזהה עסק.'); return; }
        setError('');
        try {
            const updatedBusiness = {
                ...businessData,
                current_month_recipients_count: credits,
                pending_recipients_to_send: recipients,
                invalid_emails_history: invalidEmails,
                recipients_history: history,
            };
            if (couponApplied) {
                await updateBusinessRecipients({
                    businessId: id,
                    updateData: {
                        saved_recipients_for_next_month: (businessData.saved_recipients_for_next_month || 0) + 14,
                        coupon_code_used: 'WELCOME2',
                    },
                });
                updatedBusiness.saved_recipients_for_next_month = (businessData.saved_recipients_for_next_month || 0) + 14;
            }
            setBusinessData(updatedBusiness);

            if (credits >= MINIMUM_RECIPIENTS) {
                await base44.entities.Business.update(id, { is_draft: false }).catch(() => {});
                notifyAdmins('עסק חדש מחכה לאישור: מ׳חדש', `<div dir="rtl">
                    <h3>עסק חדש נרשם וממתין לאישורך</h3>
                    <p><strong>שם העסק:</strong> ${esc(updatedBusiness.name)}</p>
                    <p><strong>בעל העסק:</strong> ${esc(updatedBusiness.created_by)}</p>
                    <p><strong>נקודות זיכוי:</strong> ${credits}</p>
                    <p><strong>מספר מיילים ממתינים לשליחה:</strong> ${recipients.length}</p>
                    <p style="color: #f59e0b; font-weight: bold;">⚠️ המיילים הפרסומיים יישלחו אוטומטית רק לאחר שתאשר את העסק!</p>
                    <p>אנא היכנס לעמוד הניהול כדי לאשר אותו.</p>
                </div>`, 'מערכת מ׳חדש');
                await afterSent({ ...updatedBusiness, is_draft: false });
            } else {
                notifyAdmins(`⏸️ משתמש התקדם ברישום עסק: ${updatedBusiness.name}`, draftMail(updatedBusiness, 'משתמש התקדם ברישום עסק אך עדיין לא השלים', `השלים חלק מהנמענים (${credits}/${MINIMUM_RECIPIENTS}) ועצר באמצע`));
            }
        } catch (err) {
            setError('שגיאה בשמירת הנמענים. אנא נסה שוב.');
            console.error(err);
        }
    };

    // verification after sending: poll every 3 seconds, move on by itself
    useEffect(() => {
        if (stage === 'verify' && id) {
            pollingIntervalRef.current = setInterval(async () => {
                const results = await base44.entities.Business.filter({ id }).catch(() => []);
                if (results?.[0]?.email_verified) {
                    clearInterval(pollingIntervalRef.current);
                    setBusinessData(results[0]);
                    setStage('celebrate');
                }
            }, 3000);
        }
        return () => clearInterval(pollingIntervalRef.current);
    }, [stage, id]);

    // ---------- part B ----------

    const savePage = async (patch) => {
        const res = await base44.functions.invoke('updateOwnBusiness', { businessId: id, data: patch });
        const updated = res?.data;
        if (!updated || updated.error) throw new Error(updated?.error || 'save failed');
        setBusinessData(updated);
        return updated;
    };

    // ---------- render ----------

    const frame = (children) => (
        <>
            <HelpRequestDialog open={showHelpRequest} onOpenChange={setShowHelpRequest} user={user} />
            <div className="mb-12 rounded-3xl border border-slate-100 bg-white px-4 py-5 shadow-sm sm:px-8 sm:py-7 max-sm:rounded-none max-sm:border-0 max-sm:px-0 max-sm:shadow-none">
                {children}
            </div>
        </>
    );

    if (stage === 'a') {
        return frame(
            <PartA form={form} setForm={setForm} step={aStep} setStep={setAStep} consent={consent} setConsent={setConsent}
                onStepDone={stepDone} onCheckName={checkName} draftId={id}
                onExit={id || onCancel ? exitDraft : null} />
        );
    }

    if (stage === 'deal' && businessData) {
        return frame(
            <DealStep business={businessData} onExit={exitDraft} onBack={() => { setStage('a'); setAStepRaw(3); }}
                onNext={() => setStage('plan')} onSkip={() => setStage('plan')} />
        );
    }

    if (stage === 'plan') {
        return frame(
            <Shell line="כל הפרטים מולאו" onExit={exitDraft} wide>
                <Strip tone="yellow" icon={Sparkles} title="כמעט שם" className="mx-auto mb-2 max-w-[940px]">כל הפרטים נשמרו. בוחרים מסלול, ושולחים את העסק לאישור.</Strip>
                {busy || isSendingVerification ? (
                    <div className="flex h-60 flex-col items-center justify-center">
                        <Loader2 className="h-12 w-12 animate-spin text-[var(--ds-blue)]" />
                        <p className="mt-4 text-lg font-semibold text-[var(--ds-blue)]">שולחים את העסק לאישור…</p>
                    </div>
                ) : (
                    <PlanSelectionStep
                        paymentEnabled={paymentEnabled}
                        freeWithoutEmails={freeWithoutEmailsEnabled}
                        labels={{
                            title: 'בוחרים מסלול ושולחים לאישור',
                            free: 'שליחה לאישור בחינם',
                            premium: 'פרמיום ושליחה',
                            back: 'חזרה למבצע',
                            note: 'בפרמיום עוברים קודם לתשלום, ואז העסק נשלח לאישור. אחרי השליחה נבקש לאמת את כתובת המייל.',
                        }}
                        onSelectPlan={(plan, opts) => {
                            if (plan === 'community') {
                                if (freeWithoutEmailsEnabled) handleFreeNoEmailsSubmit();
                                else setStage('community');
                            } else if (plan === 'premium') {
                                setInitialBanner(opts?.banner || 'none');
                                setStage('pay');
                            }
                        }}
                        onBack={() => setStage('deal')}
                    />
                )}
                {error && <Strip tone="orange" className="mx-auto mt-4 max-w-[940px]">{error}</Strip>}
            </Shell>
        );
    }

    if (stage === 'pay' && businessData) {
        const paid = businessData.payment_status === 'paid';
        return frame(
            <Shell line="תשלום ושליחה" done={false} onExit={paid ? null : exitDraft} wide>
                {!paid && (
                    <button type="button" onClick={() => setStage('plan')} className="mb-4 inline-flex items-center gap-1.5 text-[14px] font-bold text-[var(--ds-ink-muted)] hover:text-[var(--ds-blue)]">
                        <ArrowRight className="h-4 w-4" />חזרה לבחירת מסלול
                    </button>
                )}
                <div className="mb-6">
                    <h3 className="mb-1 text-[24px] font-black text-[var(--ds-blue)]">תשלום · מסלול פרמיום</h3>
                    <p className="text-[14.5px] text-[var(--ds-ink-muted)]">אחרי התשלום העסק נשלח לאישור המנהל, ואחרי האישור הוא מוצג לתקופה ששולמה.</p>
                </div>
                <TranzilaPayment
                    business={businessData}
                    user={user}
                    initialBanner={initialBanner}
                    onPaymentComplete={async ({ months, price, bannerType, bannerPrice }) => {
                        const today = new Date().toISOString().split('T')[0];
                        const currentMonth = today.substring(0, 7);
                        const virtualRecipients = Array.from({ length: 14 }, (_, i) => ({
                            email: `premium-virtual-${Date.now()}-${i}@system`,
                            sent_date: today,
                            month: currentMonth,
                            type: 'promotion',
                        }));
                        const updatedB = await base44.entities.Business.update(id, {
                            payment_plan: 'premium',
                            payment_months: months,
                            payment_amount: price,
                            payment_date: new Date().toISOString(),
                            payment_status: 'paid',
                            is_active: false,
                            is_draft: false,
                            current_month_recipients_count: 14,
                            current_month_start_date: today,
                            recipients_history: [...(businessData.recipients_history || []), ...virtualRecipients],
                            total_recipients_sent: 14,
                            banner_type: bannerType || 'none',
                            banner_price_paid: bannerPrice || 0,
                        });
                        setBusinessData(updatedB);
                    }}
                    onCancel={() => setStage('plan')}
                />
                {paid && (
                    <div className="mt-6 flex justify-center">
                        <button type="button" disabled={isSendingVerification} onClick={() => afterSent(businessData)} className="ds-btn-clouds inline-flex h-[52px] items-center gap-2.5 rounded-full bg-[var(--ds-blue)] px-8 text-[16px] font-black text-white disabled:opacity-60">
                            {isSendingVerification && <Loader2 className="h-4 w-4 animate-spin" />}המשך<ArrowLeft className="h-4 w-4" />
                        </button>
                    </div>
                )}
            </Shell>
        );
    }

    if (stage === 'community' && businessData) {
        return frame(
            <Shell line="שליחת הזמנות" done={false} onExit={exitDraft} wide>
                <button type="button" onClick={() => setStage('plan')} className="mb-4 inline-flex items-center gap-1.5 text-[14px] font-bold text-[var(--ds-ink-muted)] hover:text-[var(--ds-blue)]">
                    <ArrowRight className="h-4 w-4" />חזרה לבחירת מסלול
                </button>
                <Strip tone="blue" icon={Mail} title={`מזמינים ${MINIMUM_RECIPIENTS} אנשים מהסביבה שלכם`} className="mb-6">
                    המיילים לא נשלחים עכשיו. הם יוצאים אוטומטית רק אחרי שהמנהל יאשר את העסק. שולחים רק למי שמכיר אתכם ומסכים לקבל (חברים, משפחה, לקוחות קיימים), לא לרשימות תפוצה.
                </Strip>
                <PromotionSender user={user} business={businessData} onPromotionSuccess={handlePromotionSuccess} isNewBusiness onCouponApplied={setCouponApplied} />
                {isSendingVerification && <p className="mt-4 flex items-center gap-2 text-[14px] text-[var(--ds-blue)]"><Loader2 className="h-4 w-4 animate-spin" />שולחים את העסק לאישור…</p>}
                {error && <Strip tone="orange" className="mt-4">{error}</Strip>}
            </Shell>
        );
    }

    if (stage === 'verify') {
        return frame(
            <Shell line="העסק נשלח · נשאר לאמת את המייל">
                <Strip tone="green" icon={CheckCircle2} title="העסק נשלח לאישור" className="mb-6">נשאר צעד אחד: לאמת את כתובת המייל, כדי שנוכל לעדכן אתכם כשהעסק יאושר.</Strip>
                <EmailVerifyWait
                    email={user?.email || ''}
                    sending={isSendingVerification}
                    onResend={async () => {
                        setIsSendingVerification(true);
                        try {
                            await sendVerificationEmail({ businessId: id, businessName: businessData?.name, email: user.email });
                            return true;
                        } catch (_) {
                            return false;
                        } finally {
                            setIsSendingVerification(false);
                        }
                    }}
                />
                <div className="mt-4 text-center">
                    <button type="button" onClick={() => setStage('celebrate')} className="text-[13px] font-semibold text-[var(--ds-ink-muted)] underline underline-offset-4 hover:text-[var(--ds-blue)]">אאמת אחר כך · להמשיך</button>
                </div>
            </Shell>
        );
    }

    if (stage === 'celebrate' && businessData) {
        return frame(<Celebrate business={businessData} onUpgrade={() => setStage('b')} onFinish={() => onSave(businessData)} />);
    }

    if (stage === 'b' && businessData) {
        return frame(<PartB business={businessData} onSavePage={savePage} onFinish={() => onSave(businessData)} onExit={() => onSave(businessData)} />);
    }

    // a stage that needs the saved draft, before it loaded
    return frame(
        <div className="flex h-60 items-center justify-center"><Loader2 className="h-10 w-10 animate-spin text-[var(--ds-blue)]" /></div>
    );
}
// add-business flow v2 (14.12.2026)
