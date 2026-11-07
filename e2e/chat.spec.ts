import { expect, test } from '@playwright/test'
import { sql } from './db.ts'
import { login, otherMachine, uniqueSuffix } from './helpers.ts'

/** Tin nhắn nhóm (0.15.0): tạo nhóm, nhắn qua lại theo thời gian thực, đã xem, thu hồi, xem khi có khiếu nại. */
test.describe('tin nhắn nhóm', () => {
  test.skip(({ isMobile }) => isMobile, 'Hai người chat kiểm tra trên desktop')

  test('tạo nhóm, nhắn qua lại, thu hồi; người ngoài nhóm không thấy', async ({ page, browser }, info) => {
    const groupName = `E2E Tổ Ngữ văn ${uniqueSuffix()}`
    const hello = `Chào cả tổ ${uniqueSuffix()}`
    const reply = `Em nhận được ạ ${uniqueSuffix()}`
    const editor = await otherMachine(browser, info)
    try {
      // Quản trị nội dung tạo nhóm, mời biên tập viên
      await login(page, 'admin@demo.local', '/admin/tin-nhan')
      await page.getByRole('button', { name: 'Tạo nhóm' }).click()
      const form = page.getByRole('form', { name: 'Tạo nhóm mới' })
      await form.getByLabel('Tên nhóm').fill(groupName)
      await form.getByLabel('Tìm cán bộ, giáo viên').fill('editor@demo')
      await form.getByRole('checkbox').first().check()
      await form.getByRole('button', { name: /Tạo nhóm/ }).click()
      await expect(page.getByRole('heading', { name: groupName })).toBeVisible()

      // Biên tập viên mở Tin nhắn trên máy khác
      await login(editor, 'editor@demo.local', '/admin/tin-nhan')
      await editor
        .getByRole('list', { name: 'Các nhóm của tôi' })
        .getByRole('button', { name: new RegExp(groupName) })
        .click()
      await expect(editor.getByText('Chưa có tin nhắn')).toBeVisible()

      await page.getByLabel('Nội dung tin nhắn').fill(hello)
      await page.getByLabel('Nội dung tin nhắn').press('Enter')
      await expect(page.getByRole('list', { name: 'Tin nhắn' }).getByText(hello)).toBeVisible()
      // Tin hiện ngay bên máy kia, không cần tải lại
      await expect(editor.getByRole('list', { name: 'Tin nhắn' }).getByText(hello)).toBeVisible()

      // Trả lời và đã xem
      await editor.getByRole('button', { name: 'Trả lời tin của Phó Hiệu trưởng' }).first().click()
      await editor.getByLabel('Nội dung tin nhắn').fill(reply)
      await editor.getByRole('button', { name: 'Gửi' }).click()
      const replied = page
        .getByRole('list', { name: 'Tin nhắn' })
        .getByRole('listitem')
        .filter({ hasText: reply })
      await expect(replied).toContainText(`Phó Hiệu trưởng: ${hello}`)
      await expect(editor.getByText('Đã xem: Phó Hiệu trưởng')).toBeVisible({ timeout: 20_000 })

      // Thu hồi
      editor.once('dialog', (d) => void d.accept())
      await editor.getByRole('button', { name: 'Thu hồi tin này' }).last().click()
      await expect(page.getByRole('list', { name: 'Tin nhắn' }).getByText(reply)).toHaveCount(0)
      await expect(
        page.getByRole('list', { name: 'Tin nhắn' }).getByText('Tin nhắn đã được thu hồi'),
      ).toBeVisible()
    } finally {
      await editor.context().close()
    }

    // Quản trị viên cấp cao không ở trong nhóm: không thấy nhóm; xem khi khiếu nại thì phải ghi lý do và có nhật ký
    const superadmin = await otherMachine(browser, info)
    try {
      await login(superadmin, 'superadmin@demo.local', '/admin/tin-nhan')
      await expect(superadmin.getByRole('heading', { name: 'Tin nhắn', level: 1 })).toBeVisible()
      await expect(superadmin.getByText(groupName)).toHaveCount(0)
      await superadmin.getByRole('link', { name: 'Xem khi có khiếu nại' }).click()
      await superadmin.getByRole('button', { name: `Xem nhóm ${groupName}` }).click()
      await superadmin.getByLabel('Lý do xem').fill('Kiểm thử E2E khiếu nại')
      await superadmin.getByRole('button', { name: 'Ghi nhật ký và xem' }).click()
      const log = superadmin.getByRole('list', { name: 'Tin nhắn của nhóm' })
      await expect(log.getByText(hello)).toBeVisible()
      await expect(log.getByText(reply)).toBeVisible()
      await expect(log.getByText(/đã thu hồi lúc/)).toBeVisible()
      const [row] = await sql<{ n: string }>(
        `select count(*)::text as n from public.audit_logs where table_name = 'chat_inspections' and summary like $1`,
        [`%${groupName}%`],
      )
      expect(row!.n).toBe('1')
    } finally {
      await superadmin.context().close()
      await sql(`delete from public.chat_groups where name = $1`, [groupName])
    }
  })

  test('biên tập viên không tạo được nhóm; chấm đỏ tin chưa đọc', async ({ page }) => {
    const groupName = `E2E Chấm đỏ ${uniqueSuffix()}`
    await sql(
      `with g as (
         insert into public.chat_groups (name, owner_id)
         select $1, id from public.profiles where email = 'admin@demo.local' returning id
       ), m as (
         insert into public.chat_members (group_id, user_id, last_read_at)
         select g.id, p.id, now() - interval '1 hour' from g, public.profiles p
         where p.email in ('admin@demo.local', 'editor@demo.local') returning group_id
       )
       insert into public.chat_messages (group_id, sender_id, sender_name, content)
       select distinct g.id, p.id, p.full_name, 'Tin chưa đọc' from g, m, public.profiles p where p.email = 'admin@demo.local'`,
      [groupName],
    )
    try {
      await login(page, 'editor@demo.local', '/admin')
      const nav = page.getByRole('link', { name: /Tin nhắn/ }).first()
      await expect(nav).toContainText('1')
      await nav.click()
      await expect(page.getByRole('button', { name: 'Tạo nhóm' })).toHaveCount(0)
      await page.getByRole('button', { name: new RegExp(groupName) }).click()
      await expect(page.getByRole('list', { name: 'Tin nhắn' }).getByText('Tin chưa đọc')).toBeVisible()
      await expect(
        page.getByRole('list', { name: 'Các nhóm của tôi' }).getByText('1', { exact: true }),
      ).toHaveCount(0)
    } finally {
      await sql(`delete from public.chat_groups where name = $1`, [groupName])
    }
  })
  test('bong bóng chat ở trang chủ: tin mới bật hộp báo, thấy ai đang online; khách không thấy', async ({
    page,
    browser,
  }, info) => {
    const groupName = `E2E Bong bóng ${uniqueSuffix()}`
    const text = `Chiều nay họp lúc 14h ${uniqueSuffix()}`
    await sql(
      `with g as (
         insert into public.chat_groups (name, owner_id)
         select $1, id from public.profiles where email = 'admin@demo.local' returning id
       )
       insert into public.chat_members (group_id, user_id)
       select g.id, p.id from g, public.profiles p where p.email in ('admin@demo.local', 'editor@demo.local')`,
      [groupName],
    )
    const editor = await otherMachine(browser, info)
    try {
      await page.goto('/')
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeAttached()
      await expect(page.getByRole('button', { name: /^Tin nhắn/ })).toHaveCount(0)

      await login(page, 'admin@demo.local', '/')
      const bubble = page.getByRole('button', { name: /^Tin nhắn/ })
      await expect(bubble).toBeVisible()

      await login(editor, 'editor@demo.local', `/admin/tin-nhan`)
      await editor.getByRole('button', { name: new RegExp(groupName) }).click()
      // Cả hai đang mở website: bên kia thấy chấm xanh "đang online"
      await expect(editor.getByText('1 đang online')).toBeVisible({ timeout: 15_000 })
      await editor.getByLabel('Nội dung tin nhắn').fill(text)
      await editor.getByLabel('Nội dung tin nhắn').press('Enter')

      // Người đang xem trang chủ thấy hộp báo và số chưa đọc ngay
      const toast = page.getByRole('status').filter({ hasText: text })
      await expect(toast).toContainText(`Giáo viên biên tập · ${groupName}`)
      await expect(bubble).toHaveAccessibleName(/1 tin chưa đọc/)
      await toast.getByRole('button', { name: /Mở tin nhắn/ }).click()
      const dock = page.getByRole('dialog', { name: 'Tin nhắn' })
      await expect(dock.getByRole('list', { name: 'Tin nhắn' }).getByText(text)).toBeVisible()
      await dock.getByLabel('Nội dung tin nhắn').fill('Đã nhận, cảm ơn')
      await dock.getByLabel('Nội dung tin nhắn').press('Enter')
      await expect(editor.getByRole('list', { name: 'Tin nhắn' }).getByText('Đã nhận, cảm ơn')).toBeVisible()

      // Ẩn trạng thái online: bên kia không còn thấy
      await dock.getByRole('button', { name: 'Quay lại danh sách nhóm' }).click()
      await dock.getByRole('button', { name: 'Cài đặt tin nhắn' }).click()
      const hide = dock.getByLabel(/Ẩn trạng thái online/)
      await hide.click()
      await expect(hide).toBeChecked()
      await expect(dock.getByText('Bạn đang ẩn trạng thái online')).toBeVisible()
      await expect(editor.getByText('1 đang online')).toHaveCount(0, { timeout: 15_000 })
    } finally {
      await editor.context().close()
      await sql(`delete from public.chat_groups where name = $1`, [groupName])
      await sql(
        `delete from public.chat_preferences where user_id = (select id from public.profiles where email = 'admin@demo.local')`,
      )
    }
  })
})
