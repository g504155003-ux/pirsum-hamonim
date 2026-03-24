import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);

        const { token, businessId } = await req.json();

        if (!token || !businessId) {
            return Response.json({ error: 'Missing token or businessId' }, { status: 400 });
        }

        const business = await base44.asServiceRole.entities.Business.filter({ id: businessId });
        
        if (!business || business.length === 0) {
            return Response.json({ error: 'Business not found' }, { status: 404 });
        }

        const biz = business[0];

        if (biz.email_verification_token !== token) {
            return Response.json({ success: false, error: 'Invalid token' }, { status: 400 });
        }

        if (biz.email_verified) {
            return Response.json({ success: true, alreadyVerified: true });
        }

        const expires = new Date(biz.email_verification_expires);
        if (expires < new Date()) {
            return Response.json({ success: false, error: 'Token expired' }, { status: 400 });
        }

        // סימון המייל כמאומת
        await base44.asServiceRole.entities.Business.update(businessId, {
            email_verified: true,
            email_verification_token: null,
            email_verification_expires: null
        });

        return Response.json({ success: true });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});