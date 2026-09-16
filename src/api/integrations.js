import { base44 } from './base44Client';

export const Core = base44.integrations.Core;

// העלאת קבצים מותרת מהקליינט.
// פעולות מוגבלות (LLM, שליחת מיילים, יצירת תמונות וכו') הועברו לפונקציות backend ייעודיות.
export const UploadFile = base44.integrations.Core.UploadFile;