// חלוקת בעלי עסקים בין מספר Gmail Connectors (OAuth Clients) — עד 98 משתמשים לכל Connector.

export const GROUP_SIZE = 98;

export const GMAIL_CONNECTORS = [
    { id: '69dba29beaf889e2fca44c19', name: 'שליחת מיילים פרסומיים או להמלצה' },
    { id: '6a7112ab2d7320cb83ce1762', name: 'שליחת מיילים פרסומיים או להמלצה 2' },
    { id: '6a7121fe8a8e12b6a625678a', name: 'שליחת מיילים פרסומיים או להמלצה 3' },
    { id: '6a29bb646d3ed544b57b232a', name: 'שליחת גוגל שיטס יד שניה' },
];

/** Connectors נוספים שהמנהל הוסיף דרך הממשק (נשמרים ב-SystemSetting) */
export const EXTRA_CONNECTORS_KEY = 'extra_gmail_connectors';

export async function getAllConnectors(base44: any) {
    const settings = await base44.asServiceRole.entities.SystemSetting.filter({ key: EXTRA_CONNECTORS_KEY });
    let extra: any[] = [];
    try { extra = JSON.parse(settings[0]?.value || '[]'); } catch { extra = []; }
    const merged = [...GMAIL_CONNECTORS];
    for (const c of extra) {
        if (c?.id && !merged.some((m) => m.id === c.id)) merged.push({ id: c.id, name: c.name || c.id });
    }
    return merged;
}

export const DEFAULT_CONNECTOR_ID = GMAIL_CONNECTORS[0].id;

/** מחזיר את מספר הקבוצה של המשתמש — משייך אוטומטית לקבוצה הפנויה האחרונה אם עדיין לא שויך */
export async function getOrCreateGroupIndex(base44: any, email: string): Promise<number> {
    const existing = await base44.asServiceRole.entities.GmailConnectorAssignment.filter({ owner_email: email });
    if (existing.length > 0) return existing[0].group_index || 0;

    const all = await base44.asServiceRole.entities.GmailConnectorAssignment.list('-group_index', 5000);
    const maxIdx = all.length ? Math.max(...all.map((a: any) => a.group_index || 0)) : 0;
    const countInMax = all.filter((a: any) => (a.group_index || 0) === maxIdx).length;
    const groupIndex = countInMax >= GROUP_SIZE ? maxIdx + 1 : maxIdx;

    await base44.asServiceRole.entities.GmailConnectorAssignment.create({ owner_email: email, group_index: groupIndex });
    return groupIndex;
}

/** מחזיר את מזהה ה-Connector שאליו משויכת הקבוצה */
export async function getConnectorIdForGroup(base44: any, groupIndex: number): Promise<string> {
    const groups = await base44.asServiceRole.entities.GmailConnectorGroup.filter({ group_index: groupIndex });
    return groups[0]?.connector_id || GMAIL_CONNECTORS[groupIndex]?.id || DEFAULT_CONNECTOR_ID;
}

/** מחזיר את ה-Connector המתאים למשתמש (משייך אוטומטית אם צריך) */
export async function resolveConnectorIdForUser(base44: any, email: string): Promise<string> {
    if (!email) return DEFAULT_CONNECTOR_ID;
    const groupIndex = await getOrCreateGroupIndex(base44, email);
    return await getConnectorIdForGroup(base44, groupIndex);
}