import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const { token, email } = await req.json();

        if (!token || !email) {
            return Response.json({ error: 'Missing token or email' }, { status: 400 });
        }

        const subscribers = await base44.asServiceRole.entities.NewsletterSubscriber.filter({
            email,
            subscription_type: 'email',
            verification_token: token,
        });

        if (!subscribers || subscribers.length === 0) {
            return Response.json({ error: 'Token not found' }, { status: 404 });
        }

        const subscriber = subscribers[0];

        // בדוק תוקף
        if (subscriber.verification_expires) {
            const expiryDate = new Date(subscriber.verification_expires);
            if (expiryDate < new Date()) {
                return Response.json({ error: 'Token expired' });
            }
        }

        // אמת
        await base44.asServiceRole.entities.NewsletterSubscriber.update(subscriber.id, {
            is_verified: true,
            is_active: true,
            verification_token: null,
            verification_expires: null,
        });

        return Response.json({ success: true });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});