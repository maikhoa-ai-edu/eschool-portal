import { describe, expect, it } from 'vitest'
import {
  candidateSchedule,
  classListText,
  findCandidates,
  formatClock,
  formatExamDate,
  formatWorkTime,
  gradeSubjects,
  sortClasses,
  type ExamCandidate,
  type ExamSession,
} from './schedule'

const session = (over: Partial<ExamSession>): ExamSession => ({
  grade: 10,
  subject: 'Toán',
  exam_date: '2027-01-05',
  period: 'afternoon',
  duration_minutes: 90,
  open_time: '13:15:00',
  start_time: '13:20:00',
  end_time: '14:50:00',
  note: '',
  ...over,
})

const candidate = (over: Partial<ExamCandidate>): ExamCandidate => ({
  id: 'x',
  grade: 10,
  class_name: '10A1',
  full_name: 'Đặng Thị Kiều',
  candidate_number: '10000053',
  rooms: {},
  ...over,
})

describe('định dạng', () => {
  it('ngày có thứ, không lệch múi giờ', () => {
    expect(formatExamDate('2027-01-04')).toBe('Thứ Hai, 04/01/2027')
    expect(formatExamDate('2027-01-09')).toBe('Thứ Bảy, 09/01/2027')
  })
  it('giờ kiểu 7h20', () => {
    expect(formatClock('07:20:00')).toBe('7h20')
    expect(formatClock(null)).toBe('')
    expect(formatWorkTime({ start_time: '07:20:00', end_time: '08:50:00' })).toBe('7h20 – 8h50')
    expect(formatWorkTime({ start_time: '07:20:00', end_time: null })).toBe('7h20')
  })
})

describe('tìm thí sinh', () => {
  const list = [
    candidate({ id: '1', full_name: 'Đặng Thị Kiều', candidate_number: '1' }),
    candidate({ id: '2', full_name: 'Đặng Thị Kiều', candidate_number: '2' }),
    candidate({ id: '3', full_name: 'Nguyễn Hoàng Khang' }),
    candidate({ id: '4', full_name: 'Vũ Minh Khang' }),
  ]
  it('không dấu, không phân biệt hoa thường, thừa khoảng trắng', () => {
    expect(findCandidates(list, '  dang  thi KIEU ').map((c) => c.id)).toEqual(['1', '2'])
  })
  it('ưu tiên khớp cả tên, không thì tìm một phần', () => {
    expect(findCandidates(list, 'vu minh khang').map((c) => c.id)).toEqual(['4'])
    expect(findCandidates(list, 'khang').map((c) => c.id)).toEqual(['3', '4'])
    expect(findCandidates(list, '   ')).toEqual([])
  })
})

it('sắp lớp theo khối rồi số tự nhiên', () => {
  const sorted = sortClasses([
    { grade: 12, class_name: '12A1' },
    { grade: 6, class_name: '6A10' },
    { grade: 6, class_name: '6A2' },
    { grade: 10, class_name: '10A1' },
  ])
  expect(sorted.map((c) => c.class_name)).toEqual(['6A2', '6A10', '10A1', '12A1'])
})

describe('lịch của thí sinh', () => {
  const sessions = [
    session({ subject: 'Địa lí', exam_date: '2027-01-07', start_time: '14:20:00' }),
    session({ subject: 'Ngữ văn', exam_date: '2027-01-04', start_time: '13:20:00' }),
    session({ subject: 'Toán', exam_date: '2027-01-05' }),
    session({ subject: 'Toán', grade: 6, period: 'morning' }),
  ]
  const c = candidate({ rooms: { Toán: 'Phòng 2', 'Ngữ văn': 'Phòng 1' } })

  it('chỉ môn có phòng, đúng khối, theo thời gian', () => {
    const slots = candidateSchedule(c, sessions)
    expect(slots.map((s) => [s.session.subject, s.room])).toEqual([
      ['Ngữ văn', 'Phòng 1'],
      ['Toán', 'Phòng 2'],
    ])
  })

  it('cột môn của danh sách lớp theo thứ tự thi', () => {
    expect(gradeSubjects(10, sessions, [c])).toEqual(['Ngữ văn', 'Toán'])
  })

  it('danh sách dán Zalo gộp phòng khi giống nhau', () => {
    const other = candidate({
      full_name: 'Lê Văn A',
      candidate_number: '9',
      rooms: { 'Ngữ văn': 'Phòng 3', Toán: 'Phòng 3' },
    })
    expect(classListText('10A1', ['Ngữ văn', 'Toán'], [c, other])).toBe(
      [
        'Lớp 10A1 - phòng thi',
        '1. Đặng Thị Kiều - SBD 10000053 - Ngữ văn: Phòng 1; Toán: Phòng 2',
        '2. Lê Văn A - SBD 9 - Phòng 3',
      ].join('\n'),
    )
  })
})
