import { createMimeMessage } from 'npm:mimetext@3.0.19';

Deno.serve(async () => {
  const results: any[] = [];
  try {
    const msg: any = createMimeMessage();
    msg.setSender({ name: 'עסק עברי', addr: 'owner@gmail.com' });
    msg.setRecipient('recipient@example.com');
    msg.setSubject(`נושא בעברית עם אימוג'י 🎉`);
    msg.addMessage({ contentType: 'text/html', data: '<p>שלום עולם — תוכן בעברית</p>' });

    let raw = msg.asRaw();
    raw = raw.replace('Content-Transfer-Encoding: 7bit', 'Content-Transfer-Encoding: 8bit');
    const replyToAddr = 'owner@gmail.com';
    raw = raw.replace(/(\r?\n\r?\n)/, `\nReply-To: <${replyToAddr}>$1`);

    const bytes = new TextEncoder().encode(raw);
    let binStr = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binStr += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    const rawMessage = btoa(binStr).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

    results.push({ hasReplyTo: raw.includes('Reply-To: <owner@gmail.com>') });
    results.push({ cte8bit: raw.includes('Content-Transfer-Encoding: 8bit') });
    results.push({ encodedLen: rawMessage.length });
    results.push({ rawHead: raw.slice(0, 220) });
  } catch (e: any) {
    results.push({ error: e.message });
  }
  return Response.json({ results });
});