// מודול משותף לבדיקות הרשאה בפונקציות backend.
// מבחין בין משתמש מחובר (app user) לבין זהות שירות פנימית (workflows / קריאות בין פונקציות דרך asServiceRole).

export async function getAuthedCaller(base44: any): Promise<any> {
    try {
        return await base44.auth.me();
    } catch (e) {
        return null;
    }
}

/** זהות שירות פנימית — נוצרת על ידי הפלטפורמה בקריאות פנימיות (workflows / asServiceRole.functions.invoke). */
export function isServiceIdentity(user: any): boolean {
    if (!user) return false;
    return String(user.id || '').startsWith('service_') || String(user.email || '').endsWith('@no-reply.base44.com');
}

export function isAdmin(user: any): boolean {
    return Boolean(user && user.role === 'admin');
}

/** מחזיר true רק אם הקריאה הגיעה ממנהל מחובר או מזהות שירות פנימית. */
export async function isAdminOrService(base44: any): Promise<boolean> {
    const user = await getAuthedCaller(base44);
    return isAdmin(user) || isServiceIdentity(user);
}