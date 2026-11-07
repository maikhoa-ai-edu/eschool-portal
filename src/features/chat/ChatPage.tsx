import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query'
import {
  ArrowLeft,
  Crown,
  LogOut,
  MessagesSquare,
  Pencil,
  Plus,
  Reply,
  SendHorizontal,
  ShieldAlert,
  Smile,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { confirmAction } from '@/components/admin/confirm'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { CountBadge } from '@/components/ui/CountBadge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Field } from '@/components/ui/Field'
import { Spinner } from '@/components/ui/Spinner'
import { ROLE_LABELS, useAuth, type Role } from '@/features/auth/auth-context'
import { avatarColor, initials } from '@/features/comments/thread'
import { useSite } from '@/features/site/site-context'
import { ADMIN_NOTICES_QUERY_KEY } from '@/layouts/admin/admin-notices'
import { cn } from '@/lib/cn'
import { toVietnameseError } from '@/lib/errors'
import { formatRelativeTime } from '@/lib/format'
import {
  CHAT_GROUPS_KEY,
  CHAT_KEY,
  CHAT_PAGE_SIZE,
  chatMembersKey,
  chatMessagesKey,
  createChatGroup,
  deleteChatGroup,
  fetchChatMembers,
  fetchChatMessages,
  fetchMyChatGroups,
  inviteChatMembers,
  markChatRead,
  MESSAGE_MAX_LENGTH,
  recallChatMessage,
  removeChatMember,
  renameChatGroup,
  searchChatStaff,
  sendChatMessage,
  subscribeChatMessages,
  transferChatOwner,
  type ChatGroupSummary,
  type ChatMember,
  type ChatMessage,
} from './api'
import { ChatSettings, OnlineStrip } from './ChatSettings'
import { ChatPresenceProvider } from './presence'
import { useChatAlerts, useOnline } from './runtime'
import {
  canRecall,
  CHAT_EMOJIS,
  dayKey,
  dayLabel,
  flattenPages,
  isContinuation,
  previewText,
  seenBy,
  seenLabel,
  timeLabel,
} from './chat'

/** Giờ hiện tại, cập nhật mỗi phút (nút Thu hồi tự ẩn khi quá 24 giờ). */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  return now
}

const roleLabel = (role: string | null) => (role ? (ROLE_LABELS[role as Role] ?? role) : '')

function Avatar({
  name,
  small = false,
  online = false,
}: {
  name: string
  small?: boolean
  online?: boolean
}) {
  return (
    <span className="relative shrink-0">
      <span
        aria-hidden
        className={cn(
          'flex items-center justify-center rounded-full font-bold text-white',
          small ? 'h-7 w-7 text-[11px]' : 'h-10 w-10 text-xs',
        )}
        style={{ backgroundColor: avatarColor(name || '?') }}
      >
        {initials(name || '?')}
      </span>
      {online && (
        <span
          className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-success ring-2 ring-surface"
          role="img"
          aria-label="đang online"
        />
      )}
    </span>
  )
}

// ---------------------------------------------------------------------------
// Chọn cán bộ (tạo nhóm, mời thêm)
// ---------------------------------------------------------------------------

