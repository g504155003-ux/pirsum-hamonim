Deno.serve(async (req) => {
    try {
        const { email } = await req.json();

        if (!email) {
            return Response.json({ error: 'Email is required' }, { status: 400 });
        }

        const apiKey = Deno.env.get("MYEMAILVERIFIER_API_KEY");
        if (!apiKey) {
            return Response.json({ error: 'API key not configured' }, { status: 500 });
        }

        const response = await fetch(
            `https://client.myemailverifier.com/verifier/validate_single/${encodeURIComponent(email)}/${apiKey}`,
            { method: 'GET' }
        );

        if (!response.ok) {
            return Response.json({ error: 'Verification service error' }, { status: 500 });
        }

        const result = await response.json();
        
        // Status can be "Valid", "Invalid", or "Unknown"
        const isValid = result.Status === 'Valid';

        return Response.json({
            success: true,
            email: email,
            status: result.Status,
            isValid: isValid
        });

    } catch (error) {
        console.error('Email verification error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});