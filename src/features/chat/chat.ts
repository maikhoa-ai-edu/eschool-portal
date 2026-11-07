/** Phần tính toán thuần của tin nhắn nhóm (không gọi mạng), có unit test. */

export const RECALL_WINDOW_MS = 24 * 60 * 60 * 1000

export const CHAT_EMOJIS = [
  '👍',
  '❤️',
  '😀',
  '😂',
  '🥰',
  '😊',
  '😮',
  '😢',
  '🙏',
  '👏',
  '🎉',
  '💪',
  '✅',
  '❌',
  '⭐',
  '🔥',
  '📌',
  '📅',
  '📚',
  '✍️',
  '🌸',
  '☕',
  '👌',
  '🤝',
] as const

/** Còn thu hồi được không: tin của mình, chưa thu hồi, gửi chưa quá 24 giờ. */
export function canRecall(
  message: { sender_id: string | null; created_at: string; recalled_at: string | null },
  userId: string | null | undefined,
  now = Date.now(),
): boolean {
  if (!userId || message.sender_id !== userId || message.recalled_at) return false
  return now - new Date(message.created_at).getTime() < RECALL_WINDOW_MS
}

/** Người khác đã đọc tới tin này (last_read_at không sớm hơn lúc gửi). */
export function seenBy<M extends { user_id: string; full_name: string; last_read_at: string }>(
  members: M[],
  message: { created_at: string; sender_id: string | null },
): M[] {
  const sentAt = new Date(message.created_at).getTime()
  return members.filter(
    (m) => m.user_id !== message.sender_id && new Date(m.last_read_at).getTime() >= sentAt,
  )
}

/** "Đã xem: Hoa, Minh +3" */
export function seenLabel(names: string[], shown = 2): string {
  if (names.length === 0) return ''
  const head = names.slice(0, shown).join(', ')
  const rest = names.length - shown
  return `Đã xem: ${head}${rest > 0 ? ` +${rest}` : ''}`
}

/** Khóa ngày theo giờ máy người xem, để chèn dải "Hôm nay", "Hôm qua", ngày cụ thể giữa các tin. */
export function dayKey(value: string): string {
  const d = new Date(value)
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

export function dayLabel(value: string, now = new Date()): string {
  const d = new Date(value)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const that = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const diff = Math.round((today - that) / 86_400_000)
  if (diff === 0) return 'Hôm nay'
  if (diff === 1) return 'Hôm qua'
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
}

export function timeLabel(value: string): string {
  const d = new Date(value)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/** Tin liền nhau của cùng một người trong vòng 5 phút thì gộp: không lặp tên và ảnh đại diện. */
export function isContinuation(
  prev: { sender_id: string | null; created_at: string } | undefined,
  message: { sender_id: string | null; created_at: string },
): boolean {
  if (!prev || prev.sender_id !== message.sender_id) return false
  if (dayKey(prev.created_at) !== dayKey(message.created_at)) return false
  return new Date(message.created_at).getTime() - new Date(prev.created_at).getTime() < 5 * 60_000
}

/** Gộp các trang (mới tới cũ) thành một danh sách từ cũ tới mới, bỏ trùng theo id. */
export function flattenPages<T extends { id: string; created_at: string }>(pages: T[][]): T[] {
  const byId = new Map<string, T>()
  for (const page of pages) for (const m of page) byId.set(m.id, m)
  return [...byId.values()].sort((a, b) => a.created_at.localeCompare(b.created_at))
}

/** Dòng xem trước ở danh sách nhóm. */
export function previewText(group: {
  last_content: string | null
  last_sender_name: string | null
  last_recalled: boolean
  last_message_at: string | null
}): string {
  if (!group.last_message_at) return 'Chưa có tin nhắn'
  const who = group.last_sender_name ? `${group.last_sender_name}: ` : ''
  return group.last_recalled ? `${who}Tin nhắn đã được thu hồi` : `${who}${group.last_content ?? ''}`
}
