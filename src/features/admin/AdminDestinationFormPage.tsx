import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { imageUrl } from "../../services/tourApi";
import { CAC_VUNG } from "../open-tour/mockData";
import {
  AdminAuthError,
  createDestination,
  fetchAdminDestinationDetail,
  updateDestination,
  uploadImage,
  type AdminDestinationRequest,
} from "../../services/adminApi";
import "./admin.css";

type Draft = {
  id: string | null;
  thanhPho: string;
  soTour: string;
  vung: string;
  anhUrl: string;
  slug: string;
  noiDungText: string;
};

function emptyDraft(): Draft {
  return { id: null, thanhPho: "", soTour: "", vung: CAC_VUNG[0], anhUrl: "", slug: "", noiDungText: "" };
}

// CRM "Điểm đến yêu thích" — bug fix: thêm màn tạo/sửa bài viết điểm đến (dùng chung
// cho /admin/destinations/new và /admin/destinations/:id/edit, pattern AdminSlideFormPage).
// noiDungText: mỗi dòng một đoạn văn, cùng quy ước "Nội dung" ở AdminTourFormPage.
export default function AdminDestinationFormPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isNew = !id;

  const [draft, setDraft] = useState<Draft | null>(isNew ? emptyDraft() : null);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (isNew || !id) return;
    fetchAdminDestinationDetail(id)
      .then((d) => setDraft({
        id: d.id, thanhPho: d.thanhPho, soTour: d.soTour, vung: d.vung, anhUrl: d.anhUrl,
        slug: d.slug, noiDungText: d.noiDung.join("\n"),
      }))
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
        <button className="admin-btn-ghost" onClick={() => navigate("/admin/destinations")} style={{ marginTop: 12 }}>
          ← Quay lại danh sách điểm đến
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
      setDraft({ ...draft, anhUrl: path });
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
    if (!draft.anhUrl || !draft.thanhPho.trim() || !draft.soTour.trim() || !draft.vung.trim()) return;
    setSaving(true);
    try {
      const req: AdminDestinationRequest = {
        thanhPho: draft.thanhPho,
        soTour: draft.soTour,
        vung: draft.vung,
        anhUrl: draft.anhUrl,
        slug: draft.slug.trim(),
        noiDung: draft.noiDungText.split("\n").map((s) => s.trim()).filter(Boolean),
      };
      if (draft.id) {
        await updateDestination(draft.id, req);
      } else {
        await createDestination(req);
      }
      navigate("/admin/destinations");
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
  const missingThanhPho = touched && !draft.thanhPho.trim();
  const missingSoTour = touched && !draft.soTour.trim();

  return (
    <div className="admin-shell wide">
      <div className="admin-topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <Link to="/admin/destinations" className="admin-btn-ghost" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            ← Danh sách điểm đến
          </Link>
          <h1 className="admin-title" style={{ margin: 0 }}>{isNew ? "Thêm điểm đến" : "Sửa điểm đến"}</h1>
        </div>
        <button className="admin-btn-primary" onClick={onSave} disabled={saving}>{saving ? "Đang lưu..." : "Lưu"}</button>
      </div>
      <div className="admin-card">
        <div className="admin-photos">
          <div className={`admin-photo${missingAnh ? " has-error" : ""}`}>
            <label>Ảnh đại diện</label>
            <div className={`admin-photo-box${uploading ? " uploading" : ""}`} onClick={() => document.getElementById("destination-photo-input")?.click()}>
              {draft.anhUrl
                ? <img src={imageUrl(draft.anhUrl)} alt="" />
                : <span style={{ color: "var(--color-text-muted)", fontSize: "var(--text-xs)" }}>Bấm để chọn ảnh</span>}
              <span className="edit-badge">✎</span>
            </div>
            <input id="destination-photo-input" type="file" accept="image/*" style={{ display: "none" }} onChange={onPickPhoto} />
            {uploadError && <span className="err-msg">{uploadError}</span>}
            {missingAnh && <span className="err-msg">Bắt buộc chọn ảnh</span>}
          </div>
        </div>
        <div className="admin-grid-2">
          <div className={`admin-field${missingThanhPho ? " has-error" : ""}`}>
            <label>Thành phố</label>
            <input value={draft.thanhPho} placeholder="Vd: Paris" onChange={(e) => setDraft({ ...draft, thanhPho: e.target.value })} />
            {missingThanhPho && <span className="err-msg">Bắt buộc nhập tên thành phố</span>}
          </div>
          <div className="admin-field">
            <label>Vùng</label>
            <select value={draft.vung} onChange={(e) => setDraft({ ...draft, vung: e.target.value })}>
              {CAC_VUNG.map((v) => <option key={v}>{v}</option>)}
            </select>
          </div>
        </div>
        <div className="admin-grid-2">
          <div className={`admin-field${missingSoTour ? " has-error" : ""}`}>
            <label>Nhãn số tour (hiện trên thẻ)</label>
            <input value={draft.soTour} placeholder="Vd: HIỆN CÓ 3 TOUR" onChange={(e) => setDraft({ ...draft, soTour: e.target.value })} />
            {missingSoTour && <span className="err-msg">Bắt buộc nhập</span>}
          </div>
          <div className="admin-field">
            <label>Slug (đường dẫn trang chi tiết, để trống để tự sinh)</label>
            <input value={draft.slug} placeholder="Vd: paris" onChange={(e) => setDraft({ ...draft, slug: e.target.value })} />
          </div>
        </div>
        <div className="admin-field">
          <label>Nội dung bài viết <span style={{ fontWeight: 400, color: "var(--color-text-muted)" }}>(mỗi dòng là một đoạn)</span></label>
          <textarea rows={10} value={draft.noiDungText} onChange={(e) => setDraft({ ...draft, noiDungText: e.target.value })} />
        </div>
      </div>
    </div>
  );
}
