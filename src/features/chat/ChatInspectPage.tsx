import { useState, type FormEvent } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ShieldAlert } from 'lucide-react'
import { AdminPageHeader, Panel, QueryState, TableCard } from '@/components/admin/AdminPage'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { toVietnameseError } from '@/lib/errors'
import { formatDateTime } from '@/lib/format'
import { CHAT_KEY, fetchGroupsForInspection, inspectChatGroup, type InspectionGroup } from './api'

/**
 * Quản trị viên cấp cao xem nội dung một nhóm khi có khiếu nại. Phải ghi lý do; mỗi lần xem ghi vào Nhật ký.
 * Chỉ đọc, không nhắn được, không lưu lại trên máy.
 */
export function ChatInspectPage() {
  const groups = useQuery({ queryKey: [...CHAT_KEY, 'inspection'], queryFn: fetchGroupsForInspection })
  const [target, setTarget] = useState<InspectionGroup | null>(null)
  const [reason, setReason] = useState('')
  const inspect = useMutation({ mutationFn: () => inspectChatGroup(target!.id, reason) })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (target && reason.trim().length >= 5) inspect.mutate()
  }
  const close = () => {
    setTarget(null)
    setReason('')
    inspect.reset()
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Xem tin nhắn khi có khiếu nại"
        description="Chỉ dùng khi có khiếu nại hoặc sự cố cần xác minh. Mỗi lần xem ghi vào Nhật ký: ai xem, nhóm nào, lý do."
        backTo="/admin/tin-nhan"
        backLabel="Quay lại Tin nhắn"
      />

      {target ? (
        <Panel title={`Nhóm "${target.name}"`}>
          {inspect.data ? (
            <>
              <Alert tone="warning" title="Đã ghi vào Nhật ký">
                Lý do: {reason}. Hiện 500 tin gần nhất, gồm cả nội dung gốc của tin đã thu hồi.
              </Alert>
              {inspect.data.length === 0 ? (
                <p className="text-sm text-muted">Nhóm chưa có tin nhắn.</p>
              ) : (
                <ol className="space-y-2" aria-label="Tin nhắn của nhóm">
                  {[...inspect.data].reverse().map((m) => (
                    <li key={m.id} className="rounded-lg border border-border px-3 py-2 text-sm">
                      <p className="text-xs text-muted">
                        <strong className="text-text">{m.sender_name || 'Không rõ'}</strong> ·{' '}
                        {formatDateTime(m.created_at)}
                        {m.recalled_at && (
                          <span className="ml-1 font-semibold text-danger">
                            · đã thu hồi lúc {formatDateTime(m.recalled_at)}
                          </span>
                        )}
                      </p>
                      <p className="mt-1 whitespace-pre-wrap break-words">{m.content}</p>
                    </li>
                  ))}
                </ol>
              )}
              <Button variant="outline" onClick={close}>
                Đóng
              </Button>
            </>
          ) : (
            <form onSubmit={submit} className="space-y-3">
              <Field
                label="Lý do xem"
                placeholder="Ví dụ: Phụ huynh khiếu nại ngày 20/11 về nội dung trao đổi của tổ"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={500}
                hint="Ít nhất 5 ký tự. Lý do được ghi vào Nhật ký."
                required
              />
              {inspect.error && <Alert tone="danger">{toVietnameseError(inspect.error)}</Alert>}
              <div className="flex gap-2">
                <Button
                  type="submit"
                  variant="danger"
                  loading={inspect.isPending}
                  disabled={reason.trim().length < 5}
                >
                  <ShieldAlert className="h-4 w-4" aria-hidden /> Ghi nhật ký và xem
                </Button>
                <Button variant="ghost" onClick={close}>
                  Hủy
                </Button>
              </div>
            </form>
          )}
        </Panel>
      ) : (
        <>
          <QueryState isPending={groups.isPending} error={groups.error} />
          {groups.data && groups.data.length === 0 && <p className="text-sm text-muted">Chưa có nhóm nào.</p>}
          {groups.data && groups.data.length > 0 && (
            <TableCard>
              <thead>
                <tr>
                  <th>Nhóm</th>
                  <th>Trưởng nhóm</th>
                  <th>Số người</th>
                  <th>Tin gần nhất</th>
                  <th aria-label="Thao tác" />
                </tr>
              </thead>
              <tbody>
                {groups.data.map((g) => (
                  <tr key={g.id}>
                    <td className="font-semibold">{g.name}</td>
                    <td>{g.owner_name ?? '—'}</td>
                    <td>{g.member_count}</td>
                    <td>{g.last_message_at ? formatDateTime(g.last_message_at) : 'Chưa có'}</td>
                    <td className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setTarget(g)}
                        aria-label={`Xem nhóm ${g.name}`}
                      >
                        Xem
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableCard>
          )}
        </>
      )}
    </div>
  )
}
