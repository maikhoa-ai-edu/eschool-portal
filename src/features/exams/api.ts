import { getSupabase } from '@/lib/supabase'
import { sortClasses, type ExamCandidate, type ExamClass, type ExamSession } from './schedule'

export const EXAMS_KEY = ['exams'] as const

export interface ExamSummary {
  id: string
  title: string
  note: string
  visible_until: string | null
}

/** Kỳ thi khách xem được (RLS lọc theo trạng thái và hạn hiển thị), mới nhất trước. */
export async function fetchPublicExams(): Promise<ExamSummary[]> {
  const { data, error } = await getSupabase()
    .from('exams')
    .select('id, title, note, visible_until')
    .eq('status', 'published')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function fetchExamClasses(examId: string): Promise<ExamClass[]> {
  const { data, error } = await getSupabase()
    .from('exam_classes')
    .select('grade, class_name, candidate_count')
    .eq('exam_id', examId)
  if (error) throw error
  return sortClasses(
    data.flatMap((c) =>
      c.grade !== null && c.class_name !== null
        ? [{ grade: c.grade, class_name: c.class_name, candidate_count: c.candidate_count ?? 0 }]
        : [],
    ),
  )
}

export async function fetchExamSessions(examId: string): Promise<ExamSession[]> {
  const { data, error } = await getSupabase()
    .from('exam_sessions')
    .select('grade, subject, exam_date, period, duration_minutes, open_time, start_time, end_time, note')
    .eq('exam_id', examId)
  if (error) throw error
  return data
}

function toRooms(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  return Object.fromEntries(
    Object.entries(value).filter(
      (e): e is [string, string] => typeof e[1] === 'string' && e[1].trim() !== '',
    ),
  )
}

export async function fetchClassCandidates(examId: string, className: string): Promise<ExamCandidate[]> {
  const { data, error } = await getSupabase()
    .from('exam_candidates')
    .select('id, grade, class_name, full_name, candidate_number, rooms')
    .eq('exam_id', examId)
    .eq('class_name', className)
    .order('sort_order')
    .order('full_name')
  if (error) throw error
  return data.map((c) => ({ ...c, rooms: toRooms(c.rooms) }))
}
