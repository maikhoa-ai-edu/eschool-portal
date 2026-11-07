-- Tin nhắn nhóm: ai tạo nhóm, ai được mời, ai đọc được, thu hồi, xem khi có khiếu nại
begin;
select plan(36);

select tests.as_postgres();
-- giaovien.van là Giáo viên; giaovien.nghi thành Thành viên tự đăng ký (không có vai trò)
update public.profiles set role = 'GIAO_VIEN' where email = 'giaovien.van@demo.local';
update public.profiles set role = null, is_active = true where email = 'giaovien.nghi@demo.local';
update public.module_settings set is_enabled = true where module_key = 'chat';

create temporary table ids (k text primary key, v uuid);
grant all on ids to authenticated;
insert into ids select 'van', id from public.profiles where email = 'giaovien.van@demo.local';
insert into ids select 'editor', id from public.profiles where email = 'editor@demo.local';
insert into ids select 'admin', id from public.profiles where email = 'admin@demo.local';
insert into ids select 'member', id from public.profiles where email = 'giaovien.nghi@demo.local';

-- ===================== TẠO NHÓM =====================
select tests.as_user('editor@demo.local');
select throws_ok($$select public.create_chat_group('Nhóm của biên tập viên')$$, '42501', null,
  'Biên tập viên không tạo được nhóm');

select tests.as_user('giaovien.nghi@demo.local');
select throws_ok($$select public.create_chat_group('Nhóm phụ huynh')$$, '42501', null,
  'Thành viên tự đăng ký không tạo được nhóm');

select tests.as_user('giaovien.van@demo.local');
insert into ids select 'g1', public.create_chat_group('Tổ Ngữ văn',
  array[(select v from ids where k = 'editor'), (select v from ids where k = 'member')]);
select is((select count(*) from public.chat_members where group_id = (select v from ids where k = 'g1')), 2::bigint,
  'Giáo viên tạo nhóm; Thành viên tự đăng ký bị bỏ qua khi mời');
select is((select owner_id from public.chat_groups where id = (select v from ids where k = 'g1')),
  (select v from ids where k = 'van'), 'Người tạo là trưởng nhóm');

-- ===================== GỬI VÀ ĐỌC TIN =====================
select lives_ok($$insert into public.chat_messages (group_id, content) values ((select v from ids where k = 'g1'), 'Chào cả tổ')$$,
  'Thành viên gửi được tin');
select is((select sender_name from public.chat_messages where content = 'Chào cả tổ'), 'Lê Thị Hoa',
  'Tên người gửi lấy từ hồ sơ');

select tests.as_user('editor@demo.local');
select is((select count(*) from public.chat_messages where group_id = (select v from ids where k = 'g1')), 1::bigint,
  'Người trong nhóm đọc được tin');
select is((select unread from public.my_chat_groups() where id = (select v from ids where k = 'g1')), 1::bigint,
  'Có 1 tin chưa đọc');
select is(public.chat_unread_total(), 1::bigint, 'Tổng chưa đọc cho chấm đỏ');
select public.mark_chat_read((select v from ids where k = 'g1'));
select is(public.chat_unread_total(), 0::bigint, 'Đánh dấu đã đọc');
select throws_ok($$insert into public.chat_messages (group_id, content, sender_id)
  values ((select v from ids where k = 'g1'), 'Giả danh', (select v from ids where k = 'van'))$$,
  '42501', null, 'Không gửi tin dưới tên người khác');

select tests.as_user('admin@demo.local');
select is((select count(*) from public.chat_messages where group_id = (select v from ids where k = 'g1')), 0::bigint,
  'Người ngoài nhóm không đọc được tin, kể cả quản trị');
select is((select count(*) from public.chat_groups where id = (select v from ids where k = 'g1')), 0::bigint,
  'Người ngoài nhóm không thấy nhóm');
select throws_ok($$insert into public.chat_messages (group_id, content) values ((select v from ids where k = 'g1'), 'Chen vào')$$,
  '42501', null, 'Người ngoài nhóm không gửi được tin');

select tests.as_user('giaovien.nghi@demo.local');
select is((select count(*) from public.chat_messages), 0::bigint, 'Thành viên tự đăng ký không đọc được tin');

-- ===================== MỜI, XÓA, RỜI NHÓM =====================
select tests.as_user('editor@demo.local');
select throws_ok($$select public.invite_chat_members((select v from ids where k = 'g1'), array[(select v from ids where k = 'admin')])$$,
  '42501', null, 'Thành viên thường không mời được người');
select throws_ok($$select public.remove_chat_member((select v from ids where k = 'g1'), (select v from ids where k = 'van'))$$,
  '42501', null, 'Thành viên thường không xóa được người khác');
select throws_ok($$update public.chat_groups set owner_id = (select v from ids where k = 'editor') where id = (select v from ids where k = 'g1')$$,
  '42501', null, 'Không tự nhận quyền trưởng nhóm');

