import { removeDiacritics } from '@/lib/slug'

export type ExamPeriod = 'morning' | 'afternoon' | 'evening'

export interface ExamSession {
  grade: number
  subject: string
  exam_date: string
  period: string
  duration_minutes: number | null
  open_time: string | null
  start_time: string | null
  end_time: string | null
  note: string
}

export interface ExamCandidate {
  id: string
  grade: number
  class_name: string
  full_name: string
  candidate_number: string
  rooms: Record<string, string>
}

export interface ExamClass {
  grade: number
  class_name: string
  candidate_count: number
}

export interface CandidateSlot {
  session: ExamSession
  room: string
}

const PERIOD_LABELS: Record<ExamPeriod, string> = { morning: 'Sáng', afternoon: 'Chiều', evening: 'Tối' }
const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']

export function periodLabel(period: string): string {
  return PERIOD_LABELS[period as ExamPeriod] ?? period
}

/** "2027-01-04" → "Thứ Hai, 04/01/2027" (ngày lịch, không lệch múi giờ). */
export function formatExamDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]!
  return `${weekday}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`
}

/** "07:20:00" → "7h20" */
export function formatClock(time: string | null): string {
  if (!time) return ''
  const [h, m] = time.split(':')
  return `${Number(h)}h${m ?? '00'}`
}

/** Khoảng giờ làm bài, vd "7h20 – 8h50"; thiếu giờ kết thúc thì chỉ ghi giờ bắt đầu. */
export function formatWorkTime(session: Pick<ExamSession, 'start_time' | 'end_time'>): string {
  const start = formatClock(session.start_time)
  const end = formatClock(session.end_time)
  return start && end ? `${start} – ${end}` : start || end
}

/** Chuẩn hóa tên để so khớp: bỏ dấu, chữ thường, gộp khoảng trắng. */
export function normalizeName(name: string): string {
  return removeDiacritics(name).toLowerCase().replace(/\s+/g, ' ').trim()
}

/** Tìm theo họ tên trong một lớp: khớp cả tên hoặc một phần (không cần dấu). */
export function findCandidates(candidates: ExamCandidate[], query: string): ExamCandidate[] {
  const q = normalizeName(query)
  if (!q) return []
  const exact = candidates.filter((c) => normalizeName(c.full_name) === q)
  if (exact.length > 0) return exact
  return candidates.filter((c) => normalizeName(c.full_name).includes(q))
}

/** 6A1 < 6A2 < ... < 10A1 < 12A4: theo khối, rồi theo tên lớp có so số tự nhiên. */
export function sortClasses<T extends { grade: number; class_name: string }>(classes: T[]): T[] {
  const collator = new Intl.Collator('vi', { numeric: true })
  return [...classes].sort((a, b) => a.grade - b.grade || collator.compare(a.class_name, b.class_name))
}

function sessionKey(s: ExamSession): string {
  return `${s.exam_date} ${s.start_time ?? s.open_time ?? ''}`
}

export function sortSessions(sessions: ExamSession[]): ExamSession[] {
  return [...sessions].sort((a, b) => sessionKey(a).localeCompare(sessionKey(b)))
}

/** Lịch thi của một thí sinh: chỉ các môn có phòng thi, theo thứ tự thời gian. */
export function candidateSchedule(candidate: ExamCandidate, sessions: ExamSession[]): CandidateSlot[] {
  return sortSessions(sessions.filter((s) => s.grade === candidate.grade && candidate.rooms[s.subject])).map(
    (session) => ({ session, room: candidate.rooms[session.subject]! }),
  )
}

/** Môn có trong lịch của khối, theo thứ tự thi; dùng làm cột của danh sách lớp. */
export function gradeSubjects(grade: number, sessions: ExamSession[], candidates: ExamCandidate[]): string[] {
  const used = new Set(candidates.flatMap((c) => Object.keys(c.rooms)))
  return sortSessions(sessions.filter((s) => s.grade === grade && used.has(s.subject))).map((s) => s.subject)
}

/** Danh sách lớp dạng chữ để dán vào Zalo. */
export function classListText(className: string, subjects: string[], candidates: ExamCandidate[]): string {
  const lines = candidates.map((c, i) => {
    const rooms = subjects.filter((s) => c.rooms[s]).map((s) => `${s}: ${c.rooms[s]}`)
    const sameRoom = new Set(rooms.map((r) => r.split(': ')[1]))
    const roomText = sameRoom.size === 1 ? [...sameRoom][0]! : rooms.join('; ')
    return `${i + 1}. ${c.full_name} - SBD ${c.candidate_number} - ${roomText}`
  })
  return [`Lớp ${className} - phòng thi`, ...lines].join('\n')
}
