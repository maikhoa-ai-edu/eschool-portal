import { expect, test } from '@playwright/test'
import { sql } from './db.ts'
import { screenshotPath } from './helpers.ts'

/** Tra cứu phòng thi (0.16.0), dùng kỳ thi mẫu trong seed. */
test('học sinh tra theo họ tên + lớp, giáo viên xem và chia sẻ danh sách lớp', async ({ page }, info) => {
  await page.goto('/tra-cuu-phong-thi')
  await expect(page.getByRole('heading', { name: 'Kiểm tra cuối học kỳ I' })).toBeVisible()

  // Chưa chọn lớp thì nhắc
  await page.getByLabel('Họ và tên').fill('Trần Gia Bảo')
  await page.getByRole('button', { name: 'Tra cứu' }).click()
  await expect(page.getByText('Vui lòng chọn lớp.')).toBeVisible()

  // Không dấu vẫn tìm được; chỉ các môn có phòng, đúng thứ tự thời gian
  await page.getByLabel('Lớp').selectOption('6A1')
  await page.getByLabel('Họ và tên').fill('tran gia bao')
  await page.getByRole('button', { name: 'Tra cứu' }).click()
  const card = page.getByRole('article').filter({ hasText: 'Trần Gia Bảo' })
  await expect(card).toContainText('Số báo danh 60000002')
  await expect(card.getByRole('listitem')).toHaveCount(3)
  await expect(card.getByRole('listitem').first()).toContainText('Ngữ văn')
  await expect(card.getByRole('listitem').first()).toContainText('Mở đề 7h15 · Làm bài 7h20 – 8h50')
  await expect(card.getByRole('listitem').first()).toContainText('Phòng 1')

  // Tên sai lớp thì báo không tìm thấy
  await page.getByLabel('Lớp').selectOption('6A2')
  await page.getByRole('button', { name: 'Tra cứu' }).click()
  await expect(page.getByText('Không tìm thấy "tran gia bao" trong lớp 6A2')).toBeVisible()

  // Trùng tên trong lớp: hiện cả hai, phân biệt bằng số báo danh và phòng
  await page.getByLabel('Lớp').selectOption('10A1')
  await page.getByLabel('Họ và tên').fill('Huỳnh Thị Kiều')
  await page.getByRole('button', { name: 'Tra cứu' }).click()
  await expect(page.getByRole('article')).toHaveCount(2)
  await expect(page.getByRole('article').nth(1)).toContainText('10000003')
  await page.screenshot({ path: screenshotPath('exam-lookup', info), fullPage: true })

  // Danh sách lớp: link chia sẻ giữ lớp đang chọn
  await page.getByRole('tab', { name: 'Danh sách lớp' }).click()
  await expect(page).toHaveURL(/xem=lop/)
  await expect(page).toHaveURL(/lop=10A1/)
  const table = page.getByRole('table')
  await expect(table.getByRole('row')).toHaveCount(4)
  await expect(table.getByRole('columnheader')).toHaveText([
    'STT',
    'Họ và tên',
    'SBD',
    'Ngữ văn',
    'Toán',
    'Vật lí',
  ])
  await expect(table.getByRole('row').nth(3)).toContainText('Phòng 3')
  await expect(page.getByText('Lịch thi khối 10')).toBeVisible()

  await page.reload()
  await expect(page.getByRole('tab', { name: 'Danh sách lớp' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(4)
})

test('kỳ thi hết hạn thì khách không còn thấy', async ({ page }) => {
  const id = '00000000-0000-0000-0000-0000000000e1'
  await sql(`update public.exams set visible_until = now() - interval '1 minute' where id = $1`, [id])
  try {
    await page.goto('/tra-cuu-phong-thi')
    await expect(page.getByText('Hiện chưa có kỳ thi để tra cứu')).toBeVisible()
  } finally {
    await sql(`update public.exams set visible_until = now() + interval '30 days' where id = $1`, [id])
  }
})
