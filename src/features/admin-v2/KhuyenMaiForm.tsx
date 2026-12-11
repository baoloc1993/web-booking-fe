import { useEffect, useRef, useState } from "react";
import {
  dichVuApi, khuyenMaiApi, tourApi, tuyenApi, V2AuthError, V2Error,
  type DichVu, type DoiTuongKm, type KhuyenMai, type LoaiKm, type TourDong, type Tuyen,
} from "../../services/adminV2Api";
import { cuonToiLoi, CongTac, EmptyBox, Field, NgayInput, Modal, ModalActions, Skeleton, useDangNhapLai, useGhi, useBanMoi, useXungDot, useChanRoi } from "./cmsUi";
import { khuyenMaiRong, khuyenMaiTu, kiemKhuyenMai, KM_DOI_TUONG, KM_LOAI, type KhuyenMaiForm } from "./khoLogic";

// Form thêm/sửa Khuyến mại (S30, vòng 18, AC-77). Ô giá trị đổi theo Loại; ô chọn Tour/Tuyến hiện theo Đối tượng.
// Đổi Loại/Đối tượng chỉ đổi ô hiện ra — dữ liệu của nhánh kia vẫn nằm trong bộ nhớ tới khi bấm Lưu (backend mới xoá nhánh cũ).
type Nen = { tours: TourDong[]; tuyens: Tuyen[]; dichVus: DichVu[] };
type Tai = { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; nen: Nen };

export default function KhuyenMaiFormModal(props: { sua: KhuyenMai | null; onXoa?: (k: KhuyenMai) => void; onClose: () => void; onSaved: (k: KhuyenMai) => void }) {
  const { ban, lan, taiBanMoi } = useBanMoi(props.sua, khuyenMaiApi.get);
  return <KhuyenMaiFormModalInner key={lan} {...props} sua={ban} onTaiBanMoi={taiBanMoi} />;
}

