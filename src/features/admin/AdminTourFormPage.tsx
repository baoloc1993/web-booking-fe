import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AdminAuthError,
  createTour,
  fetchAdminTourDetail,
  updateTour,
  uploadImage,
  type AdminTourDetail,
  type AdminTourRequest,
} from "../../services/adminApi";
import { imageUrl } from "../../services/tourApi";
import "./admin.css";

const THU_OPTIONS = ["Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy", "Chủ nhật"];

// Vòng 11 (AC-46) — chuẩn hoá giờ về "HH:MM". "8g00"/"8h30" → "08:00"/"08:30";
// đã đúng dạng thì giữ; không nhận diện được → "" (ô <input type="time"> để trống,
// admin nhập lại — dữ liệu suy diễn từ migrate vòng 10 buộc phải rà tay).
function chuanHoaGio(gio: string): string {
  const g = (gio ?? "").trim();
  const m = g.match(/^(\d{1,2})[hg:](\d{2})$/);
  if (!m) return "";
  return `${m[1].padStart(2, "0")}:${m[2]}`;
}

// Vòng 11 (AC-46) — builder mốc giờ: mỗi chặng N mốc, mỗi mốc 3 ô (giờ/hoạt động/ghi chú).
type MocGioDraft = { gio: string; hoatDong: string; ghiChu: string };
type DayDraft = { thu: string; ten: string; mocGio: MocGioDraft[]; anhUrl: string | null };
type PointDraft = { ten: string; moTa: string; gia: string; anhUrl: string | null };
type StopDraft = { ten: string; maQuocGia: string };
// noiDungDoanVan nhập ở form dạng 1 ô textarea nhiều dòng, mỗi dòng = 1 đoạn văn khi
// gửi lên (khớp cách BE ghép lại bằng "\n", xem AdminTourService.apply()).
type PriceItemDraft = { tieuDe: string; noiDungTieuDe: string; noiDungDoanVanText: string };

type FormDraft = {
  hanhTrinh: string;
  soNgay: string;
  soDem: string;
  diemXuatPhat: string;
  diemThamGia: string;
  tanSuatKhoiHanh: string;
  ngonNguHdv: string;
  giaCoBanPerKhach: string;
  giaTreEm: string;
  giaTreDuoi2: string;
  anhUrl: string | null;
  bannerUrl: string | null;
  anhHanhTrinhUrl: string | null;
  youtubeUrl: string;
  days: DayDraft[];
  points: PointDraft[];
  stops: StopDraft[];
  bangGia: PriceItemDraft[];
};

function emptyDraft(): FormDraft {
  return {
    hanhTrinh: "", soNgay: "1", soDem: "0", diemXuatPhat: "", diemThamGia: "", tanSuatKhoiHanh: "",
    ngonNguHdv: "Tiếng Việt", giaCoBanPerKhach: "", giaTreEm: "", giaTreDuoi2: "",
    anhUrl: null, bannerUrl: null, anhHanhTrinhUrl: null, youtubeUrl: "",
    days: [], points: [], stops: [], bangGia: [],
  };
}

function toDraft(t: AdminTourDetail): FormDraft {
  return {
    hanhTrinh: t.hanhTrinh, soNgay: String(t.soNgay), soDem: String(t.soDem), diemXuatPhat: t.diemKhoiHanh,
    diemThamGia: t.diemThamGia ?? "",
    tanSuatKhoiHanh: t.tanSuatKhoiHanh, ngonNguHdv: t.ngonNguHdv,
    giaCoBanPerKhach: String(t.giaCoBanPerKhach ?? ""),
    giaTreEm: t.giaTreEm != null ? String(t.giaTreEm) : "",
    giaTreDuoi2: t.giaTreDuoi2 != null ? String(t.giaTreDuoi2) : "",
    anhUrl: t.anhUrl, bannerUrl: t.bannerUrl,
    anhHanhTrinhUrl: t.anhHanhTrinhUrl, youtubeUrl: t.youtubeUrl ?? "",
    days: t.lichTrinh.map((d) => {
      const [thu, ...rest] = d.tieuDe.split(" — ");
      return {
        thu: THU_OPTIONS.includes(thu) ? thu : THU_OPTIONS[0],
        ten: rest.length > 0 ? rest.join(" — ") : d.tieuDe,
        mocGio: d.mocGio.map((m) => ({
          gio: chuanHoaGio(m.gio),
          hoatDong: m.hoatDong,
          ghiChu: m.ghiChu ?? "",
        })),
        anhUrl: d.anhUrl,
      };
    }),
    points: t.diemThamQuan.map((p) => ({ ten: p.ten, moTa: p.moTa ?? "", gia: p.gia ?? "", anhUrl: p.anhUrl })),
    stops: t.diemDung.map((s) => ({ ten: s.ten, maQuocGia: s.maQuocGia })),
    bangGia: t.bangGia.map((m) => ({
      tieuDe: m.tieuDe, noiDungTieuDe: m.noiDungTieuDe, noiDungDoanVanText: m.noiDungDoanVan.join("\n"),
    })),
  };
}

