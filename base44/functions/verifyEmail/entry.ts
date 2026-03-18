Deno.serve(async (req) => {
    try {
        const { email } = await req.json();

        if (!email) {
            return Response.json({ error: 'Email is required' }, { status: 400 });
        }

        const apiKey = Deno.env.get("QUICKEMAILVERIFICATION_API_KEY");
        if (!apiKey) {
            return Response.json({ error: 'API key not configured' }, { status: 500 });
        }

        const response = await fetch(
            `https://api.quickemailverification.com/v1/verify?email=${encodeURIComponent(email)}&apikey=${apiKey}`,
            { method: 'GET' }
        );

        if (!response.ok) {
            return Response.json({ error: 'Verification service error' }, { status: 500 });
        }

        const result = await response.json();

        // result.result can be: "valid", "invalid", "unknown", "accept_all", "disposable"
        const isValid = result.result === 'valid' || result.result === 'accept_all';

        return Response.json({
            success: true,
            email: email,
            status: result.result,
            isValid: isValid
        });

    } catch (error) {
        console.error('Email verification error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});