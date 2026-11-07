import { lazy, Suspense } from 'react'
import { useLocation } from 'react-router'
import { useAuth } from '@/features/auth/auth-context'
import { useSite } from '@/features/site/site-context'

// Tải mã chat chỉ khi cần: khách và thành viên tự đăng ký không tải gì thêm
const ChatDock = lazy(() => import('./ChatDock'))

/** Gắn bong bóng chat cho cán bộ đã đăng nhập khi module Tin nhắn nhóm đang bật (trừ trang Tin nhắn đầy đủ). */
export function ChatDockMount({ aboveBottomBar = false }: { aboveBottomBar?: boolean }) {
  const { role, can } = useAuth()
  const { isModuleEnabled } = useSite()
  const { pathname } = useLocation()
  if (!role || !can('chat.use') || !isModuleEnabled('chat') || pathname.startsWith('/admin/tin-nhan'))
    return null
  return (
    <Suspense fallback={null}>
      <ChatDock aboveBottomBar={aboveBottomBar} />
    </Suspense>
  )
}