function toRequest(d: FormDraft): AdminTourRequest {
  return {
    // Vòng 11 (AC-42) — ten_tuyen đổi nghĩa = "tên tour"; ghi cùng giá trị với hanh_trinh
    // (không còn dropdown 9 tuyến màu).
    tenTuyen: d.hanhTrinh,
    hanhTrinh: d.hanhTrinh,
    soNgay: Math.max(1, Number(d.soNgay) || 1),
    soDem: Math.max(0, Number(d.soDem) || 0),
    diemKhoiHanh: d.diemXuatPhat,
    diemThamGia: d.diemThamGia || null,
    tanSuatKhoiHanh: d.tanSuatKhoiHanh,
    ngonNguHdv: d.ngonNguHdv,
    giaCoBanPerKhach: Number(d.giaCoBanPerKhach) || 0,
    giaTreEm: d.giaTreEm.trim() === "" ? null : Number(d.giaTreEm),
    giaTreDuoi2: d.giaTreDuoi2.trim() === "" ? null : Number(d.giaTreDuoi2),
    anhUrl: d.anhUrl,
    bannerUrl: d.bannerUrl,
    anhHanhTrinhUrl: d.anhHanhTrinhUrl,
    youtubeUrl: d.youtubeUrl || null,
    lichTrinh: d.days.map((day, i) => ({
      thuTuNgay: i + 1,
      tieuDe: `${day.thu} — ${day.ten}`,
      anhUrl: day.anhUrl,
      mocGio: day.mocGio
        .filter((m) => m.gio.trim() !== "" || m.hoatDong.trim() !== "")
        .map((m, k) => ({
          thuTuMoc: k + 1,
          gio: m.gio.trim(),
          hoatDong: m.hoatDong.trim(),
          ghiChu: m.ghiChu.trim() || null,
        })),
    })),
    diemThamQuan: d.points.map((p) => ({ ten: p.ten, moTa: p.moTa || null, gia: p.gia || null, anhUrl: p.anhUrl })),
    diemDung: d.stops.map((s) => ({ ten: s.ten, maQuocGia: s.maQuocGia })),
    // BE yêu cầu noiDungTieuDe bắt buộc (@NotBlank) dù form để tuỳ chọn — rơi về tieuDe
    // nếu admin bỏ trống, tránh 400 "ẩn" mà admin không hiểu vì sao Lưu thất bại.
    bangGia: d.bangGia
      .filter((m) => m.tieuDe.trim() || m.noiDungDoanVanText.trim())
      .map((m) => ({
        tieuDe: m.tieuDe,
        noiDungTieuDe: m.noiDungTieuDe.trim() || m.tieuDe,
        noiDungDoanVan: m.noiDungDoanVanText.split("\n").map((s) => s.trim()).filter(Boolean),
      })),
  };
}

function PhotoField({ label, hint, url, onUploaded }: { label: string; hint: string; url: string | null; onUploaded: (url: string) => void }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const path = await uploadImage(file);
      onUploaded(path);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload thất bại");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <div className="admin-photo">
      <label>{label} <span style={{ fontWeight: 400, color: "var(--color-text-muted)" }}>({hint})</span></label>
      <div className={`admin-photo-box${uploading ? " uploading" : ""}`} onClick={() => inputRef.current?.click()}>
        {url ? <img src={imageUrl(url)} alt="" /> : <span style={{ color: "var(--color-text-muted)", fontSize: "var(--text-xs)" }}>Bấm để chọn ảnh</span>}
        <span className="edit-badge">✎</span>
      </div>
      <input ref={inputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={onChange} />
      {error && <span className="err-msg">{error}</span>}
    </div>
  );
}

