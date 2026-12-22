import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { ClipboardList, Copy, Link2, Printer, Search, UserRound } from 'lucide-react'
import { PublicPageHeader, PublicQueryState } from '@/components/content/PublicPage'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Field } from '@/components/ui/Field'
import { SelectField } from '@/components/ui/FormControls'
import { cn } from '@/lib/cn'
import { usePageTitle } from '@/lib/use-page-title'
import { EXAMS_KEY, fetchClassCandidates, fetchExamClasses, fetchExamSessions, fetchPublicExams } from './api'
import {
  candidateSchedule,
  classListText,
  findCandidates,
  formatExamDate,
  formatWorkTime,
  formatClock,
  gradeSubjects,
  periodLabel,
  sortSessions,
  type ExamCandidate,
  type ExamClass,
  type ExamSession,
} from './schedule'

type View = 'hoc-sinh' | 'lop'

export function ExamLookupPage() {
  usePageTitle('Tra cứu phòng thi')
  const [params, setParams] = useSearchParams()
  const exams = useQuery({ queryKey: [...EXAMS_KEY, 'public'], queryFn: fetchPublicExams })
  const list = exams.data ?? []
  const exam = list.find((e) => e.id === params.get('ky')) ?? list[0]
  const view: View = params.get('xem') === 'lop' ? 'lop' : 'hoc-sinh'
  const className = params.get('lop') ?? ''

  const classes = useQuery({
    queryKey: [...EXAMS_KEY, 'classes', exam?.id],
    queryFn: () => fetchExamClasses(exam!.id),
    enabled: Boolean(exam),
  })
  const sessions = useQuery({
    queryKey: [...EXAMS_KEY, 'sessions', exam?.id],
    queryFn: () => fetchExamSessions(exam!.id),
    enabled: Boolean(exam),
  })

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    setParams(next, { replace: true })
  }

  return (
    <div>
      <PublicPageHeader title="Tra cứu phòng thi" crumbs={[{ label: 'Tra cứu phòng thi' }]} />
      <PublicQueryState isPending={exams.isPending} error={exams.error} />
      {exams.data && !exam && (
        <EmptyState icon={ClipboardList} title="Hiện chưa có kỳ thi để tra cứu">
          Danh sách phòng thi sẽ được đăng trước mỗi kỳ kiểm tra.
        </EmptyState>
      )}
      {exam && (
        <section className="space-y-5 rounded-xl bg-surface p-4 shadow-sm sm:p-6">
          <div className="space-y-2">
            {list.length > 1 ? (
              <SelectField
                label="Kỳ thi"
                className="print:hidden"
                value={exam.id}
                options={list.map((e) => ({ value: e.id, label: e.title }))}
                onChange={(e) => update({ ky: e.target.value, lop: null })}
              />
            ) : (
              <h2 className="text-xl font-bold text-primary">{exam.title}</h2>
            )}
            {exam.note && <p className="whitespace-pre-line text-sm text-muted">{exam.note}</p>}
          </div>

          <div
            role="tablist"
            aria-label="Cách tra cứu"
            className="flex gap-2 border-b border-border print:hidden"
          >
            {(
              [
                ['hoc-sinh', 'Tra cứu học sinh', UserRound],
                ['lop', 'Danh sách lớp', ClipboardList],
              ] as const
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={view === key}
                onClick={() => update({ xem: key === 'lop' ? 'lop' : null })}
                className={cn(
                  '-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-semibold',
                  view === key
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted hover:text-text',
                )}
              >
                <Icon className="h-4 w-4" aria-hidden /> {label}
              </button>
            ))}
          </div>

          <PublicQueryState
            isPending={classes.isPending || sessions.isPending}
            error={classes.error ?? sessions.error}
          />
          {classes.data && sessions.data && (
            <div role="tabpanel">
              {view === 'hoc-sinh' ? (
                <StudentLookup
                  examId={exam.id}
                  classes={classes.data}
                  sessions={sessions.data}
                  className={className}
                  onClassChange={(lop) => update({ lop })}
                />
              ) : (
                <ClassList
                  examId={exam.id}
                  classes={classes.data}
                  sessions={sessions.data}
                  className={className}
                  onClassChange={(lop) => update({ lop })}
                />
              )}
            </div>
          )}
        </section>
      )}
    </div>
  )
}

