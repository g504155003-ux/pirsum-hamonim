import { createClientFromRequest } from 'npm:@base44/sdk@0.8.21';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { sum } = await req.json();

        if (!sum || sum <= 0) {
            return Response.json({ error: 'Invalid sum' }, { status: 400 });
        }

        const supplier = Deno.env.get('TRANZILA_SUPPLIER');
        const TranzilaPW = Deno.env.get('TRANZILA_PASSWORD');

        if (!supplier || !TranzilaPW) {
            console.error("Missing Tranzila credentials in environment variables.");
            return Response.json({ error: 'Server configuration error: Missing Tranzila credentials' }, { status: 500 });
        }

        const handshakeUrl = `https://api.tranzila.com/v1/handshake/create?supplier=${supplier}&sum=${sum}&TranzilaPW=${TranzilaPW}`;

        const response = await fetch(handshakeUrl);
        const data = await response.text();

        const thtkPrefix = "thtk=";
        let thtk = data.trim();
        if (thtk.startsWith(thtkPrefix)) {
            thtk = thtk.substring(thtkPrefix.length);
        }

        if (!thtk || thtk.length < 5) {
            console.error("Invalid handshake response from Tranzila:", data);
            return Response.json({ error: 'Failed to create handshake token', raw: data }, { status: 500 });
        }

        return Response.json({ thtk, supplier, sum });

    } catch (error) {
        console.error('Tranzila handshake error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});