select tests.as_user('giaovien.van@demo.local');
select is(public.invite_chat_members((select v from ids where k = 'g1'), array[(select v from ids where k = 'admin')]), 1,
  'Trưởng nhóm mời thêm cán bộ');
select lives_ok($$update public.chat_groups set name = 'Tổ Ngữ văn - Lịch sử' where id = (select v from ids where k = 'g1')$$,
  'Trưởng nhóm đổi tên nhóm');

select tests.as_user('admin@demo.local');
select is((select count(*) from public.chat_messages where group_id = (select v from ids where k = 'g1')), 1::bigint,
  'Người mới vào nhóm đọc được tin cũ');
select public.remove_chat_member((select v from ids where k = 'g1'), (select v from ids where k = 'admin'));
select is((select count(*) from public.chat_messages where group_id = (select v from ids where k = 'g1')), 0::bigint,
  'Rời nhóm thì không đọc được nữa');

-- ===================== THU HỒI =====================
select tests.as_user('giaovien.van@demo.local');
insert into public.chat_messages (group_id, content) values ((select v from ids where k = 'g1'), 'Tin nhắn nhầm');
select public.recall_chat_message((select id from public.chat_messages where content = 'Tin nhắn nhầm'));
select is((select count(*) from public.chat_messages where recalled_at is not null and content = ''), 1::bigint,
  'Thu hồi xong, thành viên không còn thấy nội dung');

select tests.as_user('editor@demo.local');
select throws_ok($$select public.recall_chat_message((select id from public.chat_messages where content = 'Chào cả tổ'))$$,
  '42501', null, 'Không thu hồi tin của người khác');

select tests.as_postgres();
update public.chat_messages set created_at = now() - interval '25 hours' where content = 'Chào cả tổ';
select tests.as_user('giaovien.van@demo.local');
select throws_ok($$select public.recall_chat_message((select id from public.chat_messages where content = 'Chào cả tổ'))$$,
  'P0001', 'Chỉ thu hồi được tin trong 24 giờ.', 'Quá 24 giờ không thu hồi được');

-- ===================== XEM KHI CÓ KHIẾU NẠI =====================
select tests.as_user('admin@demo.local');
select throws_ok($$select * from public.inspect_chat_group((select v from ids where k = 'g1'), 'Phụ huynh khiếu nại')$$,
  '42501', null, 'Quản trị nội dung không xem được nhóm');

select tests.as_user('superadmin@demo.local');
select throws_ok($$select * from public.inspect_chat_group((select v from ids where k = 'g1'), '')$$,
  '22023', null, 'Phải ghi lý do');
select ok((select bool_or(content = 'Tin nhắn nhầm') from public.inspect_chat_group((select v from ids where k = 'g1'), 'Phụ huynh khiếu nại')),
  'Quản trị viên cấp cao thấy cả nội dung gốc của tin đã thu hồi');
select tests.as_postgres();
select is((select count(*) from public.audit_logs where table_name = 'chat_inspections' and summary like '%Phụ huynh khiếu nại%'),
  1::bigint, 'Lần xem được ghi nhật ký');

-- ===================== AI ĐANG ONLINE =====================
select tests.as_user('editor@demo.local');
select ok(private.chat_presence_allowed('chat-presence:' || (select v from ids where k = 'g1')),
  'Thành viên vào được kênh online của nhóm');
select ok(not private.chat_presence_allowed('chat-presence:not-a-uuid'), 'Tên kênh sai thì từ chối');
select tests.as_user('admin@demo.local');
select ok(not private.chat_presence_allowed('chat-presence:' || (select v from ids where k = 'g1')),
  'Người ngoài nhóm không thấy ai online trong nhóm');
select lives_ok($$insert into public.chat_preferences (user_id, hide_online) values ((select v from ids where k = 'admin'), true)$$,
  'Tự bật ẩn trạng thái online');
select throws_ok($$insert into public.chat_preferences (user_id, hide_online) values ((select v from ids where k = 'editor'), true)$$,
  '42501', null, 'Không đổi cài đặt của người khác');

-- ===================== TRƯỞNG NHÓM RỜI NHÓM, MODULE TẮT =====================
select tests.as_user('giaovien.van@demo.local');
select public.remove_chat_member((select v from ids where k = 'g1'), (select v from ids where k = 'van'));
select tests.as_postgres();
select is((select owner_id from public.chat_groups where id = (select v from ids where k = 'g1')),
  (select v from ids where k = 'editor'), 'Trưởng nhóm rời thì quyền chuyển cho người còn lại');

update public.module_settings set is_enabled = false where module_key = 'chat';
select tests.as_user('editor@demo.local');
select throws_ok($$insert into public.chat_messages (group_id, content) values ((select v from ids where k = 'g1'), 'Khi tắt')$$,
  '42501', null, 'Tắt module thì không gửi được tin');

select * from finish();
rollback;