function classOptions(classes: ExamClass[]) {
  return classes.map((c) => ({
    value: c.class_name,
    label: `${c.class_name} (${c.candidate_count} học sinh)`,
  }))
}

function StudentLookup({
  examId,
  classes,
  sessions,
  className,
  onClassChange,
}: {
  examId: string
  classes: ExamClass[]
  sessions: ExamSession[]
  className: string
  onClassChange: (lop: string) => void
}) {
  const [name, setName] = useState('')
  const [submitted, setSubmitted] = useState<{ name: string; className: string } | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const roster = useQuery({
    queryKey: [...EXAMS_KEY, 'candidates', examId, submitted?.className],
    queryFn: () => fetchClassCandidates(examId, submitted!.className),
    enabled: Boolean(submitted),
  })
  const found = submitted && roster.data ? findCandidates(roster.data, submitted.name) : []

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!className) return setFormError('Vui lòng chọn lớp.')
    if (!name.trim()) return setFormError('Vui lòng nhập họ tên.')
    setFormError(null)
    setSubmitted({ name, className })
  }

  return (
    <div className="space-y-5">
      <form onSubmit={submit} noValidate className="grid gap-3 sm:grid-cols-[11rem_1fr_auto] sm:items-start">
        <SelectField
          label="Lớp"
          placeholder="Chọn lớp"
          value={className}
          options={classOptions(classes)}
          onChange={(e) => onClassChange(e.target.value)}
        />
        <Field
          label="Họ và tên"
          placeholder="Ví dụ: Nguyễn Văn An"
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
          hint="Gõ có dấu hoặc không dấu đều được."
        />
        <Button type="submit" className="sm:mt-7">
          <Search className="h-4 w-4" aria-hidden /> Tra cứu
        </Button>
      </form>
      {formError && <Alert tone="warning" title={formError} />}
      <PublicQueryState isPending={Boolean(submitted) && roster.isPending} error={roster.error} />
      {submitted && roster.data && found.length === 0 && (
        <Alert
          tone="warning"
          title={`Không tìm thấy "${submitted.name.trim()}" trong lớp ${submitted.className}`}
        >
          Kiểm tra lại họ tên và lớp, hoặc xem cả lớp ở thẻ Danh sách lớp.
        </Alert>
      )}
      {found.map((c) => (
        <CandidateCard key={c.id} candidate={c} sessions={sessions} />
      ))}
    </div>
  )
}

function CandidateCard({ candidate, sessions }: { candidate: ExamCandidate; sessions: ExamSession[] }) {
  const slots = candidateSchedule(candidate, sessions)
  return (
    <article className="overflow-hidden rounded-xl border border-border">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 bg-primary/5 px-4 py-3">
        <h3 className="text-lg font-bold text-primary">{candidate.full_name}</h3>
        <p className="text-sm">
          Lớp <strong>{candidate.class_name}</strong> · Số báo danh{' '}
          <strong className="text-base">{candidate.candidate_number || '—'}</strong>
        </p>
      </header>
      {slots.length === 0 ? (
        <p className="px-4 py-3 text-sm text-muted">Chưa có lịch thi của khối {candidate.grade}.</p>
      ) : (
        <ol className="divide-y divide-border">
          {slots.map(({ session, room }) => (
            <li
              key={session.subject}
              className="grid gap-1 px-4 py-3 sm:grid-cols-[12rem_1fr_auto] sm:items-center"
            >
              <p className="text-sm">
                <span className="font-semibold">{formatExamDate(session.exam_date)}</span>
                <span className="block text-muted">Buổi {periodLabel(session.period).toLowerCase()}</span>
              </p>
              <p className="text-sm">
                <span className="font-semibold">{session.subject}</span>
                {session.duration_minutes && (
                  <span className="text-muted"> · {session.duration_minutes} phút</span>
                )}
                <span className="block text-muted">
                  {session.open_time && `Mở đề ${formatClock(session.open_time)} · `}
                  Làm bài {formatWorkTime(session)}
                </span>
                {session.note && <span className="block text-muted">{session.note}</span>}
              </p>
              <p className="text-base font-bold text-accent-strong sm:text-right">{room}</p>
            </li>
          ))}
        </ol>
      )}
    </article>
  )
}

