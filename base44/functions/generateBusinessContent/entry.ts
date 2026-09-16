import { createClientFromRequest } from 'npm:@base44/sdk@0.8.3';

export default Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        
        if (!user) {
            return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });
        }

        const { name, base_description, type, keywords } = await req.json(); 

        const prompt = `
            You are a professional Hebrew copywriter for business listings.
            
            Business Name: ${name}
            Context/Keywords: ${base_description || keywords || name}
            
            Task: Write a ${type === 'short' ? 'short, catchy tagline/description (max 2 sentences, ~150 chars)' : 'detailed, persuasive business description (2-3 paragraphs)'} for this business.
            
            Guidelines:
            - Language: Hebrew ONLY.
            - Tone: Professional, inviting, trustworthy, and marketing-oriented.
            - ${type === 'detailed' ? 'Format: Use HTML tags (p, ul, li, strong, br) for structure.' : 'Format: Plain text.'}
            - Emphasize value proposition.
            
            Output ONLY the generated text, no explanations.
        `;

        const response = await base44.asServiceRole.integrations.Core.InvokeLLM({
            prompt: prompt
        });

        let content = response;
        // Cleanup potential markdown code blocks if LLM adds them
        content = content.replace(/^```html/, '').replace(/^```/, '').replace(/```$/, '');

        return new Response(JSON.stringify({ content: content.trim() }), { headers: { "Content-Type": "application/json" } });

    } catch (error) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { "Content-Type": "application/json" } });
    }
});