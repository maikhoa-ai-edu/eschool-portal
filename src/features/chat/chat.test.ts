import { describe, expect, it } from 'vitest'
import { canRecall, dayLabel, flattenPages, isContinuation, previewText, seenBy, seenLabel } from './chat'

describe('tin nhắn nhóm', () => {
  const now = new Date('2026-11-20T10:00:00').getTime()

  it('chỉ thu hồi tin của mình trong 24 giờ', () => {
    const mine = { sender_id: 'u1', created_at: '2026-11-20T09:00:00', recalled_at: null }
    expect(canRecall(mine, 'u1', now)).toBe(true)
    expect(canRecall(mine, 'u2', now)).toBe(false)
    expect(canRecall({ ...mine, created_at: '2026-11-19T09:59:00' }, 'u1', now)).toBe(false)
    expect(canRecall({ ...mine, recalled_at: '2026-11-20T09:01:00' }, 'u1', now)).toBe(false)
  })

  it('đã xem: người khác đọc tới tin, không tính người gửi', () => {
    const members = [
      { user_id: 'u1', full_name: 'Hoa', last_read_at: '2026-11-20T09:05:00' },
      { user_id: 'u2', full_name: 'Minh', last_read_at: '2026-11-20T09:05:00' },
      { user_id: 'u3', full_name: 'Lan', last_read_at: '2026-11-20T08:00:00' },
    ]
    const seen = seenBy(members, { sender_id: 'u1', created_at: '2026-11-20T09:00:00' })
    expect(seen.map((m) => m.full_name)).toEqual(['Minh'])
    expect(seenLabel(['Hoa', 'Minh', 'Lan', 'Tú'])).toBe('Đã xem: Hoa, Minh +2')
    expect(seenLabel([])).toBe('')
  })

  it('nhãn ngày', () => {
    const today = new Date('2026-11-20T10:00:00')
    expect(dayLabel('2026-11-20T07:00:00', today)).toBe('Hôm nay')
    expect(dayLabel('2026-11-19T23:00:00', today)).toBe('Hôm qua')
    expect(dayLabel('2026-11-02T08:00:00', today)).toBe('02/11/2026')
  })

  it('gộp tin liền nhau của cùng người trong 5 phút', () => {
    const a = { sender_id: 'u1', created_at: '2026-11-20T09:00:00' }
    expect(isContinuation(a, { sender_id: 'u1', created_at: '2026-11-20T09:04:00' })).toBe(true)
    expect(isContinuation(a, { sender_id: 'u1', created_at: '2026-11-20T09:06:00' })).toBe(false)
    expect(isContinuation(a, { sender_id: 'u2', created_at: '2026-11-20T09:01:00' })).toBe(false)
    expect(isContinuation(undefined, a)).toBe(false)
  })

  it('gộp trang thành danh sách cũ tới mới, bỏ trùng', () => {
    const pages = [
      [
        { id: 'c', created_at: '2026-11-20T09:03:00' },
        { id: 'b', created_at: '2026-11-20T09:02:00' },
      ],
      [
        { id: 'b', created_at: '2026-11-20T09:02:00' },
        { id: 'a', created_at: '2026-11-20T09:01:00' },
      ],
    ]
    expect(flattenPages(pages).map((m) => m.id)).toEqual(['a', 'b', 'c'])
  })

  it('xem trước tin cuối', () => {
    const base = {
      last_content: 'Họp tổ 14h',
      last_sender_name: 'Hoa',
      last_recalled: false,
      last_message_at: 'x',
    }
    expect(previewText(base)).toBe('Hoa: Họp tổ 14h')
    expect(previewText({ ...base, last_recalled: true })).toBe('Hoa: Tin nhắn đã được thu hồi')
    expect(previewText({ ...base, last_message_at: null })).toBe('Chưa có tin nhắn')
  })
})