function StaffPicker({
  exclude,
  selected,
  onChange,
}: {
  exclude: Set<string>
  selected: Map<string, string>
  onChange: (next: Map<string, string>) => void
}) {
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query), 250)
    return () => window.clearTimeout(timer)
  }, [query])
  const staff = useQuery({
    queryKey: [...CHAT_KEY, 'staff', debounced],
    queryFn: () => searchChatStaff(debounced),
  })
  const toggle = (id: string, name: string) => {
    const next = new Map(selected)
    if (next.has(id)) next.delete(id)
    else next.set(id, name)
    onChange(next)
  }
  const options = (staff.data ?? []).filter((s) => !exclude.has(s.id))
  return (
    <div className="space-y-2">
      <Field
        label="Tìm cán bộ, giáo viên"
        placeholder="Gõ tên hoặc email"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {selected.size > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Đã chọn">
          {[...selected].map(([id, name]) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => toggle(id, name)}
                className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary"
                aria-label={`Bỏ chọn ${name}`}
              >
                {name} <X className="h-3 w-3" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="max-h-56 overflow-y-auto rounded-lg border border-border">
        {staff.isPending ? (
          <div className="flex justify-center py-4">
            <Spinner className="h-5 w-5" />
          </div>
        ) : options.length === 0 ? (
          <p className="px-3 py-3 text-sm text-muted">Không tìm thấy ai phù hợp.</p>
        ) : (
          <ul>
            {options.map((s) => (
              <li key={s.id} className="border-b border-border last:border-0">
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-bg">
                  <input
                    type="checkbox"
                    checked={selected.has(s.id)}
                    onChange={() => toggle(s.id, s.full_name || s.email)}
                    className="h-4 w-4 accent-primary"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{s.full_name || s.email}</span>
                    <span className="block truncate text-xs text-muted">
                      {roleLabel(s.role)} · {s.email}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function NewGroupForm({ onCreated, onCancel }: { onCreated: (id: string) => void; onCancel: () => void }) {
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [selected, setSelected] = useState<Map<string, string>>(new Map())
  const create = useMutation({
    mutationFn: () => createChatGroup(name, [...selected.keys()]),
    onSuccess: async (id) => {
      await queryClient.invalidateQueries({ queryKey: CHAT_GROUPS_KEY })
      onCreated(id)
    },
  })
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (name.trim()) create.mutate()
  }
  return (
    <form
      onSubmit={submit}
      className="flex h-full flex-col gap-4 overflow-y-auto p-4"
      aria-label="Tạo nhóm mới"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold">Tạo nhóm mới</h2>
        <button
          type="button"
          onClick={onCancel}
          className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-bg"
          aria-label="Đóng"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <Field
        label="Tên nhóm"
        placeholder="Ví dụ: Tổ Ngữ văn"
        maxLength={80}
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />
      <StaffPicker exclude={new Set()} selected={selected} onChange={setSelected} />
      <p className="text-xs text-muted">
        Chỉ cán bộ, giáo viên đang hoạt động mới được mời. Bạn là trưởng nhóm: mời thêm, xóa người, đổi tên
        hoặc giải tán nhóm.
      </p>
      {create.error && <Alert tone="danger">{toVietnameseError(create.error)}</Alert>}
      <div className="flex gap-2">
        <Button type="submit" loading={create.isPending} disabled={!name.trim()}>
          Tạo nhóm{selected.size > 0 ? ` (${selected.size + 1} người)` : ''}
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Hủy
        </Button>
      </div>
    </form>
  )
}

// ---------------------------------------------------------------------------
// Danh sách nhóm
// ---------------------------------------------------------------------------

export function GroupList({
  groups,
  activeId,
  onSelect,
}: {
  groups: ChatGroupSummary[]
  activeId: string | null
  onSelect: (id: string) => void
}) {
  const { byGroup } = useOnline()
  return (
    <ul aria-label="Các nhóm của tôi">
      {groups.map((g) => (
        <li key={g.id}>
          <button
            type="button"
            onClick={() => onSelect(g.id)}
            aria-current={g.id === activeId ? 'true' : undefined}
            className={cn(
              'flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-bg',
              g.id === activeId && 'bg-primary/5',
            )}
          >
            <Avatar name={g.name} online={(byGroup.get(g.id)?.length ?? 0) > 0} />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className={cn('truncate text-sm', g.unread > 0 ? 'font-bold' : 'font-semibold')}>
                  {g.name}
                </span>
                <span className="shrink-0 text-[11px] text-muted">
                  {formatRelativeTime(g.last_message_at)}
                </span>
              </span>
              <span className="flex items-center justify-between gap-2">
                <span
                  className={cn('truncate text-xs', g.unread > 0 ? 'font-semibold text-text' : 'text-muted')}
                >
                  {previewText(g)}
                </span>
                {g.unread > 0 && <CountBadge count={g.unread} label="tin chưa đọc" />}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

// ---------------------------------------------------------------------------
// Thành viên và quản lý nhóm
// ---------------------------------------------------------------------------

function MembersPanel({
  group,
  members,
  onClose,
  onLeft,
}: {
  group: ChatGroupSummary
  members: ChatMember[]
  onClose: () => void
  onLeft: () => void
}) {
  const { profile } = useAuth()
  const { isOnline } = useOnline()
  const queryClient = useQueryClient()
  const isOwner = group.owner_id === profile?.id
  const [inviting, setInviting] = useState(false)
  const [selected, setSelected] = useState<Map<string, string>>(new Map())
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState(group.name)

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: CHAT_GROUPS_KEY }),
      queryClient.invalidateQueries({ queryKey: chatMembersKey(group.id) }),
    ])
  }
  const action = useMutation({
    mutationFn: async (run: () => Promise<unknown>) => {
      await run()
    },
    onSuccess: refresh,
  })

  const invite = () =>
    action.mutate(async () => {
      await inviteChatMembers(group.id, [...selected.keys()])
      setSelected(new Map())
      setInviting(false)
    })
  const rename = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return
    action.mutate(async () => {
      await renameChatGroup(group.id, name)
      setRenaming(false)
    })
  }
  const leave = () => {
    const message = isOwner
      ? 'Rời nhóm? Quyền trưởng nhóm sẽ chuyển cho người vào nhóm sớm nhất. Bạn sẽ không đọc được tin trong nhóm nữa.'
      : 'Rời nhóm? Bạn sẽ không đọc được tin trong nhóm nữa.'
    if (!profile || !confirmAction(message)) return
    action.mutate(async () => {
      await removeChatMember(group.id, profile.id)
      onLeft()
    })
  }
  const dissolve = () => {
    if (!confirmAction(`Giải tán nhóm "${group.name}"? Toàn bộ tin nhắn bị xóa và không khôi phục được.`))
      return
    action.mutate(async () => {
      await deleteChatGroup(group.id)
      onLeft()
    })
  }

  return (
    <aside
      className="flex h-full flex-col overflow-y-auto border-l border-border bg-surface"
      aria-label="Thành viên nhóm"
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h3 className="text-sm font-bold">Thành viên ({members.length})</h3>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-bg"
          aria-label="Đóng danh sách thành viên"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="space-y-4 p-4">
        {action.error && <Alert tone="danger">{toVietnameseError(action.error)}</Alert>}
        {isOwner && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setInviting((v) => !v)}>
              <UserPlus className="h-4 w-4" aria-hidden /> Mời thêm
            </Button>
            <Button size="sm" variant="outline" onClick={() => setRenaming((v) => !v)}>
              <Pencil className="h-4 w-4" aria-hidden /> Đổi tên
            </Button>
          </div>
        )}
        {renaming && (
          <form onSubmit={rename} className="space-y-2">
            <Field label="Tên nhóm" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
            <Button type="submit" size="sm" loading={action.isPending}>
              Lưu tên
            </Button>
          </form>
        )}
        {inviting && (
          <div className="space-y-2">
            <StaffPicker
              exclude={new Set(members.map((m) => m.user_id))}
              selected={selected}
              onChange={setSelected}
            />
            <Button size="sm" onClick={invite} loading={action.isPending} disabled={selected.size === 0}>
              Thêm {selected.size > 0 ? `${selected.size} người` : ''} vào nhóm
            </Button>
          </div>
        )}
        <ul className="space-y-1">
          {members.map((m) => (
            <li key={m.user_id} className="flex items-center gap-3 rounded-lg px-1 py-1.5">
              <Avatar name={m.full_name} small online={isOnline(m.user_id)} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 truncate text-sm font-semibold">
                  {m.full_name}
                  {m.user_id === group.owner_id && (
                    <Crown className="h-3.5 w-3.5 text-accent" aria-label="Trưởng nhóm" />
                  )}
                  {m.user_id === profile?.id && <span className="text-xs font-normal text-muted">(bạn)</span>}
                </span>
                <span className="block truncate text-xs text-muted">{roleLabel(m.role)}</span>
              </span>
              {isOwner && m.user_id !== profile?.id && (
                <span className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-bg hover:text-primary"
                    aria-label={`Chuyển quyền trưởng nhóm cho ${m.full_name}`}
                    title="Chuyển quyền trưởng nhóm"
                    onClick={() =>
                      confirmAction(`Chuyển quyền trưởng nhóm cho ${m.full_name}?`) &&
                      action.mutate(() => transferChatOwner(group.id, m.user_id))
                    }
                  >
                    <Crown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-bg hover:text-danger"
                    aria-label={`Xóa ${m.full_name} khỏi nhóm`}
                    title="Xóa khỏi nhóm"
                    onClick={() =>
                      confirmAction(`Xóa ${m.full_name} khỏi nhóm?`) &&
                      action.mutate(() => removeChatMember(group.id, m.user_id))
                    }
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              )}
            </li>
          ))}
        </ul>
        <div className="space-y-2 border-t border-border pt-4">
          <Button size="sm" variant="ghost" onClick={leave} className="text-danger">
            <LogOut className="h-4 w-4" aria-hidden /> Rời nhóm
          </Button>
          {isOwner && (
            <Button size="sm" variant="ghost" onClick={dissolve} className="text-danger">
              <Trash2 className="h-4 w-4" aria-hidden /> Giải tán nhóm
            </Button>
          )}
        </div>
        <p className="flex gap-2 rounded-lg bg-bg p-3 text-xs text-muted">
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden />
          Nhóm có thể được Quản trị viên cấp cao xem khi có khiếu nại. Mỗi lần xem đều được ghi vào nhật ký.
        </p>
      </div>
    </aside>
  )
}

// ---------------------------------------------------------------------------
// Khung chat
// ---------------------------------------------------------------------------

type MessagePages = InfiniteData<ChatMessage[], string | undefined>

function MessageBubble({
  message,
  mine,
  continued,
  replied,
  onReply,
  onRecall,
}: {
  message: ChatMessage
  mine: boolean
  continued: boolean
  replied: ChatMessage | null | undefined
  onReply: () => void
  onRecall: (() => void) | null
}) {
  const recalled = Boolean(message.recalled_at)
  return (
    <li
      className={cn(
        'group flex gap-2',
        mine ? 'flex-row-reverse' : 'flex-row',
        continued ? 'mt-0.5' : 'mt-3',
      )}
    >
      {!mine && (continued ? <span className="w-7 shrink-0" /> : <Avatar name={message.sender_name} small />)}
      <div className={cn('flex max-w-[78%] flex-col', mine ? 'items-end' : 'items-start')}>
        {!mine && !continued && (
          <span className="mb-0.5 px-1 text-xs font-semibold text-muted">{message.sender_name}</span>
        )}
        <div className={cn('flex items-center gap-1', mine ? 'flex-row-reverse' : 'flex-row')}>
          <div
            className={cn(
              'rounded-2xl px-3 py-2 text-sm',
              recalled
                ? 'border border-dashed border-border bg-transparent italic text-muted'
                : mine
                  ? 'bg-primary text-white'
                  : 'bg-bg text-text',
            )}
          >
            {replied !== undefined && !recalled && (
              <span
                className={cn(
                  'mb-1 block border-l-2 pl-2 text-xs',
                  mine ? 'border-white/60 text-white/80' : 'border-primary/50 text-muted',
                )}
              >
                {replied
                  ? `${replied.sender_name}: ${replied.recalled_at ? 'Tin nhắn đã được thu hồi' : replied.content.slice(0, 80)}`
                  : 'Trả lời một tin cũ'}
              </span>
            )}
            {recalled ? (
              'Tin nhắn đã được thu hồi'
            ) : (
              <span className="whitespace-pre-wrap break-words">{message.content}</span>
            )}
          </div>
          {!recalled && (
            <span className="flex shrink-0 opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
              <button
                type="button"
                onClick={onReply}
                className="flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-bg hover:text-primary"
                aria-label={`Trả lời tin của ${message.sender_name}`}
                title="Trả lời"
              >
                <Reply className="h-3.5 w-3.5" />
              </button>
              {onRecall && (
                <button
                  type="button"
                  onClick={onRecall}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-bg hover:text-danger"
                  aria-label="Thu hồi tin này"
                  title="Thu hồi (trong 24 giờ)"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </span>
          )}
        </div>
        <time dateTime={message.created_at} className="mt-0.5 px-1 text-[10px] text-muted">
          {timeLabel(message.created_at)}
        </time>
      </div>
    </li>
  )
}

function Composer({
  groupId,
  replyTo,
  onCancelReply,
  onSent,
}: {
  groupId: string
  replyTo: ChatMessage | null
  onCancelReply: () => void
  onSent: () => void
}) {
  const [text, setText] = useState('')
  const [emojiOpen, setEmojiOpen] = useState(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const send = useMutation({
    mutationFn: () => sendChatMessage(groupId, text, replyTo?.id ?? null),
    onSuccess: () => {
      setText('')
      onCancelReply()
      onSent()
    },
  })
  useEffect(() => {
    if (replyTo) inputRef.current?.focus()
  }, [replyTo])
  const submit = (event?: FormEvent) => {
    event?.preventDefault()
    if (text.trim() && !send.isPending) send.mutate()
  }
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      submit()
    }
  }
  const addEmoji = (emoji: string) => {
    setText((t) => (t + emoji).slice(0, MESSAGE_MAX_LENGTH))
    setEmojiOpen(false)
    inputRef.current?.focus()
  }
  return (
    <form onSubmit={submit} className="border-t border-border bg-surface p-3">
      {send.error && (
        <p role="alert" className="mb-2 text-xs text-danger">
          {toVietnameseError(send.error)}
        </p>
      )}
      {replyTo && (
        <div className="mb-2 flex items-center gap-2 rounded-lg bg-bg px-3 py-1.5 text-xs">
          <Reply className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
          <span className="min-w-0 flex-1 truncate">
            Trả lời <strong>{replyTo.sender_name}</strong>: {replyTo.content}
          </span>
          <button
            type="button"
            onClick={onCancelReply}
            aria-label="Bỏ trả lời"
            className="text-muted hover:text-text"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {emojiOpen && (
        <div
          className="mb-2 grid grid-cols-8 gap-1 rounded-lg border border-border p-2 sm:grid-cols-12"
          role="group"
          aria-label="Chọn biểu tượng cảm xúc"
        >
          {CHAT_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => addEmoji(emoji)}
              className="flex h-8 items-center justify-center rounded-md text-lg hover:bg-bg"
              aria-label={`Chèn ${emoji}`}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
      <div className="flex items-end gap-2">
        <button
          type="button"
          onClick={() => setEmojiOpen((v) => !v)}
          aria-expanded={emojiOpen}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-bg hover:text-primary"
          aria-label="Biểu tượng cảm xúc"
        >
          <Smile className="h-5 w-5" />
        </button>
        <label className="sr-only" htmlFor={`chat-input-${groupId}`}>
          Nội dung tin nhắn
        </label>
        <textarea
          id={`chat-input-${groupId}`}
          ref={inputRef}
          rows={1}
          value={text}
          maxLength={MESSAGE_MAX_LENGTH}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Nhập tin nhắn..."
          title="Enter để gửi, Shift + Enter để xuống dòng"
          className="max-h-32 min-h-10 flex-1 resize-none rounded-2xl border border-border bg-bg px-4 py-2 text-sm outline-none focus:border-primary"
          style={{ fieldSizing: 'content' } as React.CSSProperties}
        />
        <Button
          type="submit"
          className="h-10 w-10 shrink-0 rounded-full px-0"
          loading={send.isPending}
          disabled={!text.trim()}
          aria-label="Gửi"
        >
          {!send.isPending && <SendHorizontal className="h-4 w-4" aria-hidden />}
        </Button>
      </div>
    </form>
  )
}

export function Conversation({
  group,
  onBack,
  onLeft,
  compact = false,
}: {
  group: ChatGroupSummary
  onBack: () => void
  onLeft: () => void
  /** Trong cửa sổ chat thu nhỏ: luôn có nút quay lại, danh sách thành viên phủ cả khung */
  compact?: boolean
}) {
  const { profile } = useAuth()
  const { byGroup } = useOnline()
  const onlineHere = byGroup.get(group.id) ?? []
  const queryClient = useQueryClient()
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null)
  const [showMembers, setShowMembers] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const stickToBottom = useRef(true)

  const messages = useInfiniteQuery({
    queryKey: chatMessagesKey(group.id),
    queryFn: ({ pageParam }) => fetchChatMessages(group.id, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) =>
      last.length < CHAT_PAGE_SIZE ? undefined : last[last.length - 1]?.created_at,
  })
  const members = useQuery({
    queryKey: chatMembersKey(group.id),
    queryFn: () => fetchChatMembers(group.id),
    refetchInterval: 15_000,
  })

  // Tin mới, tin thu hồi hiện ngay
  useEffect(() => {
    return subscribeChatMessages(
      `chat-group-${group.id}`,
      (event, row) => {
        if (event === 'DELETE' || !row.id) {
          void queryClient.invalidateQueries({ queryKey: chatMessagesKey(group.id) })
          return
        }
        const message = row as ChatMessage
        queryClient.setQueryData<MessagePages>(chatMessagesKey(group.id), (data) => {
          if (!data) return data
          const exists = data.pages.some((p) => p.some((m) => m.id === message.id))
          const pages = exists
            ? data.pages.map((p) => p.map((m) => (m.id === message.id ? message : m)))
            : [[message, ...(data.pages[0] ?? [])], ...data.pages.slice(1)]
          return { ...data, pages }
        })
      },
      group.id,
    )
  }, [group.id, queryClient])

  const list = useMemo(() => flattenPages(messages.data?.pages ?? []), [messages.data])
  const byId = useMemo(() => new Map(list.map((m) => [m.id, m])), [list])
  const lastId = list[list.length - 1]?.id

  // Đang xem nhóm thì đánh dấu đã đọc mỗi khi có tin mới
  useEffect(() => {
    if (!lastId || document.visibilityState !== 'visible') return
    void markChatRead(group.id).then(() => {
      void queryClient.invalidateQueries({ queryKey: CHAT_GROUPS_KEY })
      void queryClient.invalidateQueries({ queryKey: ADMIN_NOTICES_QUERY_KEY })
    })
  }, [group.id, lastId, queryClient])

  // Tự cuộn xuống tin mới nếu người dùng đang ở cuối
  useEffect(() => {
    const el = scrollRef.current
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight
  }, [lastId])

  const recall = useMutation({ mutationFn: recallChatMessage })

  const myLast = [...list].reverse().find((m) => m.sender_id === profile?.id && !m.recalled_at)
  const seen = myLast && members.data ? seenBy(members.data, myLast).map((m) => m.full_name) : []
  const now = useNow()

  return (
    <div className="flex h-full min-h-0">
      <section className="flex min-w-0 flex-1 flex-col" aria-label={`Nhóm ${group.name}`}>
        <header className="flex items-center gap-3 border-b border-border px-3 py-2.5">
          <button
            type="button"
            onClick={onBack}
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-bg',
              !compact && 'lg:hidden',
            )}
            aria-label="Quay lại danh sách nhóm"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <Avatar name={group.name} online={onlineHere.length > 0} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-bold">{group.name}</h2>
            <p className="truncate text-xs text-muted">
              {group.member_count} thành viên
              {onlineHere.length > 0 && (
                <span className="text-success"> · {onlineHere.length} đang online</span>
              )}
            </p>
          </div>
          <Button
            size="sm"
            variant={showMembers ? 'primary' : 'outline'}
            onClick={() => setShowMembers((v) => !v)}
            aria-expanded={showMembers}
          >
            <Users className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">Thành viên</span>
          </Button>
        </header>
        <div
          ref={scrollRef}
          onScroll={(e) => {
            const el = e.currentTarget
            stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
          }}
          className="min-h-0 flex-1 overflow-y-auto px-3 py-2"
        >
          {messages.isPending ? (
            <div className="flex justify-center py-10">
              <Spinner className="h-6 w-6" />
            </div>
          ) : messages.error ? (
            <Alert tone="danger">{toVietnameseError(messages.error)}</Alert>
          ) : (
            <>
              {messages.hasNextPage && (
                <div className="flex justify-center py-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    loading={messages.isFetchingNextPage}
                    onClick={() => {
                      stickToBottom.current = false
                      void messages.fetchNextPage()
                    }}
                  >
                    Xem tin cũ hơn
                  </Button>
                </div>
              )}
              {list.length === 0 && (
                <p className="py-10 text-center text-sm text-muted">Chưa có tin nhắn. Hãy gửi lời chào!</p>
              )}
              <ol aria-label="Tin nhắn" aria-live="polite">
                {list.map((m, i) => {
                  const prev = list[i - 1]
                  const newDay = !prev || dayKey(prev.created_at) !== dayKey(m.created_at)
                  const mine = m.sender_id === profile?.id
                  return (
                    <FragmentWithDay key={m.id} label={newDay ? dayLabel(m.created_at) : null}>
                      <MessageBubble
                        message={m}
                        mine={mine}
                        continued={!newDay && isContinuation(prev, m)}
                        replied={m.reply_to ? (byId.get(m.reply_to) ?? null) : undefined}
                        onReply={() => setReplyTo(m)}
                        onRecall={
                          canRecall(m, profile?.id, now)
                            ? () =>
                                confirmAction(
                                  'Thu hồi tin này? Mọi người sẽ thấy "Tin nhắn đã được thu hồi".',
                                ) && recall.mutate(m.id)
                            : null
                        }
                      />
                    </FragmentWithDay>
                  )
                })}
              </ol>
              {seen.length > 0 && <p className="mt-1 text-right text-[11px] text-muted">{seenLabel(seen)}</p>}
              {recall.error && <Alert tone="danger">{toVietnameseError(recall.error)}</Alert>}
            </>
          )}
        </div>
        <Composer
          groupId={group.id}
          replyTo={replyTo}
          onCancelReply={() => setReplyTo(null)}
          onSent={() => {
            stickToBottom.current = true
          }}
        />
      </section>
      {showMembers && members.data && (
        <div
          className={cn(
            'absolute inset-0 z-10 w-full bg-surface',
            !compact && 'sm:static sm:w-80 sm:shrink-0',
          )}
        >
          <MembersPanel
            group={group}
            members={members.data}
            onClose={() => setShowMembers(false)}
            onLeft={onLeft}
          />
        </div>
      )}
    </div>
  )
}

function FragmentWithDay({ label, children }: { label: string | null; children: React.ReactNode }) {
  return (
    <>
      {label && (
        <li className="my-3 flex items-center gap-3 text-[11px] font-semibold text-muted" aria-hidden>
          <span className="h-px flex-1 bg-border" />
          {label}
          <span className="h-px flex-1 bg-border" />
        </li>
      )}
      {children}
    </>
  )
}

// ---------------------------------------------------------------------------
// Trang
// ---------------------------------------------------------------------------

export function ChatPage() {
  const { can } = useAuth()
  const { isModuleEnabled } = useSite()
  const [params, setParams] = useSearchParams()
  const activeId = params.get('nhom')
  const [creating, setCreating] = useState(false)
  const enabled = isModuleEnabled('chat')

  const groups = useQuery({
    queryKey: CHAT_GROUPS_KEY,
    queryFn: fetchMyChatGroups,
    enabled,
    refetchInterval: 60_000,
  })

  // Tin mới ở bất kỳ nhóm nào: làm mới danh sách và chấm đỏ, nhấp nháy tiêu đề tab, âm báo nếu đã bật
  useChatAlerts()

  const select = (id: string | null) => {
    setCreating(false)
    setParams(id ? { nhom: id } : {}, { replace: false })
  }

  if (!enabled) {
    return (
      <Alert tone="info" title="Tin nhắn nhóm đang tắt">
        Quản trị viên bật trong{' '}
        <Link to="/admin/module" className="font-semibold underline">
          Quản trị → Module
        </Link>
        .
      </Alert>
    )
  }

  const list = groups.data ?? []
  const active = list.find((g) => g.id === activeId) ?? null
  const showRight = creating || Boolean(active)

  return (
    <ChatPresenceProvider groupIds={list.map((g) => g.id)}>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold text-primary">Tin nhắn</h1>
          <div className="flex gap-2">
            {can('chat.inspect') && (
              <Link
                to="/admin/tin-nhan/khieu-nai"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-muted hover:bg-bg"
              >
                <ShieldAlert className="h-4 w-4" aria-hidden /> Xem khi có khiếu nại
              </Link>
            )}
            {can('chat.create') && (
              <Button size="sm" onClick={() => setCreating(true)}>
                <Plus className="h-4 w-4" aria-hidden /> Tạo nhóm
              </Button>
            )}
          </div>
        </div>
        <div className="relative flex h-[calc(100dvh-11rem)] min-h-[28rem] overflow-hidden rounded-xl border border-border bg-surface">
          <div
            className={cn(
              'flex w-full flex-col border-r border-border lg:flex lg:w-80 lg:shrink-0',
              showRight && 'hidden',
            )}
          >
            <div className="min-h-0 flex-1 overflow-y-auto">
              <OnlineStrip />
              {groups.isPending ? (
                <div className="flex justify-center py-10">
                  <Spinner className="h-6 w-6" />
                </div>
              ) : groups.error ? (
                <div className="p-4">
                  <Alert tone="danger">{toVietnameseError(groups.error)}</Alert>
                </div>
              ) : list.length === 0 ? (
                <div className="p-4">
                  <EmptyState icon={MessagesSquare} title="Chưa có nhóm nào">
                    {can('chat.create')
                      ? 'Bấm "Tạo nhóm" để lập nhóm và mời đồng nghiệp.'
                      : 'Khi được mời vào nhóm, nhóm sẽ hiện ở đây.'}
                  </EmptyState>
                </div>
              ) : (
                <GroupList groups={list} activeId={activeId} onSelect={select} />
              )}
            </div>
            <ChatSettings />
          </div>
          <div className={cn('min-w-0 flex-1', !showRight && 'hidden lg:block')}>
            {creating ? (
              <NewGroupForm onCreated={(id) => select(id)} onCancel={() => setCreating(false)} />
            ) : active ? (
              <Conversation
                key={active.id}
                group={active}
                onBack={() => select(null)}
                onLeft={() => select(null)}
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-muted">
                <MessagesSquare className="h-10 w-10" aria-hidden />
                <p className="text-sm">Chọn một nhóm để xem tin nhắn.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </ChatPresenceProvider>
  )
}
