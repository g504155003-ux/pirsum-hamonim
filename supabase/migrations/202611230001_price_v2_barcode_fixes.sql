-- 2026-11-23, applied live (price_v2_barcode_fixes): corrections for chains' typing errors in item codes.
-- price_v2_load('products') stores a chain item listed in barcode_fixes under the real barcode (scope ''),
-- so it is compared with the other chains on every import.
create table if not exists price_v2.barcode_fixes (
  chain_id text not null,
  code_from text not null,          -- the code as the chain publishes it (without the sub-chain prefix)
  code_to text not null check (code_to ~ '^[0-9]{8,14}$'),
  note text,
  created_at timestamptz not null default now(),
  primary key (chain_id, code_from));
alter table price_v2.barcode_fixes enable row level security;
-- Mishnat Yosef publishes "בורגול בוואקום 1 קילו - מיה" as 720019603948: it is 7290019603948 (Mia "Selected", vacuum).
insert into price_v2.barcode_fixes (chain_id, code_from, code_to, note)
values ('5144744100002', '720019603948', '7290019603948', 'בורגול בוואקום 1 ק"ג מיה = בורגול סלקטד 1 ק"ג; ספרה 9 חסרה בקובץ משנת יוסף')
on conflict (chain_id, code_from) do update set code_to = excluded.code_to, note = excluded.note;
-- 2026-11-23: the importer runs price_v2_load as service_role, which needs to read this table.
grant select on price_v2.barcode_fixes to service_role;
