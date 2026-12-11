import { useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { getStoredAuth, login } from "../../services/adminApi";
import "./admin.css";

// S3 — Đăng nhập admin (AC-12). Basic Auth, tài khoản lấy từ biến môi trường của API.
export default function AdminLoginPage() {
  const navigate = useNavigate();
  // Vòng 14: CMS v2 đẩy về đây kèm ?next=/admin-v2/... — chỉ nhận đường dẫn nội bộ của v2 (chống
  // open-redirect); không có next thì hành vi v1 giữ nguyên.
  const [params] = useSearchParams();
  const next = params.get("next");
  const dich = next && /^\/admin-v2(\/|$)/.test(next) && !next.includes("//") ? next : "/admin/tours";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<"sai" | "mang" | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Điều hướng trong render body (không phải useEffect/handler) từng làm React cảnh báo
  // "Cannot update a component while rendering a different component" và đôi khi lọt vào
  // route không tồn tại → màn trắng — phát hiện qua dogfood đợt 1 (harness-user-edge).
  // <Navigate> là cách khai báo đúng, không gọi navigate() ngay trong thân hàm render.
  if (getStoredAuth()) {
    return <Navigate to={dich} replace />;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const ok = await login(username, password);
      if (ok) {
        navigate(dich, { replace: true });
      } else {
        setError("sai");
      }
    } catch {
      // fetch() ném lỗi khi mất mạng/API chết — trước đó không bắt, nút "Đang kiểm
      // tra..." treo vô thời hạn (phát hiện qua dogfood đợt 1, harness-user-edge).
      setError("mang");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="admin-shell login-shell">
      <div className="admin-card">
        <div style={{ textAlign: "center", marginBottom: 8 }}>
          <img src="/images/logo.svg" alt="DemoTravel" style={{ height: 36, width: "auto" }} />
        </div>
        <h1 className="admin-title" style={{ textAlign: "center" }}>Đăng nhập quản trị</h1>
        {error === "sai" && <div className="admin-error-banner">Sai tên đăng nhập hoặc mật khẩu</div>}
        {error === "mang" && <div className="admin-error-banner">Không kết nối được máy chủ, vui lòng thử lại</div>}
        <form onSubmit={submit}>
          <div className="admin-field">
            <label htmlFor="admin-user">Tên đăng nhập</label>
            <input id="admin-user" value={username} onChange={(e) => setUsername(e.target.value)} autoFocus />
          </div>
          <div className="admin-field">
            <label htmlFor="admin-pass">Mật khẩu</label>
            <input id="admin-pass" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button className="admin-login-btn" type="submit" disabled={submitting}>
            {submitting ? "Đang kiểm tra..." : "Đăng nhập"}
          </button>
        </form>
      </div>
    </div>
  );
}
