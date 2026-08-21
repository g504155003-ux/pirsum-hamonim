import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

const CONNECTOR_ID = '6a88048fcc2a2d029def3544';

// קריאת אנשי הקשר השמורים של המשתמש מ-Google People API
async function fetchConnections(accessToken, resourceName, pageToken) {
  const url = new URL(`https://people.googleapis.com/v1/${resourceName}/connections`);
  url.searchParams.set('personFields', 'names,emailAddresses');
  url.searchParams.set('pageSize', '1000');
  if (pageToken) url.searchParams.set('pageToken', pageToken);

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google People API ${res.status}: ${text}`);
  }
  return res.json();
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { accessToken } = await base44.asServiceRole.connectors.getCurrentAppUserConnection(CONNECTOR_ID);

    // אוסף אנשי קשר מ-"connections" (אנשי קשר שמורים) וגם מ-"otherContacts" (אנשים שנשלח אליהם מייל)
    const seen = new Map(); // key: email -> { name, email }
    const resources = ['people/me', 'otherContacts'];
    let totalFound = 0;

    for (const resource of resources) {
      let pageToken = null;
      let pages = 0;
      do {
        const data = await fetchConnections(accessToken, resource, pageToken);
        const connections = data.connections || [];
        for (const person of connections) {
          const emails = person.emailAddresses || [];
          const names = person.names || [];
          const displayName = names.length ? names[0].displayName : '';
          for (const e of emails) {
            const email = (e.value || '').trim().toLowerCase();
            if (!email) continue;
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) continue;
            if (!seen.has(email)) {
              seen.set(email, { name: displayName || '', email });
              totalFound++;
            }
          }
        }
        pageToken = data.nextPageToken || null;
        pages++;
      } while (pageToken && pages < 10); // מגבלת בטיחות — עד 10 עמודים לכל סוג
    }

    return Response.json({ contacts: Array.from(seen.values()), total: totalFound });
  } catch (error) {
    // הודעות שגיאה מובנות כדי שהפרונטאנד יידע להבדיל "לא מחובר" משגיאה אחרת
    const msg = error.message || String(error);
    const isNotConnected = /not connected|no active connection|no connection|connection not found/i.test(msg);
    if (isNotConnected) {
      return Response.json({ error: 'not_connected', details: msg }, { status: 401 });
    }
    return Response.json({ error: msg }, { status: 500 });
  }
}