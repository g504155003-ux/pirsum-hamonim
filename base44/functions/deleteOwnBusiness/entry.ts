import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { businessId } = await req.json();
        if (!businessId) {
            return Response.json({ error: 'businessId is required' }, { status: 400 });
        }

        // אימות בעלות: מנהל יכול למחוק כל עסק; משתמש רגיל רק עסק שיצר
        const business = await base44.asServiceRole.entities.Business.get(businessId);
        if (!business) {
            return Response.json({ error: 'Business not found' }, { status: 404 });
        }

        const isAdmin = user.role === 'admin';
        const isOwner = business.created_by === user.email || business.owner_email === user.email;

        if (!isAdmin && !isOwner) {
            return Response.json({ error: 'Forbidden — you are not the owner of this business' }, { status: 403 });
        }

        await base44.asServiceRole.entities.Business.delete(businessId);

        return Response.json({ success: true });
    } catch (error) {
        console.error('deleteOwnBusiness error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});