function ClassList({
  examId,
  classes,
  sessions,
  className,
  onClassChange,
}: {
  examId: string
  classes: ExamClass[]
  sessions: ExamSession[]
  className: string
  onClassChange: (lop: string) => void
}) {
  const [copied, setCopied] = useState<string | null>(null)
  const roster = useQuery({
    queryKey: [...EXAMS_KEY, 'candidates', examId, className],
    queryFn: () => fetchClassCandidates(examId, className),
    enabled: Boolean(className),
  })
  const candidates = roster.data ?? []
  const grade = classes.find((c) => c.class_name === className)?.grade ?? candidates[0]?.grade
  const subjects = grade ? gradeSubjects(grade, sessions, candidates) : []
  const gradeSessions = grade
    ? sortSessions(sessions.filter((s) => s.grade === grade && subjects.includes(s.subject)))
    : []

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(what)
    } catch {
      setCopied(null)
    }
  }

  return (
    <div className="space-y-5">
      <div className="max-w-xs print:hidden">
        <SelectField
          label="Lớp"
          placeholder="Chọn lớp"
          value={className}
          options={classOptions(classes)}
          onChange={(e) => {
            setCopied(null)
            onClassChange(e.target.value)
          }}
        />
      </div>
      <PublicQueryState isPending={Boolean(className) && roster.isPending} error={roster.error} />
      {className && roster.data && (
        <>
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void copy(classListText(className, subjects, candidates), 'list')}
            >
              <Copy className="h-4 w-4" aria-hidden /> Sao chép danh sách
            </Button>
            <Button variant="outline" size="sm" onClick={() => void copy(window.location.href, 'link')}>
              <Link2 className="h-4 w-4" aria-hidden /> Sao chép liên kết
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden /> In
            </Button>
            {copied && (
              <span role="status" className="self-center text-sm text-success">
                {copied === 'list' ? 'Đã sao chép danh sách, dán vào Zalo được.' : 'Đã sao chép liên kết.'}
              </span>
            )}
          </div>

          <h3 className="text-lg font-bold text-primary">
            Lớp {className} · {candidates.length} học sinh
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] border-collapse text-sm">
              <thead>
                <tr className="bg-primary text-left text-white">
                  <th scope="col" className="w-12 p-2 font-semibold">
                    STT
                  </th>
                  <th scope="col" className="p-2 font-semibold">
                    Họ và tên
                  </th>
                  <th scope="col" className="p-2 font-semibold">
                    SBD
                  </th>
                  {subjects.map((s) => (
                    <th key={s} scope="col" className="p-2 font-semibold">
                      {s}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {candidates.map((c, i) => (
                  <tr key={c.id} className="border-b border-border even:bg-bg">
                    <td className="p-2 text-muted">{i + 1}</td>
                    <td className="p-2 font-medium">{c.full_name}</td>
                    <td className="p-2 tabular-nums">{c.candidate_number}</td>
                    {subjects.map((s) => (
                      <td key={s} className="whitespace-nowrap p-2">
                        {c.rooms[s] ?? <span className="text-muted">—</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {gradeSessions.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-bold text-primary">Lịch thi khối {grade}</h3>
              <ul className="space-y-1 text-sm">
                {gradeSessions.map((s) => (
                  <li key={s.subject}>
                    <span className="font-semibold">{formatExamDate(s.exam_date)}</span>, buổi{' '}
                    {periodLabel(s.period).toLowerCase()}: {s.subject}
                    {s.duration_minutes && ` (${s.duration_minutes} phút)`}, làm bài {formatWorkTime(s)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  )
}
