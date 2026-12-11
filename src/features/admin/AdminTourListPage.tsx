import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AdminAuthError, deleteTour, fetchAdminTours, type AdminTourSummary } from "../../services/adminApi";
import "./admin.css";

type LoadState = { status: "loading" } | { status: "error"; message: string } | { status: "ok"; data: AdminTourSummary[] };

// S4 — Danh sách tour ở admin (AC-13, AC-16).
export default function AdminTourListPage() {
  const navigate = useNavigate();
  const [state, setState] = useState<LoadState>({ status: "loading" });

  function load() {
    setState({ status: "loading" });
    fetchAdminTours()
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

  async function onDelete(id: string) {
    if (!confirm("Xoá tour này? Không thể hoàn tác.")) return;
    try {
      await deleteTour(id);
      load();
    } catch (err) {
      if (err instanceof AdminAuthError) {
        navigate("/admin", { replace: true });
        return;
      }
      alert(err instanceof Error ? err.message : "Không xoá được");
    }
  }

  return (
    <div className="admin-shell wide">
      <div className="admin-topbar">
        <h1 className="admin-title" style={{ margin: 0 }}>Danh sách tour</h1>
        <div>
          <Link className="admin-btn-primary" to="/admin/tours/new">+ Thêm mới tour</Link>
        </div>
      </div>

      {state.status === "loading" && <div className="admin-empty">Đang tải...</div>}

      {state.status === "error" && (
        <div className="admin-error-banner">
          {state.message}{" "}
          <button className="admin-btn-ghost" onClick={load}>Thử lại</button>
        </div>
      )}

      {state.status === "ok" && state.data.length === 0 && (
        <div className="admin-empty">Chưa có tour nào</div>
      )}

      {state.status === "ok" && state.data.length > 0 && (
        <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr><th>Tuyến</th><th>Hành trình</th><th>Thời gian</th><th></th></tr>
          </thead>
          <tbody>
            {state.data.map((t) => (
              <tr key={t.id}>
                <td>{t.tenTuyen}</td>
                <td>{t.hanhTrinh.split(" - ")[0]}</td>
                <td>{t.soNgay} ngày {t.soDem} đêm</td>
                <td>
                  <div style={{ display: "flex", gap: 8 }}>
                    <Link className="admin-btn-ghost admin-btn-edit" to={`/admin/tours/${t.id}/edit`}>Sửa</Link>
                    <button className="admin-btn-ghost admin-btn-danger" onClick={() => onDelete(t.id)}>Xoá</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}
