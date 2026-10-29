// Diagnostic endpoint is disabled; validation runs in tests/ivr.test.cjs.
export default async function() { return Response.json({error:'Disabled'},{status:410}); }
