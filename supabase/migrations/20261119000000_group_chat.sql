-- Schema 0.15.0: tin nhắn nhóm cho cán bộ, giáo viên.
-- Nhóm kín: chỉ trưởng nhóm mời người. Thành viên tự đăng ký (phụ huynh, học sinh) không dùng được.
-- Quản trị viên cấp cao xem được nhóm khi có khiếu nại, mỗi lần xem đều ghi nhật ký.
-- Tin nhắn không nằm trong file sao lưu (nội dung riêng tư); tin quá 12 tháng tự xóa.

-- Module mới bật sẵn cho bản cài mới, tắt cho trường đang chạy để giao diện không tự đổi
insert into public.module_settings (module_key, is_enabled)
values ('chat', not exists (select 1 from public.profiles where role = 'SUPER_ADMIN'));

-- Mọi nhóm cán bộ được mời vào nhóm; Quản trị và Giáo viên được tạo nhóm; chỉ Quản trị viên cấp cao xem khi có khiếu nại
insert into public.role_permissions (role, permission)
select r, 'chat.use'
from unnest(array['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'BAN_GIAM_HIEU', 'TO_TRUONG', 'DOAN_THE', 'GIAO_VIEN', 'NHAN_VIEN']) as r
union all
select r, 'chat.create' from unnest(array['SUPER_ADMIN', 'ADMIN', 'GIAO_VIEN']) as r
union all
select 'SUPER_ADMIN', 'chat.inspect';

-- ---------------------------------------------------------------------------
-- Bảng
-- ---------------------------------------------------------------------------

create table public.chat_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 80),
  owner_id uuid references public.profiles (id) on delete set null,
  last_message_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger chat_groups_updated_at before update on public.chat_groups
  for each row execute function private.set_updated_at();
-- Nhật ký chỉ ghi tên nhóm, không ghi tin nhắn
create trigger audit after insert or update of name, owner_id or delete on public.chat_groups
  for each row execute function private.audit_row();

create table public.chat_members (
  group_id uuid not null references public.chat_groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  last_read_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create index chat_members_user_idx on public.chat_members (user_id);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.chat_groups (id) on delete cascade,
  sender_id uuid references public.profiles (id) on delete set null,
  -- Tên lúc gửi: người đã rời nhóm vẫn hiện đúng tên ở tin cũ
  sender_name text not null default '',
  content text not null default '' check (length(content) <= 2000),
  reply_to uuid references public.chat_messages (id) on delete set null,
  created_at timestamptz not null default now(),
  recalled_at timestamptz,
  check (recalled_at is not null or length(trim(content)) > 0)
);

create index chat_messages_group_idx on public.chat_messages (group_id, created_at desc);
create index chat_messages_created_idx on public.chat_messages (created_at);
create index chat_messages_sender_idx on public.chat_messages (sender_id, created_at desc);

-- Nội dung gốc của tin đã thu hồi: thành viên không đọc được, chỉ hiện khi quản trị viên xem khiếu nại
create table private.chat_recalled (
  message_id uuid primary key references public.chat_messages (id) on delete cascade,
  content text not null
);

-- Mỗi lần quản trị viên mở nhóm để xử lý khiếu nại; trigger nhật ký ghi lại dòng tiêu đề
create table public.chat_inspections (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.chat_groups (id) on delete set null,
  viewer_id uuid references public.profiles (id) on delete set null,
  reason text not null check (length(trim(reason)) between 5 and 500),
  title text not null,
  created_at timestamptz not null default now()
);

create trigger audit after insert on public.chat_inspections
  for each row execute function private.audit_row();

-- ---------------------------------------------------------------------------
-- Hàm kiểm tra
-- ---------------------------------------------------------------------------

create function private.chat_enabled()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select is_enabled from public.module_settings where module_key = 'chat'), false)
$$;

-- Cán bộ, giáo viên đang hoạt động (không phải Thành viên tự đăng ký)
create function private.is_chat_staff(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = p_user and is_active and role is not null)
$$;

