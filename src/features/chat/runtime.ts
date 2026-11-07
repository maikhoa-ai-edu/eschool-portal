import { createContext, use, useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/auth-context'
import { ADMIN_NOTICES_QUERY_KEY } from '@/layouts/admin/admin-notices'
import { getSupabase } from '@/lib/supabase'
import {
  CHAT_GROUPS_KEY,
  CHAT_KEY,
  subscribeChatMessages,
  type ChatGroupSummary,
  type ChatMessage,
} from './api'

// ---------------------------------------------------------------------------
// Cài đặt: ẩn trạng thái online lưu trong CSDL (theo tài khoản); âm báo, thông báo trình duyệt lưu trên máy
// ---------------------------------------------------------------------------

export const CHAT_PREFS_KEY = [...CHAT_KEY, 'prefs'] as const

export async function fetchHideOnline(): Promise<boolean> {
  const { data, error } = await getSupabase().from('chat_preferences').select('hide_online').maybeSingle()
  if (error) throw error
  return data?.hide_online ?? false
}

export async function saveHideOnline(userId: string, hide: boolean): Promise<void> {
  const { error } = await getSupabase()
    .from('chat_preferences')
    .upsert({ user_id: userId, hide_online: hide }, { onConflict: 'user_id' })
  if (error) throw error
}

const LOCAL_KEY = 'eschool:chat-alerts'

export interface LocalAlertPrefs {
  sound: boolean
  desktop: boolean
}

export function readLocalPrefs(): LocalAlertPrefs {
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '{}') as Partial<LocalAlertPrefs>
    return { sound: raw.sound === true, desktop: raw.desktop === true }
  } catch {
    return { sound: false, desktop: false }
  }
}

export function writeLocalPrefs(prefs: LocalAlertPrefs): void {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(prefs))
  } catch {
    // Trình duyệt chặn lưu: cài đặt chỉ giữ tới khi tải lại trang
  }
}

export function useChatPrefs() {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const hide = useQuery({ queryKey: CHAT_PREFS_KEY, queryFn: fetchHideOnline, staleTime: Infinity })
  const setHide = useMutation({
    mutationFn: (value: boolean) => saveHideOnline(profile!.id, value),
    // Đổi ngay trên màn hình, lỗi thì trả lại như cũ
    onMutate: (value) => {
      const previous = queryClient.getQueryData<boolean>(CHAT_PREFS_KEY)
      queryClient.setQueryData(CHAT_PREFS_KEY, value)
      return { previous }
    },
    onError: (_error, _value, context) => queryClient.setQueryData(CHAT_PREFS_KEY, context?.previous),
  })
  const [local, setLocal] = useState(readLocalPrefs)
  const updateLocal = (next: LocalAlertPrefs) => {
    setLocal(next)
    writeLocalPrefs(next)
  }
  return { hideOnline: hide.data, hideLoaded: hide.isSuccess, setHide, local, updateLocal }
}

// ---------------------------------------------------------------------------
// Ai đang online: mỗi nhóm một kênh presence riêng (CSDL chỉ cho thành viên nhóm vào)
// ---------------------------------------------------------------------------

export interface OnlinePerson {
  user_id: string
  name: string
}

export interface PresenceValue {
  /** Người khác đang online theo nhóm */
  byGroup: Map<string, OnlinePerson[]>
  /** Mọi người khác đang online (bỏ trùng) */
  everyone: OnlinePerson[]
  isOnline: (userId: string) => boolean
  hidden: boolean
}

export const PresenceContext = createContext<PresenceValue>({
  byGroup: new Map(),
  everyone: [],
  isOnline: () => false,
  hidden: false,
})

export function useOnline(): PresenceValue {
  return use(PresenceContext)
}

/** "Đang online: Hoa, Minh +2" */
export function onlineLabel(people: OnlinePerson[], shown = 2): string {
  if (people.length === 0) return ''
  const head = people
    .slice(0, shown)
    .map((p) => p.name)
    .join(', ')
  return `Đang online: ${head}${people.length > shown ? ` +${people.length - shown}` : ''}`
}

// ---------------------------------------------------------------------------
// Báo tin mới: làm mới danh sách và chấm đỏ, nhấp nháy tiêu đề tab, âm báo, thông báo trình duyệt
// ---------------------------------------------------------------------------

function beep() {
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35)
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.4)
    osc.onended = () => void ctx.close()
  } catch {
    // Trình duyệt không cho phát âm thanh khi chưa có thao tác: bỏ qua
  }
}

/** Nhấp nháy "(n) Tin nhắn mới" trên tiêu đề tab khi đang ở tab khác. */
function useTitleFlash() {
  const count = useRef(0)
  const original = useRef<string | null>(null)
  const timer = useRef<number | null>(null)
  useEffect(() => {
    const stop = () => {
      if (document.visibilityState !== 'visible') return
      if (timer.current) window.clearInterval(timer.current)
      timer.current = null
      count.current = 0
      if (original.current !== null) document.title = original.current
      original.current = null
    }
    document.addEventListener('visibilitychange', stop)
    return () => {
      document.removeEventListener('visibilitychange', stop)
      if (timer.current) window.clearInterval(timer.current)
      if (original.current !== null) document.title = original.current
    }
  }, [])
  return () => {
    if (document.visibilityState === 'visible') return
    count.current += 1
    if (original.current === null) original.current = document.title
    if (timer.current) window.clearInterval(timer.current)
    let on = true
    const base = original.current
    const show = () => {
      document.title = on ? `(${count.current}) Tin nhắn mới` : base
      on = !on
    }
    show()
    timer.current = window.setInterval(show, 1200)
  }
}

export interface IncomingMessage {
  message: ChatMessage
  groupName: string
}

/**
 * Nghe tin mới của mọi nhóm mình ở trong. Tin của người khác thì gọi onIncoming (hiện hộp báo), nhấp nháy tiêu đề,
 * phát âm báo và thông báo trình duyệt nếu người dùng đã bật.
 */
export function useChatAlerts(onIncoming?: (incoming: IncomingMessage) => void) {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const flash = useTitleFlash()
  const handler = useRef(onIncoming)
  const flashRef = useRef(flash)
  useEffect(() => {
    handler.current = onIncoming
    flashRef.current = flash
  })
  const me = profile?.id

  useEffect(() => {
    if (!me) return
    return subscribeChatMessages('chat-alerts', (event, row) => {
      void queryClient.invalidateQueries({ queryKey: CHAT_GROUPS_KEY })
      void queryClient.invalidateQueries({ queryKey: ADMIN_NOTICES_QUERY_KEY })
      if (event !== 'INSERT' || !row.id || row.sender_id === me) return
      const message = row as ChatMessage
      const groups = queryClient.getQueryData<ChatGroupSummary[]>(CHAT_GROUPS_KEY)
      const groupName = groups?.find((g) => g.id === message.group_id)?.name ?? 'Nhóm'
      handler.current?.({ message, groupName })
      flashRef.current()
      const prefs = readLocalPrefs()
      if (prefs.sound) beep()
      if (
        prefs.desktop &&
        document.visibilityState !== 'visible' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          const n = new Notification(`${message.sender_name} · ${groupName}`, {
            body: message.content.slice(0, 140),
            tag: `chat-${message.group_id}`,
          })
          n.onclick = () => {
            window.focus()
            n.close()
          }
        } catch {
          // Một số trình duyệt điện thoại không cho tạo thông báo trực tiếp: bỏ qua
        }
      }
    })
  }, [me, queryClient])
}
