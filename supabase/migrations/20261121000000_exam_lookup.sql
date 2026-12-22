-- Schema 0.16.0: tra cứu phòng thi.
-- Một kỳ thi gồm lịch thi theo khối và danh sách thí sinh (họ tên, lớp, số báo danh, phòng thi từng môn).
-- Chỉ lưu những gì cần để tra cứu: không có ngày sinh, nơi sinh, mã học sinh.
-- Danh sách thí sinh không nằm trong file sao lưu (dữ liệu học sinh, dùng ngắn hạn, nhập lại được từ file gốc).

-- Module mới bật sẵn cho bản cài mới, tắt cho trường đang chạy để giao diện không tự đổi
insert into public.module_settings (module_key, is_enabled)
values ('exams', not exists (select 1 from public.profiles where role = 'SUPER_ADMIN'));

insert into public.role_permissions (role, permission)
select r, 'exams.manage' from unnest(array['SUPER_ADMIN', 'ADMIN', 'BAN_GIAM_HIEU']) as r;

-- ---------------------------------------------------------------------------
-- Bảng
-- ---------------------------------------------------------------------------

create table public.exams (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 200),
  -- Ghi chú hiện trên trang tra cứu (chữ thuần, giữ xuống dòng)
  note text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  -- Quá thời điểm này thì khách không còn thấy kỳ thi; cán bộ quản lý vẫn xem được
  visible_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger exams_updated_at before update on public.exams
  for each row execute function private.set_updated_at();
create trigger audit after insert or update or delete on public.exams
  for each row execute function private.audit_row();

-- Lịch thi: mỗi dòng là một môn của một khối
create table public.exam_sessions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams (id) on delete cascade,
  grade int not null check (grade between 1 and 12),
  subject text not null check (length(trim(subject)) between 1 and 80),
  exam_date date not null,
  period text not null default 'morning' check (period in ('morning', 'afternoon', 'evening')),
  duration_minutes int check (duration_minutes between 1 and 600),
  open_time time,
  start_time time,
  end_time time,
  note text not null default '',
  unique (exam_id, grade, subject)
);

create index exam_sessions_exam_idx on public.exam_sessions (exam_id, grade, exam_date);

-- Thí sinh: phòng thi theo từng môn, khóa là tên môn trùng với exam_sessions.subject
create table public.exam_candidates (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams (id) on delete cascade,
  grade int not null check (grade between 1 and 12),
  class_name text not null check (length(trim(class_name)) between 1 and 20),
  full_name text not null check (length(trim(full_name)) between 1 and 120),
  candidate_number text not null default '',
  rooms jsonb not null default '{}'::jsonb check (jsonb_typeof(rooms) = 'object'),
  sort_order int not null default 0
);

create index exam_candidates_class_idx on public.exam_candidates (exam_id, class_name, sort_order);

-- Danh sách lớp để chọn (không phải tải cả danh sách thí sinh)
create view public.exam_classes
with (security_invoker = true) as
  select exam_id, grade, class_name, count(*)::int as candidate_count
  from public.exam_candidates
  group by exam_id, grade, class_name;

-- ---------------------------------------------------------------------------
-- Phân quyền
-- ---------------------------------------------------------------------------

create function private.exam_is_public(p_exam uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.exams e
    where e.id = p_exam and e.status = 'published' and (e.visible_until is null or e.visible_until > now())
  )
$$;

alter table public.exams enable row level security;
create policy "Xem kỳ thi đang công bố" on public.exams
  for select to anon, authenticated using (
    (status = 'published' and (visible_until is null or visible_until > now()))
    or public.has_permission('exams.manage')
  );
create policy "Quản lý kỳ thi" on public.exams
  for all to authenticated
  using (public.has_permission('exams.manage'))
  with check (public.has_permission('exams.manage'));

alter table public.exam_sessions enable row level security;
create policy "Xem lịch thi đang công bố" on public.exam_sessions
  for select to anon, authenticated using (
    private.exam_is_public(exam_id) or public.has_permission('exams.manage')
  );
create policy "Quản lý lịch thi" on public.exam_sessions
  for all to authenticated
  using (public.has_permission('exams.manage'))
  with check (public.has_permission('exams.manage'));

alter table public.exam_candidates enable row level security;
create policy "Xem thí sinh của kỳ thi đang công bố" on public.exam_candidates
  for select to anon, authenticated using (
    private.exam_is_public(exam_id) or public.has_permission('exams.manage')
  );
create policy "Quản lý thí sinh" on public.exam_candidates
  for all to authenticated
  using (public.has_permission('exams.manage'))
  with check (public.has_permission('exams.manage'));

grant select on public.exams, public.exam_sessions, public.exam_candidates, public.exam_classes
  to anon, authenticated;
grant insert, update, delete on public.exams, public.exam_sessions, public.exam_candidates to authenticated;
