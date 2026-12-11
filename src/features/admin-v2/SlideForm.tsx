import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { slideApi, V2AuthError, V2Error, type Slide } from "../../services/adminV2Api";
import { cuonToiLoi, CrumbDetail, datChipCho, EmptyBox, Field, PageHead, Skeleton, useChanRoi, useDangNhapLai, useGhi, useXungDot } from "./cmsUi";
import OUpload from "./uploadUi";
import { kiemSlide, slideRong, slideTu, type SlideForm } from "./slideLogic";

// S37 — Thêm / Chỉnh sửa Slide banner (vòng 28, AC-128): TRANG RIÊNG (đúng bản thiết kế, không modal).
// Chỉ Ảnh nền, Tên ảnh, Tiêu đề bắt buộc. 4 ô giá là số đồng; Ghi chú là nội bộ (không ra banner).
type Tai = { kind: "loading" } | { kind: "notfound" } | { kind: "error"; message: string } | { kind: "ready"; slide: Slide | null };

export default function SlideFormPage() {
  const { id } = useParams();
  const dangNhapLai = useDangNhapLai();
  const [tai, setTai] = useState<Tai>({ kind: "loading" });
  const [lan, setLan] = useState(0);

  useEffect(() => {
    let huy = false;
    setTai({ kind: "loading" });
    (id ? slideApi.get(id) : Promise.resolve(null)).then(
      (slide) => { if (!huy) setTai({ kind: "ready", slide }); },
      (e) => {
        if (huy) return;
        if (e instanceof V2AuthError) return dangNhapLai();
        if (e instanceof V2Error && (e.status === 404 || e.status === 400)) return setTai({ kind: "notfound" });
        setTai({ kind: "error", message: e instanceof V2Error ? e.message : "Không tải được dữ liệu, vui lòng thử lại" });
      },
    );
    return () => { huy = true; };
  }, [id, lan, dangNhapLai]);

  if (tai.kind === "loading") return <Skeleton />;
  if (tai.kind === "notfound") {
    return (
      <div className="cms-empty" role="status">
        <p>Không tìm thấy slide này</p>
        <Link to="/admin-v2/slide-banner" className="admin-btn-primary" style={{ display: "inline-block", textDecoration: "none" }}>← Về danh sách slide</Link>
      </div>
    );
  }
  if (tai.kind === "error") return <EmptyBox text={tai.message} loi actionLabel="Thử lại" onAction={() => setLan((x) => x + 1)} />;
  return <SlideFormBody key={tai.slide ? `${tai.slide.id}-${lan}` : "moi"} slide={tai.slide} onTaiLai={() => setLan((x) => x + 1)} />;
}

