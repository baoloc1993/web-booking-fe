import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  bangGiaApi, changApi, dichVuApi, diemApi, loaiXeApi,
  type BangGia, type Chang, type DichVu, type Diem, type LoaiXe, type TrangThaiChung,
} from "../../services/adminV2Api";
import { CongTac, Field, Modal, ModalActions, useGhi, useBanMoi, useXungDot, useChanRoi } from "./cmsUi";
import { hetHan, muaNhan, ngayVN, vnd } from "./giaUi";
import "./cms22-tuyen-tour.css";

// Form thêm/sửa Chặng (S18/S19, vòng 15, AC-62) — dùng chung cho danh sách và màn chi tiết.
export default function ChangForm(props: { sua: Chang | null; onClose: () => void; onSaved: (c: Chang) => void }) {
  const { ban, lan, taiBanMoi } = useBanMoi(props.sua, changApi.get);
  return <ChangFormInner key={lan} {...props} sua={ban} onTaiBanMoi={taiBanMoi} />;
}

function ChangFormInner({ sua, onClose, onSaved, onTaiBanMoi }: { sua: Chang | null; onClose: () => void; onSaved: (c: Chang) => void; onTaiBanMoi: () => Promise<string | null> }) {
  const ghi = useGhi();
  const guiRef = useRef(false); // khoá ĐỒNG BỘ — bấm dồn không lọt
  const [dirty, setDirty] = useState(false);
  const { roi: huy, hop } = useChanRoi({ dirty, dangGuiRef: guiRef, onBo: onClose });
  const xd = useXungDot(onTaiBanMoi);

  const [dsDiem, setDsDiem] = useState<Diem[] | null>(null);
  const [dsDv, setDsDv] = useState<DichVu[] | null>(null);
  const [dsLx, setDsLx] = useState<LoaiXe[] | null>(null);
  const [dsBg, setDsBg] = useState<BangGia[] | null>(null);
  const [loiTai, setLoiTai] = useState(false);

  const [diemDiId, setDiemDiId] = useState(sua?.diemDiId ?? "");
  const [diemDenId, setDiemDenId] = useState(sua?.diemDenId ?? "");
  const [dichVuId, setDichVuId] = useState(sua?.dichVuId ?? "");
  const [loaiXeId, setLoaiXeId] = useState(sua?.loaiXeId ?? "");
  const [bangGiaId, setBangGiaId] = useState(sua?.bangGiaId ?? "");
  const [soGhe, setSoGhe] = useState(sua ? String(sua.soGhe) : "");
  const [soGheTay, setSoGheTay] = useState(false); // đã sửa tay trong lần mở form này → đổi loại xe không ghi đè
  const [ten, setTen] = useState(sua?.tenSuaTay ? sua.ten : "");
  const [tenTay, setTenTay] = useState(sua?.tenSuaTay ?? false);
  const [trangThai, setTrangThai] = useState<TrangThaiChung>(sua?.trangThai ?? "hoat_dong");
  const [ghiChuBo, setGhiChuBo] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [loiChung, setLoiChung] = useState<string | null>(null);

  useEffect(() => {
    let h = false;
    Promise.all([diemApi.list(), dichVuApi.list(), loaiXeApi.list(), bangGiaApi.list()]).then(
      ([a, b, c, d]) => { if (!h) { setDsDiem(a); setDsDv(b); setDsLx(c); setDsBg(d); } },
      () => { if (!h) setLoiTai(true); },
    );
    return () => { h = true; };
  }, []);

  const diemChon = (cur?: string) => (dsDiem ?? []).filter((d) => d.trangThai === "hoat_dong" || d.id === cur);
  const dvChon = (dsDv ?? []).filter((d) => d.trangThai === "hoat_dong" || d.id === sua?.dichVuId);
  const lxChon = (dsLx ?? []).filter((l) => l.dichVuId === dichVuId && (l.trangThai === "hoat_dong" || l.id === sua?.loaiXeId));
  const bgChon = (dsBg ?? []).filter((b) => b.dichVuId === dichVuId && b.loaiXeId === loaiXeId && (b.trangThai === "hoat_dong" || b.id === sua?.bangGiaId));

  const di = (dsDiem ?? []).find((d) => d.id === diemDiId);
  const den = (dsDiem ?? []).find((d) => d.id === diemDenId);
  const tenTuSinh = di && den ? `${di.ten} → ${den.ten}` : "";
  const tenHienThi = tenTay ? ten : tenTuSinh;

  function doiDichVu(id: string) {
    setDichVuId(id);
    const ghi2: Record<string, string> = {};
    const lxOk = (dsLx ?? []).some((l) => l.id === loaiXeId && l.dichVuId === id);
    if (loaiXeId && !lxOk) { setLoaiXeId(""); setBangGiaId(""); if (!soGheTay) setSoGhe(""); ghi2.loaiXeId = "Đã bỏ chọn loại xe vì không thuộc dịch vụ này"; }
    else if (bangGiaId) {
      const bgOk = (dsBg ?? []).some((b) => b.id === bangGiaId && b.dichVuId === id && b.loaiXeId === loaiXeId);
      if (!bgOk) { setBangGiaId(""); ghi2.bangGiaId = "Đã bỏ chọn bảng giá vì không khớp dịch vụ này"; }
    }
    setGhiChuBo(ghi2);
  }

  function doiLoaiXe(id: string) {
    setLoaiXeId(id);
    const lx = (dsLx ?? []).find((l) => l.id === id);
    if (lx && !soGheTay) setSoGhe(String(lx.soCho));
    const ghi2: Record<string, string> = {};
    if (bangGiaId) {
      const bgOk = (dsBg ?? []).some((b) => b.id === bangGiaId && b.dichVuId === dichVuId && b.loaiXeId === id);
      if (!bgOk) { setBangGiaId(""); ghi2.bangGiaId = "Đã bỏ chọn bảng giá vì không khớp loại xe này"; }
    }
    setGhiChuBo(ghi2);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (guiRef.current || busy) return;
    setLoiChung(null); // banner lỗi lần gửi trước không được sống sót sang lần validate mới
    const l: Record<string, string> = {};
    if (!diemDiId) l.diemDiId = "Chọn điểm đi";
    if (!diemDenId) l.diemDenId = "Chọn điểm đến";
    else if (diemDiId && diemDiId === diemDenId) l.diemDenId = "Điểm đến phải khác điểm đi";
    if (!dichVuId) l.dichVuId = "Chọn dịch vụ";
    if (!loaiXeId) l.loaiXeId = "Chọn loại xe";
    if (!bangGiaId) l.bangGiaId = "Chọn bảng giá";
    const so = Number(soGhe);
    if (soGhe.trim() === "") l.soGhe = "Số ghế là bắt buộc";
    else if (!Number.isInteger(so) || so < 1) l.soGhe = "Số ghế phải là số nguyên từ 1 trở lên";
    if (Object.keys(l).length) { setLoi(l); return; }

    xd.xoa();
    guiRef.current = true;
    setBusy(true);
    setLoi({});
    setLoiChung(null);
    // ten rỗng = để backend tự sinh; gõ tay thì gửi đúng chuỗi đã gõ
    const req = { ten: tenTay ? ten : "", diemDiId, diemDenId, dichVuId, loaiXeId, soGhe: so, bangGiaId, trangThai };
    const r = await ghi(() => (sua ? changApi.update(sua.id, req, sua.version) : changApi.create(req)));
    guiRef.current = false;
    setBusy(false);
    if (r.ok) return onSaved(r.value);
    if (xd.xuLy(r.error)) return;
    if (r.error.field) setLoi({ [r.error.field]: r.error.message }); else setLoiChung(r.error.message);
  }

  const dangTai = !dsDiem;
  return (
    <>
    <Modal title={sua ? "Sửa Chặng" : "Thêm mới Chặng"} onClose={huy} busy={busy}>
      <form onSubmit={submit} onChange={() => { setDirty(true); setLoi({}); }} noValidate>
        {loiChung && <div className="admin-error-banner" role="alert">{loiChung}</div>}
        {xd.hop}
        {loiTai && <div className="admin-error-banner" role="alert">Không tải được danh mục, vui lòng đóng và thử lại</div>}
        <div className="cms-form-grid">
          <Field label="Điểm đi (A)" htmlFor="ch-di" error={loi.diemDiId} batBuoc>
            <select id="ch-di" value={diemDiId} onChange={(e) => setDiemDiId(e.target.value)} disabled={dangTai}>
              <option value="">{dangTai ? "Đang tải…" : "Chọn điểm đi…"}</option>
              {diemChon(sua?.diemDiId).map((d) => <option key={d.id} value={d.id}>{d.ma} — {d.ten}{d.trangThai === "ngung" ? " (đã ngừng)" : ""}</option>)}
            </select>
          </Field>
          <Field label="Điểm đến (B)" htmlFor="ch-den" error={loi.diemDenId} batBuoc>
            <select id="ch-den" value={diemDenId} onChange={(e) => setDiemDenId(e.target.value)} disabled={dangTai}>
              <option value="">{dangTai ? "Đang tải…" : "Chọn điểm đến…"}</option>
              {diemChon(sua?.diemDenId).map((d) => <option key={d.id} value={d.id}>{d.ma} — {d.ten}{d.trangThai === "ngung" ? " (đã ngừng)" : ""}</option>)}
            </select>
          </Field>
          <Field
            label="Tên chặng"
            htmlFor="ch-ten"
            error={loi.ten}
            batBuoc
            rong
            hint={tenTay ? "Đã sửa tay — không tự cập nhật nữa. Xoá trắng ô này để tự sinh lại." : "Tự sinh từ A → B; sửa tay sẽ ngừng tự cập nhật"}
          >
            <input
              id="ch-ten"
              value={tenHienThi}
              maxLength={300}
              placeholder="Tự sinh từ 2 điểm"
              onChange={(e) => {
                const v = e.target.value;
                if (v === "") { setTenTay(false); setTen(""); } else { setTenTay(true); setTen(v); }
              }}
            />
          </Field>
          <Field label="Dịch vụ" htmlFor="ch-dv" error={loi.dichVuId} batBuoc>
            <select id="ch-dv" value={dichVuId} onChange={(e) => doiDichVu(e.target.value)} disabled={!dsDv}>
              <option value="">{dsDv ? "Chọn dịch vụ…" : "Đang tải…"}</option>
              {dvChon.map((d) => <option key={d.id} value={d.id}>{d.ten}{d.trangThai === "ngung" ? " (đã ngừng)" : ""}</option>)}
            </select>
          </Field>
          <Field label="Loại xe" htmlFor="ch-lx" error={loi.loaiXeId} batBuoc hint={ghiChuBo.loaiXeId ?? (dichVuId ? undefined : "Chọn dịch vụ trước")}>
            <select id="ch-lx" value={loaiXeId} onChange={(e) => doiLoaiXe(e.target.value)} disabled={!dsLx || !dichVuId}>
              <option value="">Chọn loại xe…</option>
              {lxChon.map((l) => <option key={l.id} value={l.id}>{l.ten} ({l.soCho} chỗ){l.trangThai === "ngung" ? " (đã ngừng)" : ""}</option>)}
            </select>
          </Field>
          <Field label="Số ghế" htmlFor="ch-ghe" error={loi.soGhe} hint="Tự động theo loại xe" rong>
            <input id="ch-ghe" inputMode="numeric" value={soGhe} onChange={(e) => { setSoGhe(e.target.value); setSoGheTay(true); }} />
          </Field>
          <Field label="Bảng giá" htmlFor="ch-bg" error={loi.bangGiaId} batBuoc rong hint={ghiChuBo.bangGiaId ?? (loaiXeId ? undefined : "Chọn dịch vụ và loại xe trước")}>
            <select id="ch-bg" value={bangGiaId} onChange={(e) => setBangGiaId(e.target.value)} disabled={!dsBg || !loaiXeId}>
              <option value="">Chọn bảng giá…</option>
              {bgChon.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.ten} — {vnd(b.giaNl)} · {muaNhan(b.muaApDung)} {ngayVN(b.tuNgay)}–{ngayVN(b.denNgay)}{hetHan(b.denNgay) ? ` (hết hạn ${ngayVN(b.denNgay)})` : ""}{b.trangThai === "ngung" ? " (đã ngừng)" : ""}
                </option>
              ))}
            </select>
            {dsBg && loaiXeId && bgChon.length === 0 && (
              <span className="cms-hint">Chưa có bảng giá cho dịch vụ + loại xe này — tạo ở <Link to="/admin-v2/bang-gia" className="cms-linkish">Bảng giá</Link> trước.</span>
            )}
          </Field>
          <div className="cms-span2">
            <CongTac id="ch-tt" checked={trangThai === "hoat_dong"} onChange={(b) => { setTrangThai(b ? "hoat_dong" : "ngung"); setDirty(true); }} />
          </div>
        </div>
        <ModalActions onCancel={huy} busy={busy} />
      </form>
    </Modal>
    {hop}
    </>
  );
}
