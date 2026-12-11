import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { clearStoredAuth, getStoredAuth } from "../../services/adminApi";
import "../admin/admin.css";
import { Icon } from "./icons";
import "./cms-v2.css";

// Khung CMS v2 (vòng 14, AC-54, DESIGN-SYSTEM.md C32): sidebar 2 nhóm, mục đang mở đánh dấu, mục vòng
// sau hiện mờ + không bấm được để thấy toàn cảnh mô hình. Chưa đăng nhập → về màn đăng nhập hiện hành
// kèm đường dẫn quay lại; backend vẫn tự chặn /api/v2/admin/**, đây chỉ là lớp tiện cho người dùng.
type Muc = { key: string; nhan: string; sau?: boolean };

const DANH_MUC: Muc[] = [
  { key: "dich-vu", nhan: "Dịch vụ" },
  { key: "loai-xe", nhan: "Loại xe" },
  { key: "diem", nhan: "Điểm" },
  { key: "chang", nhan: "Chặng" },
  { key: "tuyen", nhan: "Tuyến & Nốt" },
  { key: "bang-gia", nhan: "Bảng giá" },
];
const VAN_HANH: Muc[] = [
  { key: "booking", nhan: "Booking" },
  { key: "xe", nhan: "Xe" },
  { key: "tour", nhan: "Tour" },
  { key: "khach-san", nhan: "Khách sạn" },
  { key: "nha-hang", nhan: "Nhà hàng" },
  { key: "dai-ly", nhan: "Đại lý" },
  { key: "khuyen-mai", nhan: "Khuyến mại" },
];
const CAI_DAT: Muc[] = [
  { key: "cau-hinh-dai-ly", nhan: "Cấu hình Đại lý" },
];
// Vòng 28 (AC-127): nhóm thứ tư của bản thiết kế
const QUAN_LY_WEBSITE: Muc[] = [
  { key: "slide-banner", nhan: "Slide banner" },
];

// Inter của gói otm (DESIGN-SYSTEM.md §6b.10) nạp KHI khung v2 mở, gỡ khi rời — KHÔNG khai ở index.html: một <link> toàn cục sẽ làm
// mọi chữ "Inter" ở trang công khai (vd <text> trong SVG) đổi từ font hệ thống sang Inter thật, đúng thứ Authority cấm động vào.
const INTER_HREF = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap";
function useInterFont() {
  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = INTER_HREF;
    link.dataset.otmFont = "1";
    document.head.appendChild(link);
    return () => link.remove();
  }, []);
}

export default function AdminV2Layout({ children }: { children: React.ReactNode }) {
  const loc = useLocation();
  const navigate = useNavigate();
  useInterFont();
  const [moMenu, setMoMenu] = useState(false); // chỉ có nghĩa ở màn hẹp: sidebar gập lại, mở bằng nút Menu

  if (!getStoredAuth()) {
    return <Navigate to={`/admin?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  }

  let username = "Admin";
  try {
    const [u] = atob((getStoredAuth() ?? "").slice(6)).split(":");
    if (u) username = u;
  } catch {
    // giữ "Admin"
  }

  function item(m: Muc) {
    const dangMo = loc.pathname === `/admin-v2/${m.key}` || loc.pathname.startsWith(`/admin-v2/${m.key}/`);
    const cls = `cms-side-item${dangMo ? " active" : ""}${m.sau ? " is-soon" : ""}`;
    if (m.sau) {
      return (
        <button key={m.key} type="button" className={cls} disabled title="Sắp có — làm ở vòng sau">
          <Icon ten={m.key} /><span className="cms-side-nhan">{m.nhan}</span><span className="step">Sắp có</span>
        </button>
      );
    }
    return (
      <Link key={m.key} to={`/admin-v2/${m.key}`} className={cls} aria-current={dangMo ? "page" : undefined}>
        <Icon ten={m.key} /><span className="cms-side-nhan">{m.nhan}</span>{dangMo && <span className="cms-side-dot" aria-hidden="true" />}
      </Link>
    );
  }

  return (
    <div className="cms-app">
      <div className="cms-layout">
        <aside className="cms-side" aria-label="Menu quản trị v2">
          <div className="cms-side-brand">
            <span className="badge" aria-hidden="true">SG</span>
            <span>DemoTravel<small>Open Tour Manager</small></span>
          </div>
          <button type="button" className="cms-side-toggle admin-btn-ghost" aria-expanded={moMenu} aria-controls="cms-side-body" onClick={() => setMoMenu(!moMenu)}>
            {moMenu ? "Đóng menu" : "Menu"}
          </button>
          <div id="cms-side-body" className={`cms-side-body${moMenu ? " open" : ""}`} onClick={() => setMoMenu(false)}>
            <nav className="cms-side-nav" aria-label="Các mục quản trị">
              <div className="cms-side-label">Danh mục</div>
              {DANH_MUC.map(item)}
              <div className="cms-side-label">Vận hành</div>
              {VAN_HANH.map(item)}
              <div className="cms-side-label">Cài đặt</div>
              {CAI_DAT.map(item)}
              <div className="cms-side-label">Quản lý website</div>
              {QUAN_LY_WEBSITE.map(item)}
            </nav>
            <div className="cms-side-user">
              <span className="avatar" aria-hidden="true">{username.charAt(0).toUpperCase()}</span>
              <span className="who">{username}<small>Quản trị viên</small></span>
              <button
                type="button"
                className="cms-side-item cms-logout"
                onClick={() => { clearStoredAuth(); navigate("/admin", { replace: true }); }}
              >
                Đăng xuất
              </button>
            </div>
          </div>
        </aside>
        <div className="cms-main"><div className="cms-body">{children}</div></div>
      </div>
    </div>
  );
}