// S5 — Thêm/sửa tour (AC-14, AC-15, AC-17). Dùng chung cho cả /admin/tours/new và
// /admin/tours/:id/edit — một payload, một nút "Lưu" (DECISIONS.md 2026-08-21).
export default function AdminTourFormPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isNew = !id;

  const [draft, setDraft] = useState<FormDraft | null>(isNew ? emptyDraft() : null);
  const [tab, setTab] = useState<"lichtrinh" | "diemdulich" | "diemdung" | "banggia">("lichtrinh");
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (isNew) return;
    fetchAdminTourDetail(id).then((t) => {
      setDraft(toDraft(t));
    }).catch((err) => {
      if (err instanceof AdminAuthError) { navigate("/admin", { replace: true }); return; }
      setLoadError(err.message ?? "Không tải được tour");
    });
  }, [id, isNew, navigate]);

  if (loadError) {
    return <div className="admin-shell wide"><div className="admin-error-banner">{loadError}</div></div>;
  }
  if (!draft) {
    return <div className="admin-shell wide"><div className="admin-empty">Đang tải...</div></div>;
  }

  function update(patch: Partial<FormDraft>) {
    setDraft((d) => (d ? { ...d, ...patch } : d));
  }

  function addDay() {
    update({ days: [...draft!.days, { thu: THU_OPTIONS[0], ten: "", mocGio: [{ gio: "08:00", hoatDong: "", ghiChu: "" }], anhUrl: null }] });
  }
  function updateDay(i: number, patch: Partial<DayDraft>) {
    const days = draft!.days.slice();
    days[i] = { ...days[i], ...patch };
    update({ days });
  }
  function removeDay(i: number) {
    update({ days: draft!.days.filter((_, idx) => idx !== i) });
  }
  function addMoc(dayIdx: number) {
    const days = draft!.days.slice();
    days[dayIdx] = { ...days[dayIdx], mocGio: [...days[dayIdx].mocGio, { gio: "", hoatDong: "", ghiChu: "" }] };
    update({ days });
  }
  function updateMoc(dayIdx: number, mocIdx: number, patch: Partial<MocGioDraft>) {
    const days = draft!.days.slice();
    const mocGio = days[dayIdx].mocGio.slice();
    mocGio[mocIdx] = { ...mocGio[mocIdx], ...patch };
    days[dayIdx] = { ...days[dayIdx], mocGio };
    update({ days });
  }
  function removeMoc(dayIdx: number, mocIdx: number) {
    const days = draft!.days.slice();
    days[dayIdx] = { ...days[dayIdx], mocGio: days[dayIdx].mocGio.filter((_, k) => k !== mocIdx) };
    update({ days });
  }

  function addPoint() {
    update({ points: [...draft!.points, { ten: "", moTa: "", gia: "", anhUrl: null }] });
  }
  function updatePoint(i: number, patch: Partial<PointDraft>) {
    const points = draft!.points.slice();
    points[i] = { ...points[i], ...patch };
    update({ points });
  }
  function removePoint(i: number) {
    update({ points: draft!.points.filter((_, idx) => idx !== i) });
  }

  function addStop() {
    update({ stops: [...draft!.stops, { ten: "", maQuocGia: "" }] });
  }
  function updateStop(i: number, patch: Partial<StopDraft>) {
    const stops = draft!.stops.slice();
    stops[i] = { ...stops[i], ...patch };
    update({ stops });
  }
  function removeStop(i: number) {
    update({ stops: draft!.stops.filter((_, idx) => idx !== i) });
  }

  function addPriceItem() {
    update({ bangGia: [...draft!.bangGia, { tieuDe: "", noiDungTieuDe: "", noiDungDoanVanText: "" }] });
  }
  function updatePriceItem(i: number, patch: Partial<PriceItemDraft>) {
    const bangGia = draft!.bangGia.slice();
    bangGia[i] = { ...bangGia[i], ...patch };
    update({ bangGia });
  }
  function removePriceItem(i: number) {
    update({ bangGia: draft!.bangGia.filter((_, idx) => idx !== i) });
  }

  async function save() {
    setTouched(true);
    if (!draft!.hanhTrinh || !draft!.diemXuatPhat) return;
    // Vòng 11 (AC-46) — mỗi mốc giờ đã nhập phải đủ giờ "HH:MM" + hoạt động (backend
    // regex-check độc lập). Mốc trống hoàn toàn được lọc bỏ lúc gửi.
    const mocLoi = draft!.days.some((day) =>
      day.mocGio.some((m) => {
        const coNhap = m.gio.trim() !== "" || m.hoatDong.trim() !== "";
        return coNhap && (!/^\d{1,2}:\d{2}$/.test(m.gio.trim()) || m.hoatDong.trim() === "");
      }),
    );
    if (mocLoi) {
      setTab("lichtrinh");
      alert("Tab \"Lịch trình\" còn mốc giờ thiếu giờ (HH:MM) hoặc hoạt động — điền đủ hoặc xoá mốc đó.");
      return;
    }
    const thieuMucGia = draft!.bangGia.some((m) => !m.tieuDe.trim() || !m.noiDungDoanVanText.trim());
    if (thieuMucGia) {
      setTab("banggia");
      alert("Tab \"Bảng giá\" còn mục thiếu tiêu đề hoặc nội dung — điền đủ hoặc xoá mục đó.");
      return;
    }
    setSaving(true);
    try {
      const req = toRequest(draft!);
      if (isNew) await createTour(req); else await updateTour(id!, req);
      navigate("/admin/tours");
    } catch (err) {
      if (err instanceof AdminAuthError) { navigate("/admin", { replace: true }); return; }
      alert(err instanceof Error ? err.message : "Không lưu được");
    } finally {
      setSaving(false);
    }
  }

  const missingDeparture = touched && !draft.diemXuatPhat;

  return (
    <div className="admin-shell wide">
      <div className="admin-topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <Link to="/admin/tours" className="admin-btn-ghost" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            ← Danh sách tour
          </Link>
          <h1 className="admin-title" style={{ margin: 0 }}>{isNew ? "Thêm mới tour" : "Sửa tour"}</h1>
        </div>
        <button className="admin-btn-primary" onClick={save} disabled={saving}>{saving ? "Đang lưu..." : "Lưu"}</button>
      </div>

      <div className="admin-card">
        <div className={`admin-field${touched && !draft.hanhTrinh ? " has-error" : ""}`}>
          <label>Tên tour</label>
          <input value={draft.hanhTrinh} placeholder="Vd: TOKYO - YOKOHAMA - KAMAKURA - HAKONE - FUJI - TOKYO" onChange={(e) => update({ hanhTrinh: e.target.value })} />
          {touched && !draft.hanhTrinh && <span className="err-msg">Bắt buộc nhập tên tour</span>}
        </div>

        {/* Số ngày/số đêm nhập trực tiếp — trước đó suy ra ngầm từ số chặng ở tab Lịch
            trình, không có gợi ý gì nên admin tạo tour 1N0Đ dù định làm 2N1Đ (phát hiện
            qua dogfood đợt 1, harness-user-newbie). */}
        <div className="admin-grid-3">
          <div className="admin-field">
            <label>Tần suất khởi hành</label>
            <input value={draft.tanSuatKhoiHanh} placeholder="Vd: Chủ nhật hàng tuần" onChange={(e) => update({ tanSuatKhoiHanh: e.target.value })} />
          </div>
          <div className="admin-field">
            <label>Số ngày</label>
            <input type="number" min={1} value={draft.soNgay} onChange={(e) => update({ soNgay: e.target.value })} />
          </div>
          <div className="admin-field">
            <label>Số đêm</label>
            <input type="number" min={0} value={draft.soDem} onChange={(e) => update({ soDem: e.target.value })} />
          </div>
        </div>

        {/* Vòng 11 (AC-44) — 3 mức giá theo loại khách, nhập tay riêng. Trẻ em/≤2t để
            trống → API công khai coi = giá người lớn / 0đ cho tới khi admin nhập. Cho phép 0. */}
        <div className="admin-grid-3">
          <div className="admin-field">
            <label>Giá người lớn/khách (vnd)</label>
            <input type="number" min={0} value={draft.giaCoBanPerKhach} onChange={(e) => update({ giaCoBanPerKhach: e.target.value })} />
          </div>
          <div className="admin-field">
            <label>Giá trẻ em (trống = bằng giá người lớn)</label>
            <input type="number" min={0} value={draft.giaTreEm} onChange={(e) => update({ giaTreEm: e.target.value })} />
          </div>
          <div className="admin-field">
            <label>Giá trẻ ≤2t (trống = 0đ)</label>
            <input type="number" min={0} value={draft.giaTreDuoi2} onChange={(e) => update({ giaTreDuoi2: e.target.value })} />
          </div>
        </div>

        <div className="admin-grid-2">
          <div className={`admin-field${missingDeparture ? " has-error" : ""}`}>
            <label>Điểm xuất phát</label>
            <input value={draft.diemXuatPhat} onChange={(e) => update({ diemXuatPhat: e.target.value })} />
            {missingDeparture && <span className="err-msg">Bắt buộc nhập điểm xuất phát</span>}
          </div>
          <div className="admin-field">
            <label>Điểm tham gia <span style={{ fontWeight: 400, color: "var(--color-text-muted)" }}>(tuỳ chọn)</span></label>
            <input value={draft.diemThamGia} placeholder="Vd: Tokyo, Yokohama, Hakone" onChange={(e) => update({ diemThamGia: e.target.value })} />
          </div>
        </div>

        <div className="admin-photos">
          <PhotoField label="Ảnh hành trình" hint="575x602" url={draft.anhHanhTrinhUrl} onUploaded={(u) => update({ anhHanhTrinhUrl: u })} />
          <PhotoField label="Ảnh bìa (poster)" hint="470x250, trang chi tiết" url={draft.anhUrl} onUploaded={(u) => update({ anhUrl: u })} />
          <PhotoField label="Ảnh banner" hint="dùng ở card/danh sách" url={draft.bannerUrl} onUploaded={(u) => update({ bannerUrl: u })} />
        </div>

        <div className="admin-field">
          <label>Link youtube</label>
          <input value={draft.youtubeUrl} onChange={(e) => update({ youtubeUrl: e.target.value })} />
        </div>

        <div className="admin-tabs">
          <button className={tab === "lichtrinh" ? "active" : ""} onClick={() => setTab("lichtrinh")}>Lịch trình</button>
          <button className={tab === "diemdulich" ? "active" : ""} onClick={() => setTab("diemdulich")}>Điểm du lịch</button>
          <button className={tab === "diemdung" ? "active" : ""} onClick={() => setTab("diemdung")}>Điểm dừng</button>
          <button className={tab === "banggia" ? "active" : ""} onClick={() => setTab("banggia")}>Bảng giá</button>
        </div>

        {tab === "lichtrinh" && (
          <>
            {draft.days.map((day, i) => (
              <div className="admin-day-row" key={i}>
                <div>
                  <div className="admin-field">
                    <label>Thứ</label>
                    <select value={day.thu} onChange={(e) => updateDay(i, { thu: e.target.value })}>
                      {THU_OPTIONS.map((t) => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="admin-day-row-head">
                    <button className="admin-remove-link" onClick={() => removeDay(i)}>Xoá chặng</button>
                  </div>
                </div>
                <div>
                  <div className="admin-field"><label>Tên chặng</label><input value={day.ten} onChange={(e) => updateDay(i, { ten: e.target.value })} /></div>
                  {/* Vòng 11 (AC-46) — builder mốc giờ: N mốc/chặng, mỗi mốc giờ (HH:MM) /
                      hoạt động / ghi chú. Mốc trống hoàn toàn bị bỏ lúc lưu. */}
                  <div className="admin-field"><label>Mốc giờ trong ngày</label></div>
                  {day.mocGio.map((m, k) => (
                    <div className="admin-moc-row" key={k}>
                      <input
                        type="time"
                        aria-label={`Giờ mốc ${k + 1}`}
                        value={m.gio}
                        onChange={(e) => updateMoc(i, k, { gio: e.target.value })}
                      />
                      <input
                        placeholder="Hoạt động"
                        aria-label={`Hoạt động mốc ${k + 1}`}
                        value={m.hoatDong}
                        onChange={(e) => updateMoc(i, k, { hoatDong: e.target.value })}
                      />
                      <input
                        placeholder="Ghi chú (tuỳ chọn)"
                        aria-label={`Ghi chú mốc ${k + 1}`}
                        value={m.ghiChu}
                        onChange={(e) => updateMoc(i, k, { ghiChu: e.target.value })}
                      />
                      <button className="admin-remove-link" onClick={() => removeMoc(i, k)}>Xoá</button>
                    </div>
                  ))}
                  <button className="admin-add-link" onClick={() => addMoc(i)}>+ Thêm mốc giờ</button>
                </div>
                <PhotoField label="Ảnh bìa" hint="955 x 400" url={day.anhUrl} onUploaded={(u) => updateDay(i, { anhUrl: u })} />
              </div>
            ))}
            <button className="admin-add-link" onClick={addDay}>++ Thêm chặng</button>
          </>
        )}

        {tab === "diemdulich" && (
          <>
            {draft.points.map((p, i) => (
              <div className="admin-day-row" style={{ gridTemplateColumns: "1fr 200px" }} key={i}>
                <div>
                  <div className="admin-field"><label>Tên điểm</label><input value={p.ten} onChange={(e) => updatePoint(i, { ten: e.target.value })} /></div>
                  <div className="admin-field"><label>Mô tả</label><textarea value={p.moTa} onChange={(e) => updatePoint(i, { moTa: e.target.value })} /></div>
                  <div className="admin-field"><label>Giá (để trống nếu miễn phí)</label><input value={p.gia} onChange={(e) => updatePoint(i, { gia: e.target.value })} /></div>
                  <button className="admin-remove-link" onClick={() => removePoint(i)}>Xoá điểm</button>
                </div>
                <PhotoField label="Ảnh" hint="tuỳ chọn" url={p.anhUrl} onUploaded={(u) => updatePoint(i, { anhUrl: u })} />
              </div>
            ))}
            <button className="admin-add-link" onClick={addPoint}>++ Thêm điểm du lịch</button>
          </>
        )}

        {tab === "diemdung" && (
          <>
            {draft.stops.map((s, i) => (
              <div className="admin-day-row" style={{ gridTemplateColumns: "1fr 120px auto" }} key={i}>
                <div className="admin-field"><label>Tên điểm dừng</label><input value={s.ten} onChange={(e) => updateStop(i, { ten: e.target.value })} /></div>
                <div className="admin-field"><label>Mã quốc gia (ISO-2)</label><input value={s.maQuocGia} placeholder="vd: vn" maxLength={2} onChange={(e) => updateStop(i, { maQuocGia: e.target.value.toLowerCase() })} /></div>
                <button className="admin-remove-link" onClick={() => removeStop(i)}>Xoá</button>
              </div>
            ))}
            <button className="admin-add-link" onClick={addStop}>++ Thêm điểm dừng</button>
          </>
        )}

        {tab === "banggia" && (
          <>
            {draft.bangGia.map((m, i) => (
              <div className="admin-day-row" style={{ gridTemplateColumns: "1fr" }} key={i}>
                <div>
                  <div className={`admin-field${touched && !m.tieuDe.trim() ? " has-error" : ""}`}>
                    <label>Tiêu đề mục (vd: "Giá bao gồm")</label>
                    <input value={m.tieuDe} onChange={(e) => updatePriceItem(i, { tieuDe: e.target.value })} />
                    {touched && !m.tieuDe.trim() && <span className="err-msg">Bắt buộc nhập</span>}
                  </div>
                  <div className="admin-field">
                    <label>Tiêu đề mô tả (tuỳ chọn)</label>
                    <input value={m.noiDungTieuDe} onChange={(e) => updatePriceItem(i, { noiDungTieuDe: e.target.value })} />
                  </div>
                  <div className={`admin-field${touched && !m.noiDungDoanVanText.trim() ? " has-error" : ""}`}>
                    <label>Nội dung (mỗi dòng là một đoạn)</label>
                    <textarea value={m.noiDungDoanVanText} onChange={(e) => updatePriceItem(i, { noiDungDoanVanText: e.target.value })} />
                    {touched && !m.noiDungDoanVanText.trim() && <span className="err-msg">Bắt buộc nhập</span>}
                  </div>
                  <button className="admin-remove-link" onClick={() => removePriceItem(i)}>Xoá mục</button>
                </div>
              </div>
            ))}
            <button className="admin-add-link" onClick={addPriceItem}>++ Thêm mục bảng giá</button>
          </>
        )}
      </div>
    </div>
  );
}