function SlideFormBody({ slide, onTaiLai }: { slide: Slide | null; onTaiLai: () => void }) {
  const navigate = useNavigate();
  const ghi = useGhi();
  const guiRef = useRef(false); // khoá ĐỒNG BỘ — bấm Lưu dồn chỉ tạo một slide
  const [f, setF] = useState<SlideForm>(() => (slide ? slideTu(slide) : slideRong()));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dangTai, setDangTai] = useState(0); // số ảnh đang lên — khoá Lưu khi > 0
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [loiChung, setLoiChung] = useState<string | null>(null);
  const [daXoa, setDaXoa] = useState(false);
  const sua = !!slide;

  const { roi, boChan, hop } = useChanRoi({ dirty, dangGuiRef: guiRef, onBo: () => navigate("/admin-v2/slide-banner") });
  // 409 `version:` → giữ nguyên chữ đã gõ + "Tải bản mới" (bấm mới nạp lại từ server)
  const xd = useXungDot(async () => { onTaiLai(); return null; });

  const set = <K extends keyof SlideForm>(k: K, v: SlideForm[K]) => {
    setF((x) => ({ ...x, [k]: v }));
    setDirty(true);
    setLoi((l) => { if (!(k in l)) return l; const n = { ...l }; delete n[k]; return n; });
    setLoiChung(null);
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (guiRef.current || busy || dangTai > 0) return;
    setLoiChung(null);
    const kt = kiemSlide(f);
    if (!kt.req) { setLoi(kt.loi); cuonToiLoi(); return; }
    xd.xoa();
    setDaXoa(false);
    guiRef.current = true;
    setBusy(true);
    setLoi({});
    const req = kt.req;
    const r = await ghi(() => (slide ? slideApi.update(slide.id, req, slide.version) : slideApi.create(req)));
    guiRef.current = false;
    setBusy(false);
    if (r.ok) {
      boChan();
      setDirty(false);
      datChipCho("luu");
      navigate("/admin-v2/slide-banner");
      return;
    }
    if (r.error.status === 404) setDaXoa(true);
    if (xd.xuLy(r.error)) return;
    if (r.error.field) { setLoi({ [r.error.field]: r.error.message }); cuonToiLoi(); } else setLoiChung(r.error.message);
  }

  return (
    <>
      <CrumbDetail backTo="/admin-v2/slide-banner" ten={sua ? `Sửa ${slide!.ten}` : "Thêm slide"} muc="Slide banner" />
      <PageHead
        title={sua ? "Chỉnh sửa slide" : "Thêm slide"}
        sub="Cập nhật nội dung hiển thị trên banner website"
        action={(
          <div className="cms-row-actions">
            <button type="button" className="admin-btn-ghost" onClick={roi} disabled={busy}>← Danh sách slide</button>
            <button type="submit" form="slide-form" className="admin-btn-primary" disabled={busy || dangTai > 0}>{busy ? "Đang lưu…" : dangTai > 0 ? "Đang tải ảnh…" : "Lưu slide"}</button>
          </div>
        )}
      />

      <form id="slide-form" onSubmit={submit} noValidate>
        {loiChung && <div className="admin-error-banner" role="alert">{loiChung}</div>}
        {xd.hop}
        {daXoa && <p><Link to="/admin-v2/slide-banner" className="admin-btn-ghost" style={{ display: "inline-block", textDecoration: "none" }}>← Về danh sách slide</Link></p>}

        <div className="cms-card">
        <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        <div className={loi.anhUrl ? "admin-field has-error" : undefined}>
          <OUpload
            id="sl-anh" nhan="Ảnh nền" chu="Chưa chọn ảnh — bấm để chọn" icon="🖼️" batBuoc
            urls={f.anhUrl ? [f.anhUrl] : []}
            onDoi={(u) => set("anhUrl", u[0] ?? "")}
            onDangTai={(d) => setDangTai((n) => n + d)}
            onChonFile={(ten) => setF((x) => (x.tenAnh.trim() ? x : { ...x, tenAnh: ten }))}
            gopY="Khuyến nghị 1920 × 720 px · Hỗ trợ JPG, PNG hoặc WEBP · Dung lượng khuyến nghị dưới 5 MB"
            choDan
          />
          {loi.anhUrl && <span className="err-msg" role="alert">{loi.anhUrl}</span>}
        </div>

        <Field label="Tên ảnh *" htmlFor="sl-tenanh" error={loi.tenAnh} hint="Tên gọi file ảnh để quản lý trong danh sách — khách không nhìn thấy">
          <input id="sl-tenanh" value={f.tenAnh} maxLength={200} placeholder="VD: nhat-ban-mua-hoa-anh-dao.jpg" onChange={(e) => set("tenAnh", e.target.value)} />
        </Field>
        <Field label="Tiêu đề *" htmlFor="sl-ten" error={loi.ten} hint="Dòng chữ lớn khách thấy trên banner">
          <input id="sl-ten" value={f.ten} maxLength={200} placeholder="Nhập tiêu đề chính hiển thị trên banner" onChange={(e) => set("ten", e.target.value)} />
        </Field>
        <Field label="Mô tả" htmlFor="sl-mota" error={loi.moTa}>
          <textarea id="sl-mota" rows={2} value={f.moTa} maxLength={500} placeholder="Nhập nội dung mô tả ngắn" onChange={(e) => set("moTa", e.target.value)} />
        </Field>
        <Field label="Nhãn lịch khởi hành (hiện trên banner)" htmlFor="sl-lich" error={loi.lichKhoiHanh}>
          <input id="sl-lich" value={f.lichKhoiHanh} maxLength={200} placeholder="VD: Khởi hành hàng tuần" onChange={(e) => set("lichKhoiHanh", e.target.value)} />
        </Field>

        <div className="cms-pair">
          <Field label="Giá người lớn (hiện trên banner)" htmlFor="sl-nl" error={loi.giaCapDoi} hint="VNĐ, chỉ nhập số (VD 18990000) — để trống thì banner không hiện giá">
            <input id="sl-nl" inputMode="numeric" value={f.giaCapDoi} placeholder="VD: 18990000" onChange={(e) => set("giaCapDoi", e.target.value)} />
          </Field>
          <Field label="Giá trẻ em (hiện trên banner)" htmlFor="sl-te" error={loi.giaTreEm} hint="VNĐ — để trống thì banner không hiện giá trẻ em">
            <input id="sl-te" inputMode="numeric" value={f.giaTreEm} placeholder="VD: 15990000" onChange={(e) => set("giaTreEm", e.target.value)} />
          </Field>
          <Field label="Giá trẻ ≤ 2 tuổi (hiện trên banner nếu nhập)" htmlFor="sl-eb" error={loi.giaTreDuoi2} hint="VNĐ — gõ 0 nếu miễn phí, banner sẽ ghi “Miễn phí”">
            <input id="sl-eb" inputMode="numeric" value={f.giaTreDuoi2} placeholder="Không bắt buộc" onChange={(e) => set("giaTreDuoi2", e.target.value)} />
          </Field>
          <Field label="Giá cá nhân (lưu trữ, không hiện trên banner)" htmlFor="sl-cn" error={loi.giaCaNhan} hint="VNĐ — chỉ để tham khảo nội bộ (giá khi khách đi một mình)">
            <input id="sl-cn" inputMode="numeric" value={f.giaCaNhan} placeholder="Không bắt buộc" onChange={(e) => set("giaCaNhan", e.target.value)} />
          </Field>
        </div>

        <Field label="Ghi chú" htmlFor="sl-ghichu" error={loi.ghiChu} hint="Không bắt buộc — chỉ quản trị viên thấy, không hiện trên banner">
          <textarea id="sl-ghichu" rows={2} value={f.ghiChu} maxLength={500} placeholder="Ghi chú nội bộ cho quản trị viên" onChange={(e) => set("ghiChu", e.target.value)} />
        </Field>
        <Field label="Trạng thái" htmlFor="sl-tt" error={loi.trangThai}>
          <select id="sl-tt" value={f.trangThai} onChange={(e) => set("trangThai", e.target.value as SlideForm["trangThai"])}>
            <option value="hoat_dong">Đang hoạt động</option>
            <option value="an">Ngừng hoạt động</option>
          </select>
        </Field>

        </fieldset>
        </div>
      </form>
      {hop}
    </>
  );
}