create function private.is_chat_member(p_group uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_chat_staff((select auth.uid()))
    and exists (select 1 from public.chat_members where group_id = p_group and user_id = (select auth.uid()))
$$;

create function private.is_chat_owner(p_group uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_chat_staff((select auth.uid()))
    and exists (select 1 from public.chat_groups where id = p_group and owner_id = (select auth.uid()))
$$;

create function private.require_chat()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.chat_enabled() then
    raise exception 'Tin nhắn nhóm đang tắt.' using errcode = 'P0001';
  end if;
  if not public.has_permission('chat.use') then
    raise exception 'Không có quyền dùng tin nhắn nhóm' using errcode = '42501';
  end if;
  return auth.uid();
end;
$$;

-- ---------------------------------------------------------------------------
-- Tin nhắn: người gửi, nhóm của tin trả lời, chống gửi dồn, dọn tin cũ
-- ---------------------------------------------------------------------------

create function private.guard_chat_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if private.is_trusted_connection() then
    return new;
  end if;
  new.sender_id := auth.uid();
  new.sender_name := coalesce((select full_name from public.profiles where id = auth.uid()), '');
  -- Giờ thực, không phải giờ bắt đầu giao dịch, để so đúng với lúc đã đọc
  new.created_at := clock_timestamp();
  new.recalled_at := null;
  new.content := trim(new.content);
  if new.reply_to is not null
     and not exists (select 1 from public.chat_messages where id = new.reply_to and group_id = new.group_id) then
    raise exception 'Tin được trả lời không thuộc nhóm này' using errcode = '22023';
  end if;
  if (select count(*) from public.chat_messages
      where sender_id = new.sender_id and created_at > now() - interval '10 seconds') >= 20 then
    raise exception 'Bạn gửi quá nhanh, chờ vài giây rồi gửi tiếp.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger chat_messages_guard before insert on public.chat_messages
  for each row execute function private.guard_chat_message();

create function private.after_chat_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.chat_groups set last_message_at = new.created_at where id = new.group_id;
  -- Người gửi đã đọc tới tin của mình
  update public.chat_members set last_read_at = new.created_at
  where group_id = new.group_id and user_id = new.sender_id;
  -- Tin quá 12 tháng tự xóa; dọn khi có tin mới nên không cần lịch chạy riêng
  delete from public.chat_messages where created_at < now() - interval '12 months';
  return null;
end;
$$;

create trigger chat_messages_after after insert on public.chat_messages
  for each row execute function private.after_chat_message();

-- ---------------------------------------------------------------------------
-- RLS: chỉ thành viên trong nhóm đọc được; mọi thay đổi khác đi qua hàm bên dưới
-- ---------------------------------------------------------------------------

alter table public.chat_groups enable row level security;
alter table public.chat_members enable row level security;
alter table public.chat_messages enable row level security;
alter table public.chat_inspections enable row level security;

create policy "Thành viên xem nhóm" on public.chat_groups
  for select to authenticated using (private.is_chat_member(id));
create policy "Trưởng nhóm đổi tên" on public.chat_groups
  for update to authenticated
  using (private.is_chat_owner(id) and private.chat_enabled())
  with check (private.is_chat_owner(id));
create policy "Trưởng nhóm giải tán" on public.chat_groups
  for delete to authenticated using (private.is_chat_owner(id));

create policy "Thành viên xem danh sách nhóm" on public.chat_members
  for select to authenticated using (private.is_chat_member(group_id));

create policy "Thành viên xem tin" on public.chat_messages
  for select to authenticated using (private.is_chat_member(group_id));
create policy "Thành viên gửi tin" on public.chat_messages
  for insert to authenticated with check (
    sender_id = (select auth.uid())
    and private.is_chat_member(group_id)
    and private.chat_enabled()
    and public.has_permission('chat.use')
  );

create policy "Xem lần xem khiếu nại" on public.chat_inspections
  for select to authenticated using (public.has_permission('audit.view'));

grant select, delete on public.chat_groups to authenticated;
grant update (name) on public.chat_groups to authenticated;
grant select on public.chat_members to authenticated;
grant select on public.chat_messages to authenticated;
grant insert (group_id, content, reply_to) on public.chat_messages to authenticated;
grant select on public.chat_inspections to authenticated;

-- Tin mới hiện ngay (Supabase Realtime vẫn áp RLS ở trên)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.chat_messages;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Hàm cho website
-- ---------------------------------------------------------------------------

-- Thêm người vào nhóm: chỉ cán bộ đang hoạt động, tối đa 100 người một nhóm. Trả về số người được thêm.
create function private.add_chat_members(p_group uuid, p_user_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_added integer;
begin
  insert into public.chat_members (group_id, user_id)
  select p_group, p.id
  from public.profiles p
  where p.id = any (p_user_ids) and p.is_active and p.role is not null
  on conflict do nothing;
  get diagnostics v_added = row_count;
  if (select count(*) from public.chat_members where group_id = p_group) > 100 then
    raise exception 'Mỗi nhóm tối đa 100 người.' using errcode = 'P0001';
  end if;
  return v_added;
end;
$$;

create function public.create_chat_group(p_name text, p_member_ids uuid[] default '{}')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.require_chat();
  v_id uuid;
begin
  if not public.has_permission('chat.create') then
    raise exception 'Chỉ Quản trị và Giáo viên được tạo nhóm' using errcode = '42501';
  end if;
  insert into public.chat_groups (name, owner_id) values (trim(p_name), v_me) returning id into v_id;
  insert into public.chat_members (group_id, user_id) values (v_id, v_me);
  perform private.add_chat_members(v_id, coalesce(p_member_ids, '{}'));
  return v_id;
end;
$$;

create function public.invite_chat_members(p_group uuid, p_user_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_chat();
  if not private.is_chat_owner(p_group) then
    raise exception 'Chỉ trưởng nhóm được mời người' using errcode = '42501';
  end if;
  return private.add_chat_members(p_group, p_user_ids);
end;
$$;

-- Trưởng nhóm xóa người khác, hoặc tự rời nhóm. Trưởng nhóm rời thì quyền chuyển cho người vào nhóm sớm nhất;
-- không còn ai thì nhóm bị giải tán.
create function public.remove_chat_member(p_group uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_next uuid;
begin
  if not private.is_chat_member(p_group) then
    raise exception 'Bạn không ở trong nhóm này' using errcode = '42501';
  end if;
  if p_user is distinct from v_me and not private.is_chat_owner(p_group) then
    raise exception 'Chỉ trưởng nhóm được xóa thành viên' using errcode = '42501';
  end if;
  delete from public.chat_members where group_id = p_group and user_id = p_user;
  if exists (select 1 from public.chat_groups where id = p_group and owner_id = p_user) then
    select user_id into v_next from public.chat_members
    where group_id = p_group order by joined_at, user_id limit 1;
    if v_next is null then
      delete from public.chat_groups where id = p_group;
    else
      update public.chat_groups set owner_id = v_next where id = p_group;
    end if;
  end if;
end;
$$;

create function public.transfer_chat_owner(p_group uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_chat_owner(p_group) then
    raise exception 'Chỉ trưởng nhóm được chuyển quyền' using errcode = '42501';
  end if;
  if not exists (select 1 from public.chat_members where group_id = p_group and user_id = p_user)
     or not private.is_chat_staff(p_user) then
    raise exception 'Người nhận phải đang ở trong nhóm' using errcode = '22023';
  end if;
  update public.chat_groups set owner_id = p_user where id = p_group;
end;
$$;

create function public.mark_chat_read(p_group uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.chat_members set last_read_at = clock_timestamp()
  where group_id = p_group and user_id = (select auth.uid()) and private.is_chat_member(p_group)
$$;

-- Thu hồi tin của mình trong 24 giờ; nội dung gốc được giữ kín để xử lý khiếu nại
create function public.recall_chat_message(p_message uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_msg public.chat_messages;
begin
  select * into v_msg from public.chat_messages where id = p_message for update;
  if v_msg.id is null or v_msg.sender_id is distinct from auth.uid() or not private.is_chat_member(v_msg.group_id) then
    raise exception 'Chỉ thu hồi được tin của mình' using errcode = '42501';
  end if;
  if v_msg.recalled_at is not null then
    return;
  end if;
  if v_msg.created_at < now() - interval '24 hours' then
    raise exception 'Chỉ thu hồi được tin trong 24 giờ.' using errcode = 'P0001';
  end if;
  insert into private.chat_recalled (message_id, content) values (v_msg.id, v_msg.content);
  update public.chat_messages set content = '', recalled_at = now() where id = v_msg.id;
end;
$$;

-- Danh sách nhóm của tôi: tin cuối, số người, số tin chưa đọc
create function public.my_chat_groups()
returns table (
  id uuid,
  name text,
  owner_id uuid,
  member_count bigint,
  last_message_at timestamptz,
  last_sender_name text,
  last_content text,
  last_recalled boolean,
  unread bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select g.id, g.name, g.owner_id,
    (select count(*) from public.chat_members x where x.group_id = g.id),
    g.last_message_at,
    l.sender_name, left(l.content, 120), l.recalled_at is not null,
    (select count(*) from public.chat_messages u
     where u.group_id = g.id and u.created_at > m.last_read_at and u.sender_id is distinct from m.user_id)
  from public.chat_members m
  join public.chat_groups g on g.id = m.group_id
  left join lateral (
    select c.sender_name, c.content, c.recalled_at from public.chat_messages c
    where c.group_id = g.id order by c.created_at desc limit 1
  ) l on true
  where m.user_id = (select auth.uid()) and private.is_chat_staff(m.user_id)
  order by coalesce(g.last_message_at, g.created_at) desc
$$;

create function public.chat_unread_total()
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) from public.chat_members m
  join public.chat_messages u on u.group_id = m.group_id
  where m.user_id = (select auth.uid()) and private.is_chat_staff(m.user_id)
    and u.created_at > m.last_read_at and u.sender_id is distinct from m.user_id
$$;

-- Thành viên của một nhóm (tên, vai trò, đã đọc tới đâu) cho người trong nhóm
create function public.chat_group_members(p_group uuid)
returns table (user_id uuid, full_name text, role text, avatar_url text, joined_at timestamptz, last_read_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.full_name, p.role, p.avatar_url, m.joined_at, m.last_read_at
  from public.chat_members m
  join public.profiles p on p.id = m.user_id
  where m.group_id = p_group and private.is_chat_member(p_group)
  order by m.joined_at, p.full_name
$$;

-- Tìm cán bộ để mời (chỉ người có quyền tạo nhóm hoặc đang là trưởng nhóm cần tìm)
create function public.search_chat_staff(p_query text default '')
returns table (id uuid, full_name text, email text, role text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.full_name, p.email, p.role
  from public.profiles p
  where p.is_active and p.role is not null and p.id <> (select auth.uid())
    and public.has_permission('chat.use')
    and (public.has_permission('chat.create')
         or exists (select 1 from public.chat_groups g where g.owner_id = (select auth.uid())))
    and (coalesce(trim(p_query), '') = ''
         or private.vi_unaccent(lower(p.full_name || ' ' || p.email)) like '%' || private.vi_unaccent(lower(trim(p_query))) || '%')
  order by p.full_name
  limit 30
$$;

-- Quản trị viên cấp cao: danh sách mọi nhóm (chỉ tên, trưởng nhóm, số người; không có tin nhắn)
create function public.chat_groups_for_inspection()
returns table (id uuid, name text, owner_name text, member_count bigint, last_message_at timestamptz, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.has_permission('chat.inspect') then
    raise exception 'Không có quyền' using errcode = '42501';
  end if;
  return query
    select g.id, g.name, p.full_name,
      (select count(*) from public.chat_members m where m.group_id = g.id), g.last_message_at, g.created_at
    from public.chat_groups g left join public.profiles p on p.id = g.owner_id
    order by coalesce(g.last_message_at, g.created_at) desc;
end;
$$;

-- Quản trị viên cấp cao xem nội dung nhóm khi có khiếu nại: phải ghi lý do, mỗi lần xem ghi nhật ký.
-- Trả về 500 tin gần nhất, kể cả nội dung gốc của tin đã thu hồi.
create function public.inspect_chat_group(p_group uuid, p_reason text)
returns table (id uuid, sender_name text, content text, created_at timestamptz, recalled_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  if not public.has_permission('chat.inspect') then
    raise exception 'Không có quyền' using errcode = '42501';
  end if;
  select g.name into v_name from public.chat_groups g where g.id = p_group;
  if v_name is null then
    raise exception 'Không tìm thấy nhóm' using errcode = 'P0002';
  end if;
  if length(trim(coalesce(p_reason, ''))) < 5 then
    raise exception 'Hãy ghi lý do xem (ít nhất 5 ký tự).' using errcode = '22023';
  end if;
  insert into public.chat_inspections (group_id, viewer_id, reason, title)
  values (p_group, auth.uid(), trim(p_reason), left(format('Xem nhóm "%s": %s', v_name, trim(p_reason)), 200));
  return query
    select c.id, c.sender_name, coalesce(r.content, c.content), c.created_at, c.recalled_at
    from public.chat_messages c left join private.chat_recalled r on r.message_id = c.id
    where c.group_id = p_group
    order by c.created_at desc
    limit 500;
end;
$$;

grant execute on function
  public.create_chat_group(text, uuid[]),
  public.invite_chat_members(uuid, uuid[]),
  public.remove_chat_member(uuid, uuid),
  public.transfer_chat_owner(uuid, uuid),
  public.mark_chat_read(uuid),
  public.recall_chat_message(uuid),
  public.my_chat_groups(),
  public.chat_unread_total(),
  public.chat_group_members(uuid),
  public.search_chat_staff(text),
  public.chat_groups_for_inspection(),
  public.inspect_chat_group(uuid, text)
to authenticated;

revoke execute on function private.add_chat_members(uuid, uuid[]) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Ai đang online: kênh presence riêng của từng nhóm, chỉ thành viên nhóm vào được (Realtime Authorization).
-- Realtime kiểm tra quyền đọc khi vào kênh bằng extension 'broadcast' nên chính sách nhận cả hai loại.
-- Tên kênh: chat-presence:<id nhóm>. Người bật "Ẩn trạng thái online" thì không vào kênh nào.
-- ---------------------------------------------------------------------------

create table public.chat_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  hide_online boolean not null default false,
  updated_at timestamptz not null default now()
);

create trigger chat_preferences_updated_at before update on public.chat_preferences
  for each row execute function private.set_updated_at();

alter table public.chat_preferences enable row level security;
create policy "Xem cài đặt của mình" on public.chat_preferences
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Tạo cài đặt của mình" on public.chat_preferences
  for insert to authenticated with check (user_id = (select auth.uid()) and private.is_chat_staff((select auth.uid())));
create policy "Sửa cài đặt của mình" on public.chat_preferences
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, insert, update on public.chat_preferences to authenticated;

create function private.chat_presence_allowed(p_topic text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_topic is null or p_topic !~ '^chat-presence:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  return private.chat_enabled() and private.is_chat_member(substring(p_topic from 15)::uuid);
end;
$$;

do $$
begin
  if to_regclass('realtime.messages') is not null then
    execute $p$create policy "Thành viên nhóm xem ai đang online" on realtime.messages
      for select to authenticated
      using (extension in ('broadcast', 'presence') and private.chat_presence_allowed((select realtime.topic())))$p$;
    execute $p$create policy "Thành viên nhóm báo mình đang online" on realtime.messages
      for insert to authenticated
      with check (extension in ('broadcast', 'presence') and private.chat_presence_allowed((select realtime.topic())))$p$;
  end if;
end $$;
