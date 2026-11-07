import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from '@/features/auth/auth-context'
import { getSupabase } from '@/lib/supabase'
import { PresenceContext, useChatPrefs, type OnlinePerson, type PresenceValue } from './runtime'

const PRESENCE_DELAY_MS = 2000

/** Ai đang online: mỗi nhóm một kênh presence riêng (CSDL chỉ cho thành viên nhóm vào). */
export function ChatPresenceProvider({ groupIds, children }: { groupIds: string[]; children: ReactNode }) {
  const { profile } = useAuth()
  const { hideOnline, hideLoaded } = useChatPrefs()
  const [byGroup, setByGroup] = useState<Map<string, OnlinePerson[]>>(new Map())
  const key = [...groupIds].sort().join(',')
  const active = hideLoaded && !hideOnline && Boolean(profile)

  useEffect(() => {
    if (!active || !profile || !key) return
    const supabase = getSupabase()
    const me = profile.id
    const channels: ReturnType<typeof supabase.channel>[] = []
    // Vào kênh online sau các kênh tin nhắn: nếu một kênh online bị từ chối đúng lúc kênh tin nhắn đang kết nối,
    // kênh tin nhắn có thể không nhận được tin (đã thử với Realtime 2.112)
    const timer = window.setTimeout(() => {
      for (const groupId of key.split(',')) {
        const channel = supabase.channel(`chat-presence:${groupId}`, {
          config: { private: true, presence: { key: me } },
        })
        const sync = () => {
          const state = channel.presenceState<OnlinePerson>()
          const people = new Map<string, OnlinePerson>()
          for (const entries of Object.values(state)) {
            for (const p of entries)
              if (p.user_id && p.user_id !== me) people.set(p.user_id, { user_id: p.user_id, name: p.name })
          }
          setByGroup((prev) => new Map(prev).set(groupId, [...people.values()]))
        }
        channel.on('presence', { event: 'sync' }, sync).subscribe((status) => {
          if (status === 'SUBSCRIBED') void channel.track({ user_id: me, name: profile.full_name ?? '' })
          // Bị từ chối (CSDL chưa nâng cấp, vừa bị xóa khỏi nhóm): bỏ kênh này, không thử lại liên tục
          // để kết nối realtime chung của tin nhắn vẫn chạy bình thường
          if (status === 'CHANNEL_ERROR') void supabase.removeChannel(channel)
        })
        channels.push(channel)
      }
    }, PRESENCE_DELAY_MS)
    return () => {
      window.clearTimeout(timer)
      for (const channel of channels) void supabase.removeChannel(channel)
      setByGroup(new Map())
    }
  }, [active, key, profile])

  const value = useMemo<PresenceValue>(() => {
    const all = new Map<string, OnlinePerson>()
    // Đang ẩn hoặc chưa tải xong cài đặt: không hiện ai (kênh đã đóng)
    const groups = active ? byGroup : new Map<string, OnlinePerson[]>()
    for (const people of groups.values()) for (const p of people) all.set(p.user_id, p)
    const everyone = [...all.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi'))
    return { byGroup: groups, everyone, isOnline: (id) => all.has(id), hidden: hideOnline === true }
  }, [active, byGroup, hideOnline])

  return <PresenceContext value={value}>{children}</PresenceContext>
}
