import type { RealtimeChannel } from '@supabase/supabase-js'
import type { Tables } from '@/lib/database.types'
import { getSupabase } from '@/lib/supabase'

export const CHAT_KEY = ['chat'] as const
export const CHAT_GROUPS_KEY = [...CHAT_KEY, 'groups'] as const
export const CHAT_UNREAD_KEY = [...CHAT_KEY, 'unread'] as const
export const chatMessagesKey = (groupId: string) => [...CHAT_KEY, 'messages', groupId] as const
export const chatMembersKey = (groupId: string) => [...CHAT_KEY, 'members', groupId] as const

export const CHAT_PAGE_SIZE = 40
export const MESSAGE_MAX_LENGTH = 2000

export type ChatMessage = Tables<'chat_messages'>

export interface ChatGroupSummary {
  id: string
  name: string
  owner_id: string | null
  member_count: number
  last_message_at: string | null
  last_sender_name: string | null
  last_content: string | null
  last_recalled: boolean
  unread: number
}

export interface ChatMember {
  user_id: string
  full_name: string
  role: string | null
  avatar_url: string | null
  joined_at: string
  last_read_at: string
}

export async function fetchMyChatGroups(): Promise<ChatGroupSummary[]> {
  const { data, error } = await getSupabase().rpc('my_chat_groups')
  if (error) throw error
  return data.map((g) => ({
    ...g,
    member_count: Number(g.member_count),
    unread: Number(g.unread),
  }))
}

export async function fetchChatUnreadTotal(): Promise<number> {
  const { data, error } = await getSupabase().rpc('chat_unread_total')
  if (error) throw error
  return Number(data ?? 0)
}

/** Một trang tin, từ mới tới cũ; before là thời điểm của tin cũ nhất đã có. */
export async function fetchChatMessages(groupId: string, before?: string): Promise<ChatMessage[]> {
  let query = getSupabase()
    .from('chat_messages')
    .select('*')
    .eq('group_id', groupId)
    .order('created_at', { ascending: false })
    .limit(CHAT_PAGE_SIZE)
  if (before) query = query.lt('created_at', before)
  const { data, error } = await query
  if (error) throw error
  return data
}

export async function sendChatMessage(
  groupId: string,
  content: string,
  replyTo: string | null,
): Promise<void> {
  const { error } = await getSupabase()
    .from('chat_messages')
    .insert({ group_id: groupId, content: content.trim(), reply_to: replyTo })
  if (error) throw error
}

export async function recallChatMessage(messageId: string): Promise<void> {
  const { error } = await getSupabase().rpc('recall_chat_message', { p_message: messageId })
  if (error) throw error
}

export async function markChatRead(groupId: string): Promise<void> {
  const { error } = await getSupabase().rpc('mark_chat_read', { p_group: groupId })
  if (error) throw error
}

export async function fetchChatMembers(groupId: string): Promise<ChatMember[]> {
  const { data, error } = await getSupabase().rpc('chat_group_members', { p_group: groupId })
  if (error) throw error
  return data
}

export interface StaffOption {
  id: string
  full_name: string
  email: string
  role: string | null
}

export async function searchChatStaff(query: string): Promise<StaffOption[]> {
  const { data, error } = await getSupabase().rpc('search_chat_staff', { p_query: query })
  if (error) throw error
  return data
}

export async function createChatGroup(name: string, memberIds: string[]): Promise<string> {
  const { data, error } = await getSupabase().rpc('create_chat_group', {
    p_name: name.trim(),
    p_member_ids: memberIds,
  })
  if (error) throw error
  return data
}

export async function inviteChatMembers(groupId: string, userIds: string[]): Promise<number> {
  const { data, error } = await getSupabase().rpc('invite_chat_members', {
    p_group: groupId,
    p_user_ids: userIds,
  })
  if (error) throw error
  return data
}

export async function removeChatMember(groupId: string, userId: string): Promise<void> {
  const { error } = await getSupabase().rpc('remove_chat_member', { p_group: groupId, p_user: userId })
  if (error) throw error
}

export async function transferChatOwner(groupId: string, userId: string): Promise<void> {
  const { error } = await getSupabase().rpc('transfer_chat_owner', { p_group: groupId, p_user: userId })
  if (error) throw error
}

export async function renameChatGroup(groupId: string, name: string): Promise<void> {
  const { error } = await getSupabase().from('chat_groups').update({ name: name.trim() }).eq('id', groupId)
  if (error) throw error
}

export async function deleteChatGroup(groupId: string): Promise<void> {
  const { error } = await getSupabase().from('chat_groups').delete().eq('id', groupId)
  if (error) throw error
}

/**
 * Nghe tin mới, tin thu hồi của các nhóm mình ở trong (Realtime vẫn áp RLS nên không nhận tin của nhóm khác).
 * groupId: chỉ nghe một nhóm. Trả về hàm hủy.
 */
export function subscribeChatMessages(
  channelName: string,
  onChange: (event: 'INSERT' | 'UPDATE' | 'DELETE', row: Partial<ChatMessage>) => void,
  groupId?: string,
): () => void {
  const supabase = getSupabase()
  const channel: RealtimeChannel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'chat_messages',
        ...(groupId ? { filter: `group_id=eq.${groupId}` } : {}),
      },
      (payload) => {
        const row = (payload.eventType === 'DELETE' ? payload.old : payload.new) as Partial<ChatMessage>
        onChange(payload.eventType, row)
      },
    )
    .subscribe()
  return () => {
    void supabase.removeChannel(channel)
  }
}

export interface InspectionGroup {
  id: string
  name: string
  owner_name: string | null
  member_count: number
  last_message_at: string | null
  created_at: string
}

export async function fetchGroupsForInspection(): Promise<InspectionGroup[]> {
  const { data, error } = await getSupabase().rpc('chat_groups_for_inspection')
  if (error) throw error
  return data.map((g) => ({ ...g, member_count: Number(g.member_count) }))
}

export interface InspectedMessage {
  id: string
  sender_name: string
  content: string
  created_at: string
  recalled_at: string | null
}

export async function inspectChatGroup(groupId: string, reason: string): Promise<InspectedMessage[]> {
  const { data, error } = await getSupabase().rpc('inspect_chat_group', {
    p_group: groupId,
    p_reason: reason.trim(),
  })
  if (error) throw error
  return data
}
