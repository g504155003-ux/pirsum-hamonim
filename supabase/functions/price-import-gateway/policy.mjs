export function allowedClaims(p) {
  const repo = "g504155003-ux/pirsum-hamonim";
  const subjects = [
    "repo:" + repo + ":ref:refs/heads/main",
    "repo:g504155003-ux@354216622/pirsum-hamonim@1450666990:ref:refs/heads/main",
  ];
  return p.repository_id === "1450666990" &&
    p.repository_owner_id === "354216622" &&
    p.repository === repo &&
    p.ref === "refs/heads/main" &&
    p.workflow_ref === repo + "/.github/workflows/price-sync.yml@refs/heads/main" &&
    ["push", "workflow_dispatch", "schedule"].includes(p.event_name) &&
    subjects.includes(p.sub);
}
