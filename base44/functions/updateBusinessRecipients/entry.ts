import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { businessId, updateData } = await req.json();

        if (!businessId || !updateData) {
            return Response.json({ error: 'Missing required parameters' }, { status: 400 });
        }

        // Fetch the business to verify ownership
        const businesses = await base44.asServiceRole.entities.Business.filter({ id: businessId });
        
        if (!businesses || businesses.length === 0) {
            return Response.json({ error: 'Business not found' }, { status: 404 });
        }

        const business = businesses[0];

        // Verify ownership through owner_email
        if (business.owner_email !== user.email && user.role !== 'admin') {
            return Response.json({ error: 'Forbidden: You do not own this business' }, { status: 403 });
        }

        // Update the business with service role privileges
        const updatedBusiness = await base44.asServiceRole.entities.Business.update(businessId, updateData);

        return Response.json({ 
            success: true, 
            business: updatedBusiness 
        });

    } catch (error) {
        console.error('Error updating business recipients:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});