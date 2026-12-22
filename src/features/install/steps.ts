export const INSTALL_STEPS = [
  'Kiểm tra môi trường',
  'Kết nối Supabase',
  'Khởi tạo cơ sở dữ liệu',
  'Lưu cấu hình',
  'Tạo quản trị viên',
  'Thông tin nhà trường',
  'Logo, màu sắc, khẩu hiệu',
  'Chọn module',
  'Tài khoản các nhóm',
  'Hoàn tất',
] as const

export const TOTAL_STEPS = INSTALL_STEPS.length

export const MODULE_INFO: Record<string, { label: string; description: string }> = {
  news: { label: 'Tin tức', description: 'Bài viết theo chuyên mục, quy trình gửi duyệt và đăng tin.' },
  announcements: { label: 'Thông báo', description: 'Thông báo ngắn, có thể ghim lên đầu trang.' },
  documents: { label: 'Văn bản', description: 'Công văn, kế hoạch, biểu mẫu cho phép tải về.' },
  albums: { label: 'Thư viện ảnh', description: 'Album ảnh hoạt động của nhà trường.' },
  videos: { label: 'Thư viện video', description: 'Video nhúng từ YouTube hoặc Google Drive.' },
  resources: { label: 'Tài nguyên', description: 'Link phần mềm, giáo án, biểu mẫu.' },
  plans: { label: 'Kế hoạch công tác', description: 'Kế hoạch theo tháng, nhập tay hoặc từ file Word.' },
  comments: {
    label: 'Bình luận',
    description: 'Người đăng nhập bình luận dưới bài viết, có duyệt trước khi hiện.',
  },
  reactions: {
    label: 'Cảm xúc bài viết',
    description: 'Người đăng nhập bấm Thích, Yêu thích, Tuyệt vời, Biết ơn dưới bài; mỗi tài khoản một lượt.',
  },
  pages: { label: 'Trang thông tin', description: 'Giới thiệu, cơ cấu tổ chức, lịch sử nhà trường...' },
  topics: {
    label: 'Chuyên đề',
    description: 'Trang chuyên đề riêng cho một chủ đề, phong trào của nhà trường.',
  },
  chat: {
    label: 'Tin nhắn nhóm',
    description: 'Cán bộ, giáo viên nhắn tin trong nhóm kín do Quản trị hoặc Giáo viên tạo và mời vào.',
  },
  exams: {
    label: 'Tra cứu phòng thi',
    description: 'Học sinh nhập họ tên và lớp để xem số báo danh, phòng thi, lịch thi; giáo viên xem cả lớp.',
  },
}
