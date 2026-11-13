-- Preserve the two historical ownerless rows while rejecting new ownerless rows.
-- NOT VALID avoids scanning or modifying legacy data and is enforced for new writes.
alter table public.records
  add constraint records_user_id_required
  check (user_id is not null) not valid;
