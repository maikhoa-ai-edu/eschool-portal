import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { ExternalLink, MessageCircle, X } from 'lucide-react'
import { Spinner } from '@/components/ui/Spinner'
import { cn } from '@/lib/cn'
import { CHAT_GROUPS_KEY, fetchMyChatGroups } from './api'
import { Conversation, GroupList } from './ChatPage'
import { ChatSettings, OnlineStrip } from './ChatSettings'
import { ChatPresenceProvider } from './presence'
import { useChatAlerts, type IncomingMessage } from './runtime'

const TOAST_MS = 6000

/**
 * Bong bóng chat nổi ở góc phải dưới, trên mọi trang (công khai và quản trị) cho cán bộ đã đăng nhập.
 * Có tin mới thì hiện hộp báo nhỏ; bấm vào mở cửa sổ chat thu nhỏ ngay trên trang đang xem.
 */
export default function ChatDock({ aboveBottomBar = false }: { aboveBottomBar?: boolean }) {
  const [open, setOpen] = useState(false)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [toast, setToast] = useState<IncomingMessage | null>(null)
  const toastTimer = useRef<number | null>(null)
  const state = useRef({ open, activeId })
  useEffect(() => {
    state.current = { open, activeId }
  })

  const groups = useQuery({ queryKey: CHAT_GROUPS_KEY, queryFn: fetchMyChatGroups, refetchInterval: 60_000 })
  const list = groups.data ?? []
  const unread = list.reduce((sum, g) => sum + g.unread, 0)
  const active = list.find((g) => g.id === activeId) ?? null

  useChatAlerts((incoming) => {
    // Đang mở đúng nhóm này thì không cần báo
    if (state.current.open && state.current.activeId === incoming.message.group_id) return
    setToast(incoming)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), TOAST_MS)
  })
  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
    },
    [],
  )

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const openGroup = (groupId: string | null) => {
    setActiveId(groupId)
    setOpen(true)
    setToast(null)
  }

  const bubblePos = cn(
    'bottom-[calc(4.25rem+env(safe-area-inset-bottom))]',
    aboveBottomBar && 'max-md:bottom-[calc(7.75rem+env(safe-area-inset-bottom))]',
  )

  return (
    <ChatPresenceProvider groupIds={list.map((g) => g.id)}>
      {!open && toast && (
        <div
          role="status"
          className={cn(
            'fixed right-4 z-40 w-[min(20rem,calc(100vw-2rem))] print:hidden',
            'mb-14 mr-[env(safe-area-inset-right)]',
            bubblePos,
          )}
        >
          <div className="flex items-start gap-2 rounded-xl border border-border bg-surface p-3 shadow-xl">
            <button
              type="button"
              onClick={() => openGroup(toast.message.group_id)}
              className="min-w-0 flex-1 text-left"
              aria-label={`Mở tin nhắn của ${toast.message.sender_name} trong nhóm ${toast.groupName}`}
            >
              <span className="block truncate text-xs font-semibold text-primary">
                {toast.message.sender_name} · {toast.groupName}
              </span>
              <span className="line-clamp-2 text-sm text-text">{toast.message.content}</span>
            </button>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted hover:bg-bg"
              aria-label="Đóng thông báo"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {!open && (
        <button
          type="button"
          onClick={() => openGroup(null)}
          aria-label={unread > 0 ? `Tin nhắn, ${unread} tin chưa đọc` : 'Tin nhắn'}
          title="Tin nhắn"
          className={cn(
            'fixed right-4 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-white shadow-lg ring-2 ring-white/70 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary print:hidden',
            'mr-[env(safe-area-inset-right)]',
            bubblePos,
          )}
        >
          <MessageCircle className="h-6 w-6" aria-hidden />
          {unread > 0 && (
            <span
              aria-hidden
              className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-bold text-white ring-2 ring-white"
            >
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label="Tin nhắn"
          className={cn(
            'fixed z-40 flex flex-col overflow-hidden bg-surface shadow-2xl print:hidden',
            'inset-0 sm:inset-auto sm:bottom-4 sm:right-4 sm:h-[min(36rem,calc(100dvh-2rem))] sm:w-96 sm:rounded-xl sm:border sm:border-border',
          )}
        >
          <div className="flex items-center gap-2 border-b border-border bg-primary px-3 py-2 text-white">
            <MessageCircle className="h-5 w-5" aria-hidden />
            <span className="flex-1 font-semibold">Tin nhắn</span>
            <Link
              to={activeId ? `/admin/tin-nhan?nhom=${activeId}` : '/admin/tin-nhan'}
              onClick={() => setOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/10"
              aria-label="Mở trang Tin nhắn đầy đủ"
              title="Mở trang Tin nhắn đầy đủ"
            >
              <ExternalLink className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/10"
              aria-label="Thu nhỏ cửa sổ tin nhắn"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          {active ? (
            <div className="relative min-h-0 flex-1">
              <Conversation
                key={active.id}
                group={active}
                compact
                onBack={() => setActiveId(null)}
                onLeft={() => setActiveId(null)}
              />
            </div>
          ) : (
            <>
              <OnlineStrip />
              <div className="min-h-0 flex-1 overflow-y-auto">
                {groups.isPending ? (
                  <div className="flex justify-center py-10">
                    <Spinner className="h-6 w-6" />
                  </div>
                ) : list.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-muted">
                    Bạn chưa ở trong nhóm nào. Quản trị hoặc giáo viên mời bạn vào nhóm thì nhóm hiện ở đây.
                  </p>
                ) : (
                  <GroupList groups={list} activeId={null} onSelect={(id) => setActiveId(id)} />
                )}
              </div>
              <ChatSettings />
            </>
          )}
        </div>
      )}
    </ChatPresenceProvider>
  )
}
