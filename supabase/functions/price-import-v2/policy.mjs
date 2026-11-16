// Only this repository, only the v2 import workflow, only the main branch.
const REPO = "g504155003-ux/pirsum-hamonim";
const BRANCHES = ["refs/heads/main"];
export const CHAINS = ["7290027600007", "7290103152017", "5144744100002", "7290058140886", "7290058160839", "7290058159628",
  "7290058108879", "7290058156016", "7290058148776", "7290058173198", "7290058134977", "7290875100001"];   // Shufersal, Osher Ad, Mishnat Yosef, Rami Levy, Netiv HaChesed, Maayan 2000; King Store, Super Sapir, Shuk HaIr, Zol uBegadol, Shefa Birkat HaShem, Super Bareket
export function allowedClaims(p) {
  if (!BRANCHES.includes(p.ref)) return false;
  const subjects = [
    "repo:" + REPO + ":ref:" + p.ref,
    "repo:g504155003-ux@354216622/pirsum-hamonim@1450666990:ref:" + p.ref,
  ];
  return p.repository_id === "1450666990" &&
    p.repository_owner_id === "354216622" &&
    p.repository === REPO &&
    p.workflow_ref === REPO + "/.github/workflows/price-sync-v2.yml@" + p.ref &&
    ["push", "workflow_dispatch", "schedule"].includes(p.event_name) &&
    subjects.includes(p.sub);
}
