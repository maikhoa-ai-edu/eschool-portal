import { useState } from 'react'
import { ChevronDown, Settings } from 'lucide-react'
import { cn } from '@/lib/cn'
import { toVietnameseError } from '@/lib/errors'
import { onlineLabel, useChatPrefs, useOnline } from './runtime'

/** Dòng "Đang online: Hoa, Minh +2" (chỉ người cùng nhóm). */
export function OnlineStrip({ className }: { className?: string }) {
  const { everyone, hidden } = useOnline()
  if (hidden) {
    return (
      <p className={cn('border-b border-border px-4 py-2 text-xs text-muted', className)}>
        Bạn đang ẩn trạng thái online nên không thấy ai online.
      </p>
    )
  }
  if (everyone.length === 0) return null
  return (
    <p
      className={cn(
        'flex items-center gap-2 border-b border-border px-4 py-2 text-xs text-success',
        className,
      )}
      title={everyone.map((p) => p.name).join(', ')}
    >
      <span className="h-2 w-2 shrink-0 rounded-full bg-success" aria-hidden />
      <span className="truncate">{onlineLabel(everyone)}</span>
    </p>
  )
}

function Toggle({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  label: string
  hint?: string
  checked: boolean
  disabled?: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 py-1.5">
      <input
        type="checkbox"
        className="mt-0.5 h-4 w-4 accent-primary"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="text-sm leading-tight">
        {label}
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </label>
  )
}

/** Cài đặt tin nhắn: ẩn trạng thái online (theo tài khoản), âm báo và thông báo trình duyệt (theo máy). */
export function ChatSettings() {
  const [open, setOpen] = useState(false)
  const { hideOnline, setHide, local, updateLocal } = useChatPrefs()
  const [notifyError, setNotifyError] = useState<string | null>(null)
  const supported = typeof window !== 'undefined' && 'Notification' in window

  const toggleDesktop = async (value: boolean) => {
    setNotifyError(null)
    if (!value) {
      updateLocal({ ...local, desktop: false })
      return
    }
    if (!supported) {
      setNotifyError('Trình duyệt này không hỗ trợ thông báo.')
      return
    }
    const permission =
      Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission
    if (permission !== 'granted') {
      setNotifyError(
        'Trình duyệt đang chặn thông báo của website. Hãy cho phép trong cài đặt trình duyệt rồi bật lại.',
      )
      return
    }
    updateLocal({ ...local, desktop: true })
  }

  return (
    <div className="border-t border-border">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-4 py-2.5 text-sm font-semibold text-muted hover:bg-bg"
      >
        <Settings className="h-4 w-4" aria-hidden />
        <span className="flex-1 text-left">Cài đặt tin nhắn</span>
        <ChevronDown className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <div className="px-4 pb-3">
          <Toggle
            label="Ẩn trạng thái online"
            hint="Người khác không thấy bạn online, bạn cũng không thấy ai. Vẫn nhắn tin bình thường."
            checked={hideOnline === true}
            disabled={hideOnline === undefined}
            onChange={(v) => setHide.mutate(v)}
          />
          <Toggle
            label="Âm báo khi có tin mới"
            hint="Chỉ trên máy này."
            checked={local.sound}
            onChange={(v) => updateLocal({ ...local, sound: v })}
          />
          <Toggle
            label="Thông báo của trình duyệt"
            hint="Hiện hộp báo ở góc màn hình khi website đang mở ở tab khác. Chỉ trên máy này."
            checked={local.desktop}
            onChange={(v) => void toggleDesktop(v)}
          />
          {(notifyError ?? setHide.error) && (
            <p role="alert" className="mt-1 text-xs text-danger">
              {notifyError ?? toVietnameseError(setHide.error)}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
