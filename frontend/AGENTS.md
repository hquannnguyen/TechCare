# Frontend UI Rules (TechCare)

## Design Tokens (Khóa cứng — không tự bịa màu hex mới)
- Canvas: `#FAF9F5` (`bg-canvas`), Sidebar/Surface phụ: `#F2F0EA` (`bg-parchment`), Card: `#FFFFFF` viền `border-stone-200/85`.
- Primary Ink: `#141413` (`ink-950`), Accent duy nhất: Terracotta `#C45D3A` (`terracotta-600`).
- Font: `Lora` (tiêu đề trang & số KPI lớn), `Plus Jakarta Sans` (UI/body), `JetBrains Mono` + `tabular-nums` (mã `REQ-`, số `SN-`, ngày giờ, tiền VNĐ).

## Quy tắc Motion & UX
- Ưu tiên micro-interaction gọn (`cubic-bezier(0.23, 1, 0.32, 1)`), nút bấm có `active:scale-[0.97]`.
- Modal phải đóng được bằng phím `Esc`, khóa scroll nền, hỗ trợ `prefers-reduced-motion`.
- Mọi form đều validate client (`react-hook-form`) và hiển thị nguyên văn `message` lỗi từ Spring Boot (`extractErrorMessage`).

## Kiểm chứng sau khi sửa UI
- Luôn chạy `npm run build` trong `frontend/` để đảm bảo không lỗi cú pháp/Tailwind.
- Dùng MCP Playwright mở `http://localhost:5173` kiểm tra desktop (`1440x900`) và mobile (`390x844`).
- Giữ nguyên API endpoints, nghiệp vụ và phân quyền.
