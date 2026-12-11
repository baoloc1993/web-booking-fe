import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AdminAuthError,
  fetchAdminDonHang,
  updateDonHangTrangThai,
  type AdminDonHangDetail,
  type AdminDonHangTrangThai,
} from "../../services/adminApi";
import "./admin.css";

type LoadState = { status: "loading" } | { status: "error"; message: string } | { status: "ok"; data: AdminDonHangDetail[] };

const TRANG_THAI_LIST: { ma: AdminDonHangTrangThai; ten: string }[] = [
  { ma: "CHO_XAC_NHAN", ten: "Chờ xác nhận" },
  { ma: "DA_THANH_TOAN", ten: "Đã thanh toán" },
  { ma: "DA_HUY", ten: "Đã huỷ" },
];

const PHUONG_THUC_TEN: Record<string, string> = {
  CHUYEN_KHOAN: "Chuyển khoản ngân hàng",
  VAN_PHONG: "Thanh toán tại văn phòng",
  THE_QUOC_TE: "Thẻ quốc tế",
  QR_MB: "QR MB Bank",
};

// S10 — Danh sách đơn hàng ở admin (context/PRD.md AC-28, AC-29).
export default function AdminDonHangListPage() {
  const navigate = useNavigate();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [search, setSearch] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  // Dogfood vai edge (2026-08-27) phát hiện: đổi trạng thái lỗi mạng không có bất kỳ
  // thông báo nào (chỉ dropdown âm thầm quay về giá trị cũ), thành công cũng vậy — admin
  // không có cách nào biết thao tác có ăn hay không ngoài F5 lại trang. rowMsg hiện
  // ngay cạnh dropdown của đúng dòng đó: lỗi giữ tới khi thao tác tiếp theo, thành công
  // tự ẩn sau 2s (không dùng alert() — chặn cả trang, và một số công cụ tự động hoá
  // trình duyệt tự dismiss alert khiến không "thấy" được nó dù nó có xảy ra).
  const [rowMsg, setRowMsg] = useState<{ id: string; kind: "error" | "ok"; text: string } | null>(null);

  function load() {
    setState({ status: "loading" });
    fetchAdminDonHang()
      .then((data) => setState({ status: "ok", data }))
      .catch((err) => {
        if (err instanceof AdminAuthError) {
          navigate("/admin", { replace: true });
          return;
        }
        setState({ status: "error", message: err.message ?? "Không tải được dữ liệu" });
      });
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, []);

  async function onDoiTrangThai(id: string, trangThai: AdminDonHangTrangThai) {
    if (state.status !== "ok") return;
    setSavingId(id);
    setRowMsg(null);
    try {
      const updated = await updateDonHangTrangThai(id, trangThai);
      setState({ status: "ok", data: state.data.map((d) => (d.id === id ? updated : d)) });
      setRowMsg({ id, kind: "ok", text: "Đã lưu" });
      setTimeout(() => setRowMsg((cur) => (cur?.id === id && cur.kind === "ok" ? null : cur)), 2000);
    } catch (err) {
      if (err instanceof AdminAuthError) {
        navigate("/admin", { replace: true });
        return;
      }
      setRowMsg({ id, kind: "error", text: err instanceof Error ? err.message : "Không đổi được trạng thái" });
    } finally {
      setSavingId(null);
    }
  }

  const rows = state.status === "ok"
    ? state.data.filter(
        (d) => d.maDon.toLowerCase().includes(search.toLowerCase()) || d.hoTen.toLowerCase().includes(search.toLowerCase()),
      )
    : [];
  const coTimKiem = search.trim() !== "";

  return (
    <div className="admin-shell wide">
      <div className="admin-topbar">
        <h1 className="admin-title" style={{ margin: 0 }}>Đơn hàng</h1>
      </div>

      {state.status === "ok" && (
        <div className="admin-field">
          <input placeholder="Tìm theo mã đơn/tên khách" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      )}

      {state.status === "loading" && <div className="admin-empty">Đang tải...</div>}

      {state.status === "error" && (
        <div className="admin-error-banner">
          {state.message}{" "}
          <button className="admin-btn-ghost" onClick={load}>Thử lại</button>
        </div>
      )}

      {state.status === "ok" && state.data.length === 0 && (
        <div className="admin-empty">Chưa có đơn hàng nào</div>
      )}

      {state.status === "ok" && state.data.length > 0 && rows.length === 0 && coTimKiem && (
        <div className="admin-empty">Không tìm thấy đơn hàng phù hợp</div>
      )}

      {state.status === "ok" && rows.length > 0 && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Mã đơn</th><th>Tour</th><th>Khách</th><th>Số khách</th><th>Phương thức</th>
                <th>Tổng tiền</th><th>Trạng thái</th><th>Ngày tạo</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.id}>
                  <td>{d.maDon}</td>
                  <td>
                    {d.tenTour}
                    {d.soNgayThucTe != null && (
                      <>
                        <br />
                        <span className="admin-donhang-sub">Rút ngắn còn {d.soNgayThucTe} ngày</span>
                      </>
                    )}
                  </td>
                  <td>
                    {d.hoTen}
                    <br />
                    <span className="admin-donhang-sub">{d.soDienThoai}</span>
                  </td>
                  <td>
                    {[
                      `${d.soNguoiLon} người lớn`,
                      d.soTreEm > 0 ? `${d.soTreEm} trẻ em` : null,
                      d.soTreDuoi2 > 0 ? `${d.soTreDuoi2} trẻ ≤2t` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </td>
                  <td>{PHUONG_THUC_TEN[d.phuongThuc] ?? d.phuongThuc}</td>
                  <td>{d.tongTien.toLocaleString("vi-VN")} đ</td>
                  <td>
                    <span className={`admin-badge-trangthai admin-trangthai-${d.trangThai}`} />
                    <select
                      className="admin-donhang-select"
                      value={d.trangThai}
                      disabled={savingId === d.id}
                      onChange={(e) => onDoiTrangThai(d.id, e.target.value as AdminDonHangTrangThai)}
                    >
                      {TRANG_THAI_LIST.map((t) => (
                        <option key={t.ma} value={t.ma}>{t.ten}</option>
                      ))}
                    </select>
                    {rowMsg?.id === d.id && (
                      <span className={rowMsg.kind === "error" ? "admin-donhang-msg-error" : "admin-donhang-msg-ok"}>
                        {rowMsg.text}
                      </span>
                    )}
                  </td>
                  <td>{new Date(d.taoLuc).toLocaleString("vi-VN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
