import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function (req) {
  try {
    const body = await req.json().catch(() => ({}));
    const audioUrl = body?.audio_url;

    if (typeof audioUrl !== 'string' || !audioUrl.startsWith('https://') || audioUrl.length > 800) {
      return Response.json({ error: 'audio_url is required' }, { status: 400 });
    }

    const base44 = createClientFromRequest(req);
    const transcript = await base44.asServiceRole.integrations.Core.TranscribeAudio({ audio_url: audioUrl });

    return Response.json({ transcript: typeof transcript === 'string' ? transcript : '' });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}