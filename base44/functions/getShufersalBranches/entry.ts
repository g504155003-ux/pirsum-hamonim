import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const branches = await base44.asServiceRole.entities.GroceryBranch.filter(
      { chain_id: 'shufersal', is_active: true }, 'name', 5000
    );
    return Response.json({ branches: branches || [] });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});