export default async function(req) {
  return Response.json({
    search_preview_probe: "branch-only-20261104",
    method: req.method,
    status: "ok"
  });
}
