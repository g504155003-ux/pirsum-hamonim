import { createClientFromRequest } from 'npm:@base44/sdk@0.8.53';
import { SETTING_KEYS, isYomTovTitle } from '../../shared/tzintuk.ts';

const DEFAULT_GEONAMEID = '281184'; // ירושלים

function datePart(v) {
  return String(v || '').slice(0, 10);
}

function addDays(dateStr, delta) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

async function getSetting(service, key) {
  const res = await service.entities.SystemSetting.filter({ key }, { limit: 1 });
  return (res.items || [])[0] || null;
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    const service = base44.asServiceRole;

    // עיר לזמני שבת — מוגדרת על ידי מנהל, ברירת מחדל ירושלים
    const gidRes = await service.entities.SystemSetting.filter({ key: SETTING_KEYS.SHABBAT_GEONAMEID }, { limit: 1 });
    let geonameid = ((gidRes.items || [])[0] || {}).value || null;
    if (!geonameid) {
      const created = await service.entities.SystemSetting.create({
        key: SETTING_KEYS.SHABBAT_GEONAMEID, value: DEFAULT_GEONAMEID,
        description: 'Geonameid של העיר לזמני שבת וחגים (ברירת מחדל: 281184 = ירושלים)',
      });
      geonameid = (created && created.value) || DEFAULT_GEONAMEID;
    }

    const windows = [];
    const issues = [];
    let hebcalOk = true;

    // זמני שבת (הדלקה → הבדלה) — השבת הקרובה; ה-workflow השבועי מרענן מדי שבוע
    const sabbRes = await fetch(`https://www.hebcal.com/shabbat?cfg=json&geonameid=${encodeURIComponent(geonameid)}`, { signal: AbortSignal.timeout(10000) });
    if (sabbRes.ok) {
      const sData = await sabbRes.json();
      const candles = (sData.items || []).find((i) => i.category === 'candles');
      const havdalah = (sData.items || []).find((i) => i.category === 'havdalah');
      if (candles && havdalah && candles.date && havdalah.date) {
        const nowMs = Date.now();
        const startMs = new Date(candles.date).getTime();
        const endMs = new Date(havdalah.date).getTime();
        // להשמיט שבת שכבר עברה
        if (isFinite(startMs) && isFinite(endMs) && endMs > nowMs) {
          windows.push({
            source: 'hebcal', title: 'שבת',
            starts_at: candles.date, ends_at: havdalah.date,
            city: (sData.location && sData.location.title) || null,
          });
        }
      } else {
        issues.push('שבת: זמני הדלקה/הבדלה חסרים');
      }
    } else {
      hebcalOk = false;
      issues.push('שבת: פנייה ל-hebcal נכשלה');
    }

    // חגים — רק ימים האסורים במלאכה (יום טוב בארץ) ולא חנוכה, פורים, ראש חודש או חול המועד.
    // כניסה: זמן הדלקת נרות לפי המיקום; יציאה: צאת כוכבים (42 דקות) לפי המיקום — ללא היסט קבוע.
    const holRes = await fetch(
      `https://www.hebcal.com/hebcal?v=1&cfg=json&year=now&maj=on&min=on&mod=on&nx=on&c=on&lg=he&m=0&s=off&i=on&geo=geonameid&geonameid=${encodeURIComponent(geonameid)}`,
      { signal: AbortSignal.timeout(10000) }
    );
    let candlesByDate = [];
    if (holRes.ok) {
      const hData = await holRes.json();
      const items = hData.items || [];
      const todayDate = new Date().toISOString().slice(0, 10);
      candlesByDate = items
        .filter((i) => i.category === 'candles' && i.date && /^\d{4}-\d{2}-\d{2}/.test(i.date))
        .map((i) => ({ date: datePart(i.date), iso: i.date }))
        .sort((a, b) => a.date.localeCompare(b.date));
      const blocked = items
        .filter((i) => i.category === 'holiday' && i.subcat === 'major' && isYomTovTitle(i.title) && i.date && /^\d{4}-\d{2}-\d{2}/.test(i.date) && datePart(i.date) >= todayDate)
        .map((i) => ({ date: datePart(i.date), title: i.title }))
        .sort((a, b) => a.date.localeCompare(b.date));

      // קיבוץ ימי חג עוקבים לטווח אחד (למשל ראש השנה יומיים)
      const stretches = [];
      for (const h of blocked) {
        const last = stretches[stretches.length - 1];
        if (last && addDays(last.lastDate, 1) === h.date) {
          last.lastDate = h.date;
          last.titles.push(h.title);
        } else {
          stretches.push({ firstDate: h.date, lastDate: h.date, titles: [h.title] });
        }
      }

      // זמני צאת כוכבים לפי מיקום עבור יום היציאה של כל טווח
      const ends = new Map();
      const uniqLastDates = [...new Set(stretches.map((s) => s.lastDate))];
      for (let i = 0; i < uniqLastDates.length; i += 6) {
        const batch = uniqLastDates.slice(i, i + 6);
        const settled = await Promise.allSettled(batch.map(async (d) => {
          const zr = await fetch(`https://www.hebcal.com/zmanim?cfg=json&geonameid=${encodeURIComponent(geonameid)}&date=${d}`, { signal: AbortSignal.timeout(10000) });
          if (!zr.ok) throw new Error(`zmanim HTTP ${zr.status}`);
          const zd = await zr.json();
          const times = (zd && zd.times) || {};
          const endIso = times.tzeit42min || times.tzeit85deg;
          if (!endIso) throw new Error('זמן צאת כוכבים חסר');
          return { d, endIso };
        }));
        for (const s of settled) {
          if (s.status === 'fulfilled') ends.set(s.value.d, s.value.endIso);
          else issues.push(`יציאת חג: ${s.reason && s.reason.message}`);
        }
      }

      for (const st of stretches) {
        // כניסה: הדלקת נרות ערב החג (יום או יומיים לפני יום החג הראשון)
        const minC = addDays(st.firstDate, -2);
        const maxC = addDays(st.firstDate, -1);
        const cands = candlesByDate.filter((c) => c.date >= minC && c.date <= maxC);
        const candle = cands.length ? cands[cands.length - 1] : null;
        const endIso = ends.get(st.lastDate);
        if (!candle || !endIso) {
          issues.push(`${st.titles[0]}: זמני חסימה חסרים`);
          continue;
        }
        const startMs = new Date(candle.iso).getTime();
        const endMs = new Date(endIso).getTime();
        if (!isFinite(startMs) || !isFinite(endMs) || endMs <= startMs) {
          issues.push(`${st.titles[0]}: טווח זמנים לא תקין`);
          continue;
        }
        windows.push({
          source: 'hebcal', title: st.titles.join(' / '),
          starts_at: candle.iso, ends_at: endIso,
          city: null,
        });
      }
    } else {
      hebcalOk = false;
      issues.push('חגים: פנייה ל-hebcal נכשלה');
    }

    const nowISO = new Date().toISOString();
    const complete = hebcalOk && issues.length === 0 && windows.length > 0;

    // רישום מצב הסנכרון — נדרש לשליחת אמת: חלונות חסרים/פגים/חלקיים חוסמים שליחה עם התראה למנהל
    const syncAt = await getSetting(service, SETTING_KEYS.WINDOWS_SYNCED_AT);
    const syncPayload = { value: nowISO, is_enabled: true, description: 'מועד הסנכרון האחרון של חלונות שבת/חגים (ISO)' };
    if (syncAt) await service.entities.SystemSetting.update(syncAt.id, syncPayload);
    else await service.entities.SystemSetting.create({ key: SETTING_KEYS.WINDOWS_SYNCED_AT, ...syncPayload });

    const compSetting = await getSetting(service, SETTING_KEYS.WINDOWS_COMPLETE);
    const compPayload = { is_enabled: complete, description: 'האם סנכרון החלונות האחרון הושלם במלואו (false = סנכרון חלקי/כושל)' };
    if (compSetting) await service.entities.SystemSetting.update(compSetting.id, compPayload);
    else await service.entities.SystemSetting.create({ key: SETTING_KEYS.WINDOWS_COMPLETE, ...compPayload });

    const issuesSetting = await getSetting(service, SETTING_KEYS.WINDOWS_ISSUES);
    const issuesValue = issues.length ? issues.join(' | ') : '';
    if (issuesSetting) await service.entities.SystemSetting.update(issuesSetting.id, { value: issuesValue });
    else await service.entities.SystemSetting.create({ key: SETTING_KEYS.WINDOWS_ISSUES, value: issuesValue, is_enabled: false });

    // החלפת החלונות העתידיים מ-hebcal רק כשהסנכרון שלם — אין להחליף נתונים תקפים בנתונים חלקיים
    let created = 0;
    if (complete) {
      await service.entities.TzintukBlockedWindow.deleteMany({ source: 'hebcal', starts_at: { $gte: nowISO } });
      const createdRes = await service.entities.TzintukBlockedWindow.bulkCreate(windows);
      created = (createdRes && createdRes.length !== undefined) ? createdRes.length : windows.length;
    }

    return Response.json({ success: complete, created, complete, issues, windows });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}