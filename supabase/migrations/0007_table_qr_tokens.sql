-- Add per-table QR access tokens without rewriting applied migrations.
alter table public.tables
  add column if not exists qr_token text;

update public.tables
set qr_token = translate(rtrim(encode(gen_random_bytes(32), 'base64'), '='), '+/', '-_')
where qr_token is null or qr_token = '';

alter table public.tables
  alter column qr_token set default translate(rtrim(encode(gen_random_bytes(32), 'base64'), '='), '+/', '-_'),
  alter column qr_token set not null;
