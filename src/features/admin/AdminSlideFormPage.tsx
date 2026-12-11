import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { imageUrl } from "../../services/tourApi";
import {
  AdminAuthError,
  createSlide,
  fetchAdminSlideDetail,
  updateSlide,
  uploadImage,
} from "../../services/adminApi";
import { kiemSlide, slideRong, slideTu, type SlideForm } from "../admin-v2/slideLogic";
import "./admin.css";

// Vòng 28: giữ giá dạng chuỗi trong lúc nhập (ô trống ≠ 0), đổi sang số lúc lưu — cùng luật với CMS v2 (admin-v2/slideLogic)
type Draft = SlideForm & { id: string | null };

function emptyDraft(): Draft {
  return { id: null, ...slideRong() };
}

// S7 — Thêm/sửa slide banner (context/PRD.md AC-19, AC-20). Dùng chung cho
// /admin/slides/new và /admin/slides/:id/edit, giống pattern AdminTourFormPage.
export default function AdminSlideFormPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isNew = !id;

  const [draft, setDraft] = useState<Draft | null>(isNew ? emptyDraft() : null);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [loi, setLoi] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isNew || !id) return;
    fetchAdminSlideDetail(id)
      .then((s) => setDraft({ id: s.id, ...slideTu(s) }))
      .catch((err) => {
        if (err instanceof AdminAuthError) {
          navigate("/admin", { replace: true });
          return;
        }
        setLoadError(err instanceof Error ? err.message : "Không tải được dữ liệu");
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loadError) {
    return (
      <div className="admin-shell wide">
        <div className="admin-error-banner">{loadError}</div>
        <button className="admin-btn-ghost" onClick={() => navigate("/admin/slides")} style={{ marginTop: 12 }}>
          ← Quay lại danh sách slide
        </button>
      </div>
    );
  }

  if (!draft) {
    return <div className="admin-shell wide"><div className="admin-empty">Đang tải...</div></div>;
  }

  async function onPickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !draft) return;
    setUploading(true);
    setUploadError(null);
    try {
      const path = await uploadImage(file);
      setDraft({ ...draft, anhUrl: path, tenAnh: draft.tenAnh || file.name });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload thất bại");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function onSave() {
    if (!draft) return;
    setTouched(true);
    const kt = kiemSlide(draft);
    if (!kt.req) { setLoi(kt.loi); return; }
    setLoi({});
    setSaving(true);
    try {
      const req = kt.req;
      if (draft.id) {
        await updateSlide(draft.id, req);
      } else {
        await createSlide(req);
      }
      navigate("/admin/slides");
    } catch (err) {
      if (err instanceof AdminAuthError) {
        navigate("/admin", { replace: true });
        return;
      }
      alert(err instanceof Error ? err.message : "Không lưu được");
    } finally {
      setSaving(false);
    }
  }

  const missingAnh = touched && !draft.anhUrl;
  const missingTenAnh = touched && !draft.tenAnh.trim();
  const missingTen = touched && !draft.ten.trim();

  return (
    <div className="admin-shell wide">
      <div className="admin-topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <Link to="/admin/slides" className="admin-btn-ghost" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            ← Danh sách slide
          </Link>
          <h1 className="admin-title" style={{ margin: 0 }}>{isNew ? "Thêm slide" : "Sửa slide"}</h1>
        </div>
        <button className="admin-btn-primary" onClick={onSave} disabled={saving}>{saving ? "Đang lưu..." : "Lưu"}</button>
      </div>
      <div className="admin-card">
        <div className="admin-photos">
          <div className={`admin-photo${missingAnh ? " has-error" : ""}`}>
            <label>Ảnh nền</label>
            <div className={`admin-photo-box${uploading ? " uploading" : ""}`} onClick={() => document.getElementById("slide-photo-input")?.click()}>
              {draft.anhUrl
                ? <img src={imageUrl(draft.anhUrl)} alt="" />
                : <span style={{ color: "var(--color-text-muted)", fontSize: "var(--text-xs)" }}>Bấm để chọn ảnh</span>}
              <span className="edit-badge">✎</span>
            </div>
            <input id="slide-photo-input" type="file" accept="image/*" style={{ display: "none" }} onChange={onPickPhoto} />
            {uploadError && <span className="err-msg">{uploadError}</span>}
            {missingAnh && <span className="err-msg">Bắt buộc chọn ảnh</span>}
          </div>
        </div>
        <div className={`admin-field${missingTenAnh ? " has-error" : ""}`}>
          <label>Tên ảnh</label>
          <input value={draft.tenAnh} onChange={(e) => setDraft({ ...draft, tenAnh: e.target.value })} />
          {missingTenAnh && <span className="err-msg">Bắt buộc nhập tên ảnh</span>}
        </div>
        <div className={`admin-field${missingTen ? " has-error" : ""}`}>
          <label>Tiêu đề</label>
          <input value={draft.ten} onChange={(e) => setDraft({ ...draft, ten: e.target.value })} />
          {missingTen && <span className="err-msg">Bắt buộc nhập tiêu đề</span>}
        </div>
        <div className="admin-field">
          <label>Mô tả</label>
          <input value={draft.moTa} onChange={(e) => setDraft({ ...draft, moTa: e.target.value })} />
        </div>
        <div className="admin-field">
          <label>Nhãn lịch khởi hành (hiện trên banner)</label>
          <input value={draft.lichKhoiHanh} onChange={(e) => setDraft({ ...draft, lichKhoiHanh: e.target.value })} />
        </div>
        {/* Vòng 11 (AC-45) — banner hero hiện 3 dòng: Người lớn (= giá cặp đôi) / Trẻ em /
            Trẻ ≤2t. "Giá cá nhân" giữ trong CMS nhưng KHÔNG hiện trên banner. */}
        <div className="admin-form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-md)" }}>
          <div className={`admin-field${loi.giaCapDoi ? " has-error" : ""}`}>
            <label>Giá người lớn (hiện trên banner, VNĐ)</label>
            <input inputMode="numeric" value={draft.giaCapDoi} onChange={(e) => setDraft({ ...draft, giaCapDoi: e.target.value })} />
            {loi.giaCapDoi && <span className="err-msg">{loi.giaCapDoi}</span>}
          </div>
          <div className={`admin-field${loi.giaTreEm ? " has-error" : ""}`}>
            <label>Giá trẻ em (hiện trên banner, VNĐ)</label>
            <input inputMode="numeric" value={draft.giaTreEm} onChange={(e) => setDraft({ ...draft, giaTreEm: e.target.value })} />
            {loi.giaTreEm && <span className="err-msg">{loi.giaTreEm}</span>}
          </div>
          <div className={`admin-field${loi.giaTreDuoi2 ? " has-error" : ""}`}>
            <label>Giá trẻ ≤2t (hiện trên banner nếu nhập, VNĐ — 0 = Miễn phí)</label>
            <input inputMode="numeric" value={draft.giaTreDuoi2} onChange={(e) => setDraft({ ...draft, giaTreDuoi2: e.target.value })} />
            {loi.giaTreDuoi2 && <span className="err-msg">{loi.giaTreDuoi2}</span>}
          </div>
          <div className={`admin-field${loi.giaCaNhan ? " has-error" : ""}`}>
            <label>Giá cá nhân (lưu trữ, không hiện trên banner, VNĐ)</label>
            <input inputMode="numeric" value={draft.giaCaNhan} onChange={(e) => setDraft({ ...draft, giaCaNhan: e.target.value })} />
            {loi.giaCaNhan && <span className="err-msg">{loi.giaCaNhan}</span>}
          </div>
        </div>
        <div className="admin-field">
          <label>Ghi chú (nội bộ, không hiện trên banner — không bắt buộc)</label>
          <input value={draft.ghiChu} onChange={(e) => setDraft({ ...draft, ghiChu: e.target.value })} />
        </div>
        <div className="admin-field">
          <label>Trạng thái</label>
          <select value={draft.trangThai} onChange={(e) => setDraft({ ...draft, trangThai: e.target.value as "hoat_dong" | "an" })}>
            <option value="hoat_dong">Đang hoạt động</option>
            <option value="an">Ngừng hoạt động</option>
          </select>
        </div>
      </div>
    </div>
  );
}
