-- Tra cứu phòng thi: khách xem kỳ thi đang công bố, không thấy bản nháp và kỳ đã hết hạn; chỉ người quản lý được sửa
begin;
select plan(13);

select tests.as_postgres();
insert into public.exams (id, title, status, visible_until) values
  ('00000000-0000-0000-0000-00000000e0a1', 'Kỳ đang công bố', 'published', now() + interval '7 days'),
  ('00000000-0000-0000-0000-00000000e0a2', 'Kỳ nháp', 'draft', null),
  ('00000000-0000-0000-0000-00000000e0a3', 'Kỳ hết hạn', 'published', now() - interval '1 minute');
insert into public.exam_sessions (exam_id, grade, subject, exam_date) values
  ('00000000-0000-0000-0000-00000000e0a1', 6, 'Toán', current_date),
  ('00000000-0000-0000-0000-00000000e0a2', 6, 'Toán', current_date),
  ('00000000-0000-0000-0000-00000000e0a3', 6, 'Toán', current_date);
insert into public.exam_candidates (exam_id, grade, class_name, full_name, candidate_number, rooms) values
  ('00000000-0000-0000-0000-00000000e0a1', 6, '6T1', 'Học sinh A', '1', '{"Toán": "Phòng 1"}'),
  ('00000000-0000-0000-0000-00000000e0a1', 6, '6T1', 'Học sinh B', '2', '{"Toán": "Phòng 2"}'),
  ('00000000-0000-0000-0000-00000000e0a2', 6, '6T1', 'Học sinh C', '3', '{"Toán": "Phòng 1"}'),
  ('00000000-0000-0000-0000-00000000e0a3', 6, '6T1', 'Học sinh D', '4', '{"Toán": "Phòng 1"}');

select tests.as_anon();
select is((select count(*)::int from public.exams where id::text like '00000000-0000-0000-0000-00000000e0a%'), 1,
  'Khách chỉ thấy kỳ thi đang công bố, còn hạn');
select is((select count(*)::int from public.exam_candidates where class_name = '6T1'), 2,
  'Khách chỉ thấy thí sinh của kỳ đang công bố');
select is((select count(*)::int from public.exam_sessions where exam_id::text like '00000000-0000-0000-0000-00000000e0a%'), 1,
  'Khách chỉ thấy lịch của kỳ đang công bố');
select is((select candidate_count from public.exam_classes where exam_id = '00000000-0000-0000-0000-00000000e0a1'), 2,
  'Danh sách lớp đếm đúng số thí sinh');
select is((select count(*)::int from public.exam_classes where exam_id = '00000000-0000-0000-0000-00000000e0a2'), 0,
  'Danh sách lớp không lộ kỳ nháp');
select throws_ok($$insert into public.exams (title) values ('x')$$, '42501', null, 'Khách không tạo được kỳ thi');

select tests.as_user('editor@demo.local');
select throws_ok($$insert into public.exams (title) values ('x')$$, '42501', null, 'Biên tập viên không tạo được kỳ thi');
select is((select count(*)::int from public.exam_candidates where class_name = '6T1'), 2,
  'Biên tập viên cũng chỉ thấy kỳ đang công bố');
select tests.as_user('editor@demo.local');
update public.exam_candidates set full_name = 'Đổi' where class_name = '6T1';
select tests.as_postgres();
select is((select count(*)::int from public.exam_candidates where full_name = 'Đổi'), 0, 'Biên tập viên không sửa được thí sinh');

select tests.as_user('admin@demo.local');
select is((select count(*)::int from public.exams where id::text like '00000000-0000-0000-0000-00000000e0a%'), 3,
  'Quản trị xem được cả kỳ nháp và kỳ hết hạn');
select lives_ok($$update public.exam_candidates set rooms = '{"Toán": "Phòng 3"}' where full_name = 'Học sinh C'$$,
  'Quản trị sửa được phòng thi');
select throws_ok($$insert into public.exam_candidates (exam_id, grade, class_name, full_name, rooms)
  values ('00000000-0000-0000-0000-00000000e0a1', 6, '6T1', 'Sai', '["Phòng 1"]')$$,
  '23514', null, 'Phòng thi phải là đối tượng môn → phòng');
select lives_ok($$delete from public.exams where id = '00000000-0000-0000-0000-00000000e0a2'$$,
  'Quản trị xóa được kỳ thi (xóa kèm lịch và thí sinh)');

select * from finish();
rollback;
