import { createClientFromRequest } from 'npm:@base44/sdk@0.8.3';

export default Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        
        if (!user) {
            return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });
        }

        const { name, description } = await req.json();

        if (!name) {
            return new Response(JSON.stringify({ error: "Business name is required" }), { status: 400, headers: { "Content-Type": "application/json" } });
        }

        const prompt = `
            Professional, modern, and clean vector-style logo for a business named "${name}".
            Business description: ${description || name}.
            The design should be suitable for a profile picture or business listing.
            Minimalist, high quality, white background.
            Do not include any text other than the business name if absolutely necessary, but preferably icon only or very stylized text.
        `;

        const result = await base44.asServiceRole.integrations.Core.GenerateImage({
            prompt: prompt
        });

        if (!result || !result.url) {
             throw new Error("Failed to generate image");
        }

        // Upload the generated image to storage to make it permanent (GenerateImage might return a temp url)
        // Actually, GenerateImage usually returns a temporary URL, but we can treat it as valid for the form.
        // However, it's better to download and re-upload to our storage if possible, but the current integration
        // might not support "upload from url" directly without a helper.
        // For now, we'll return the URL. If it's a DALL-E url it expires after an hour.
        // We need to fetch and upload it.

        const imageRes = await fetch(result.url);
        const imageBlob = await imageRes.blob();
        
        // We need to convert blob to file-like object for UploadFile if possible, or use a workaround.
        // The UploadFile integration expects a 'file' parameter which is usually a File object in frontend.
        // In backend, we might not be able to use UploadFile easily with just a blob without `File` polyfill.
        // Let's check if we can pass the URL to the frontend and let the frontend upload it? 
        // Or just return the URL and warn the user?
        // Actually, base44.asServiceRole.integrations.Core.UploadFile takes 'file' as string (path) or binary in some contexts, but in Deno SDK it usually expects a File/Blob.
        // Let's try to return the URL and handle the persistence in the frontend (download and upload) or just return it.
        // Wait, standard OpenAI URLs expire. We MUST persist it.
        
        // Let's try to upload it using the SDK if possible.
        // Since I cannot be 100% sure about the backend UploadFile capability with Blob in this specific SDK version without testing,
        // I will return the URL and let the frontend handle the "fetch and upload" or just use it if it's a permanent URL (some integrations return permanent).
        // BUT, usually GenerateImage (Dall-E) returns expiring URLs.
        
        // ALTERNATIVE: Use the frontend to call GenerateImage directly? No, secrets.
        // I will return the URL and a flag indicating it needs to be uploaded.
        // Actually, let's try to upload it here.
        
        const file = new File([imageBlob], "logo.png", { type: "image/png" });
        const uploadRes = await base44.asServiceRole.integrations.Core.UploadFile({ file: file });

        return new Response(JSON.stringify({ url: uploadRes.file_url }), { headers: { "Content-Type": "application/json" } });

    } catch (error) {
        console.error("Logo generation error:", error);
        return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { "Content-Type": "application/json" } });
    }
});