function KhuyenMaiFormModalInner({ sua, onXoa, onClose, onSaved, onTaiBanMoi }: { sua: KhuyenMai | null; onXoa?: (k: KhuyenMai) => void; onClose: () => void; onSaved: (k: KhuyenMai) => void; onTaiBanMoi: () => Promise<string | null> }) {
  const ghi = useGhi();
  const dangNhapLai = useDangNhapLai();
  const guiRef = useRef(false);
  const [tai, setTai] = useState<Tai>({ kind: "loading" });
  const [lan, setLan] = useState(0);
  const [f, setF] = useState<KhuyenMaiForm>(() => (sua ? khuyenMaiTu(sua) : khuyenMaiRong()));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [loiChung, setLoiChung] = useState<string | null>(null);
  const { roi: huy, hop } = useChanRoi({ dirty, dangGuiRef: guiRef, onBo: onClose });
  const xd = useXungDot(onTaiBanMoi);

  useEffect(() => {
    let boQua = false;
    setTai({ kind: "loading" });
    Promise.all([tourApi.list(), tuyenApi.list(), dichVuApi.list()]).then(
      ([tours, tuyens, dichVus]) => { if (!boQua) setTai({ kind: "ready", nen: { tours, tuyens, dichVus } }); },
      (e) => {
        if (boQua) return;
        if (e instanceof V2AuthError) return dangNhapLai();
        setTai({ kind: "error", message: e instanceof V2Error ? e.message : "Không tải được dữ liệu, vui lòng thử lại" });
      },
    );
    return () => { boQua = true; };
  }, [lan, dangNhapLai]);

  const doi = (fn: (x: KhuyenMaiForm) => KhuyenMaiForm) => { setF(fn); setDirty(true); };
  const set = <K extends keyof KhuyenMaiForm>(k: K, v: KhuyenMaiForm[K]) => doi((x) => ({ ...x, [k]: v }));
  const sachLoi = (...khoa: string[]) => setLoi((l) => { const n = { ...l }; khoa.forEach((k) => delete n[k]); return n; });
  const bat = (ds: string[], id: string) => (ds.includes(id) ? ds.filter((x) => x !== id) : [...ds, id]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (guiRef.current || busy || tai.kind !== "ready") return;
    setLoiChung(null);
    const kt = kiemKhuyenMai(f);
    if (kt.loi) { setLoi(kt.loi); cuonToiLoi(); return; }
    xd.xoa();
    guiRef.current = true;
    setBusy(true);
    setLoi({});
    const r = await ghi(() => (sua ? khuyenMaiApi.update(sua.id, kt.req, sua.version) : khuyenMaiApi.create(kt.req)));
    guiRef.current = false;
    setBusy(false);
    if (r.ok) return onSaved(r.value);
    if (xd.xuLy(r.error)) return;
    if (r.error.field) setLoi({ [r.error.field]: r.error.message }); else setLoiChung(r.error.message);
    cuonToiLoi();
  }

  // Danh sách chọn: chỉ bản ghi chưa Ngừng (Tour Nháp vẫn được chọn — khuyến mại thường dựng trước khi xuất bản);
  // bản ghi đã chọn từ trước mà nay Ngừng thì vẫn hiện, gắn "(đã ngừng)".
  function danhSachChon(nen: Nen) {
    const daChonTour = new Set(sua?.tours.map((x) => x.id));
    const daChonTuyen = new Set(sua?.tuyens.map((x) => x.id));
    const daChonDv = new Set(sua?.dichVus.map((x) => x.id));
    return {
      tours: nen.tours.filter((t) => t.trangThai !== "ngung_ban" || daChonTour.has(t.id)).map((t) => ({ id: t.id, ten: t.ten, ngung: t.trangThai === "ngung_ban" })),
      tuyens: nen.tuyens.filter((t) => t.trangThai !== "ngung" || daChonTuyen.has(t.id)).map((t) => ({ id: t.id, ten: t.ten, ngung: t.trangThai === "ngung" })),
      dichVus: nen.dichVus.filter((d) => d.trangThai !== "ngung" || daChonDv.has(d.id)).map((d) => ({ id: d.id, ten: d.ten, ngung: d.trangThai === "ngung" })),
    };
  }

  function khoiChon(truong: "tourIds" | "tuyenIds" | "dichVuIds", nhan: string, ds: { id: string; ten: string; ngung: boolean }[], rong: string, hint: string) {
    return (
      <div className={`admin-field cms-span2${loi[truong] ? " has-error" : ""}`}>
        <span className="cms-label" id={`km-${truong}-l`}>{nhan}</span>
        {ds.length === 0 && <span className="cms-muted">{rong}</span>}
        <div role="group" aria-labelledby={`km-${truong}-l`}>
          {ds.map((x) => (
            <label key={x.id} className="cms-check">
              <input type="checkbox" checked={f[truong].includes(x.id)} onChange={() => { doi((y) => ({ ...y, [truong]: bat(y[truong], x.id) })); sachLoi(truong); }} />
              {x.ten}{x.ngung && " (đã ngừng)"}
            </label>
          ))}
        </div>
        {loi[truong] ? <span className="err-msg" role="alert">{loi[truong]}</span> : <span className="cms-hint">{hint}</span>}
      </div>
    );
  }

  const nhan = f.loai === "phan_tram" ? "Phần trăm giảm (%)" : "Số tiền giảm (VNĐ)";

  return (
    <>
    <Modal title={sua ? "Sửa Khuyến mại" : "Thêm Khuyến mại"} onClose={huy} busy={busy}>
      {tai.kind === "loading" && <><p className="cms-hint" role="status">Đang tải danh sách tour, tuyến, dịch vụ…</p><Skeleton /></>}
      {tai.kind === "error" && <EmptyBox text={tai.message} loi actionLabel="Thử lại" onAction={() => setLan((x) => x + 1)} />}
      {tai.kind === "ready" && (() => {
        const ds = danhSachChon(tai.nen);
        return (
          <form onSubmit={submit} noValidate>
            {loiChung && <div className="admin-error-banner" role="alert">{loiChung}</div>}
        {xd.hop}
            <div className="cms-form-grid">
            <Field label="Tên chương trình" htmlFor="km-ten" error={loi.ten} batBuoc rong>
              <input id="km-ten" value={f.ten} maxLength={200} placeholder="VD: Early Bird 20% Thu Đông" onChange={(e) => { set("ten", e.target.value); sachLoi("ten"); }} />
            </Field>
            <Field label="Mã khuyến mãi" htmlFor="km-ma" error={loi.ma} hint="Để trống nếu áp dụng tự động. Có gõ thì tự viết HOA, chỉ chữ A–Z, số, _ và -; trùng mã bị chặn.">
              <input id="km-ma" value={f.ma} maxLength={50} placeholder="VD: EARLYBIRD20" onChange={(e) => { set("ma", e.target.value); sachLoi("ma"); }} />
            </Field>
            <Field label="Loại khuyến mãi" htmlFor="km-loai" error={loi.loai} batBuoc>
              <select id="km-loai" value={f.loai} onChange={(e) => { set("loai", e.target.value as LoaiKm); sachLoi("giaTri", "dichVuIds"); }}>
                {KM_LOAI.map((o) => <option key={o.v} value={o.v}>{o.nhan}</option>)}
              </select>
            </Field>
            {f.loai === "tang_dich_vu"
              ? khoiChon("dichVuIds", "Dịch vụ được tặng", ds.dichVus, "Chưa có dịch vụ nào — tạo ở mục Dịch vụ trước.", "Phải chọn ít nhất một. Chỉ liệt kê dịch vụ đang hoạt động.")
              : (
                <Field label={nhan} htmlFor="km-giatri" error={loi.giaTri} batBuoc>
                  <input id="km-giatri" inputMode="numeric" value={f.giaTri} onChange={(e) => { set("giaTri", e.target.value); sachLoi("giaTri"); }} />
                </Field>
              )}
            <Field label="Đối tượng áp dụng" htmlFor="km-dt" error={loi.doiTuong} batBuoc>
              <select id="km-dt" value={f.doiTuong} onChange={(e) => { set("doiTuong", e.target.value as DoiTuongKm); sachLoi("tourIds", "tuyenIds"); }}>
                {KM_DOI_TUONG.map((o) => <option key={o.v} value={o.v}>{o.nhan}</option>)}
              </select>
            </Field>
            {f.doiTuong === "tour_cu_the" && khoiChon("tourIds", "Tour áp dụng", ds.tours, "Chưa có tour nào.", "Phải chọn ít nhất một. Tour Nháp vẫn chọn được; tour đã Ngừng bán thì không.")}
            {f.doiTuong === "tuyen_cu_the" && khoiChon("tuyenIds", "Tuyến áp dụng", ds.tuyens, "Chưa có tuyến nào.", "Phải chọn ít nhất một. Chỉ liệt kê tuyến đang hoạt động.")}
            <Field label="Giới hạn lượt dùng" htmlFor="km-gh" rong error={loi.gioiHanLuot} hint="Để trống = không giới hạn. Vòng này chỉ lưu, chưa ai trừ lượt.">
              <input id="km-gh" inputMode="numeric" value={f.gioiHanLuot} placeholder="VD: 200" onChange={(e) => { set("gioiHanLuot", e.target.value); sachLoi("gioiHanLuot"); }} />
            </Field>
            <Field label="Điều kiện áp dụng" htmlFor="km-dk" rong error={loi.dieuKien}>
              <textarea id="km-dk" value={f.dieuKien} maxLength={1000} placeholder="VD: Đặt trước 30 ngày, tối thiểu 2 khách…" onChange={(e) => set("dieuKien", e.target.value)} />
            </Field>
              <Field label="Từ ngày" htmlFor="km-tu" error={loi.tuNgay} batBuoc>
                <NgayInput id="km-tu" value={f.tuNgay} onChange={(v) => { set("tuNgay", v); sachLoi("tuNgay", "denNgay"); }} />
              </Field>
              <Field label="Đến ngày" htmlFor="km-den" error={loi.denNgay} hint="Đến ngày phải ≥ Từ ngày." batBuoc>
                <NgayInput id="km-den" value={f.denNgay} onChange={(v) => { set("denNgay", v); sachLoi("denNgay"); }} />
              </Field>
            <div className="cms-span2">
              <CongTac id="km-tt" checked={f.trangThai === "hoat_dong"} onChange={(b) => set("trangThai", b ? "hoat_dong" : "ngung")} />
            </div>
            </div>
            <ModalActions onCancel={huy} busy={busy} onXoa={sua && onXoa ? () => onXoa(sua) : undefined} />
          </form>
        );
      })()}
      {tai.kind !== "ready" && (
        <div className="cms-modal-actions"><button type="button" className="admin-btn-ghost" onClick={huy}>Huỷ</button></div>
      )}
    </Modal>
    {hop}
    </>
  );
}
