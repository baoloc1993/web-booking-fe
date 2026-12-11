import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  bangGiaApi, dichVuApi, loaiXeApi,
  type BangGia, type DichVu, type LoaiXe, type MuaApDung, type TrangThaiChung,
} from "../../services/adminV2Api";
import { CongTac, Field, Modal, ModalActions, NgayInput, useGhi, useBanMoi, useXungDot, useChanRoi } from "./cmsUi";
import { soGia } from "./DiemForm";
import { MSG_NGAY_SAI, ngayIsoHopLe } from "./cmsLogic";
import { MUA } from "./giaUi";

const chuoi = (n: number | null | undefined) => (n == null ? "" : String(n));

// Form thêm/sửa Bảng giá (S16/S17, vòng 15, AC-61) — dùng chung cho danh sách và màn chi tiết.
export default function BangGiaForm(props: { sua: BangGia | null; onClose: () => void; onSaved: (b: BangGia) => void }) {
  const { ban, lan, taiBanMoi } = useBanMoi(props.sua, bangGiaApi.get);
  return <BangGiaFormInner key={lan} {...props} sua={ban} onTaiBanMoi={taiBanMoi} />;
}

function BangGiaFormInner({ sua, onClose, onSaved, onTaiBanMoi }: { sua: BangGia | null; onClose: () => void; onSaved: (b: BangGia) => void; onTaiBanMoi: () => Promise<string | null> }) {
  const ghi = useGhi();
  const guiRef = useRef(false); // khoá ĐỒNG BỘ — bấm dồn không lọt
  const [dirty, setDirty] = useState(false);
  const { roi: huy, hop } = useChanRoi({ dirty, dangGuiRef: guiRef, onBo: onClose });
  const xd = useXungDot(onTaiBanMoi);

  const [dsDv, setDsDv] = useState<DichVu[] | null>(null);
  const [dsLx, setDsLx] = useState<LoaiXe[] | null>(null);
  const [loiTai, setLoiTai] = useState(false);
  const [nChang, setNChang] = useState(0); // số chặng đang dùng — khoá đổi dịch vụ/loại xe (AC-63b)

  const [ten, setTen] = useState(sua?.ten ?? "");
  const [dichVuId, setDichVuId] = useState(sua?.dichVuId ?? "");
  const [loaiXeId, setLoaiXeId] = useState(sua?.loaiXeId ?? "");
  const [giaNl, setGiaNl] = useState(chuoi(sua?.giaNl));
  const [giaTe, setGiaTe] = useState(chuoi(sua?.giaTe));
  const [giaEb, setGiaEb] = useState(chuoi(sua?.giaEb));
  const [mua, setMua] = useState<MuaApDung>(sua?.muaApDung ?? "ca_nam");
  const [tuNgay, setTuNgay] = useState(sua?.tuNgay ?? "");
  const [denNgay, setDenNgay] = useState(sua?.denNgay ?? "");
  const [trangThai, setTrangThai] = useState<TrangThaiChung>(sua?.trangThai ?? "hoat_dong");
  const [ghiChuBo, setGhiChuBo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [loiChung, setLoiChung] = useState<string | null>(null);

  useEffect(() => {
    let h = false;
    Promise.all([dichVuApi.list(), loaiXeApi.list()]).then(
      ([d, l]) => { if (!h) { setDsDv(d); setDsLx(l); } },
      () => { if (!h) setLoiTai(true); },
    );
    if (sua) bangGiaApi.get(sua.id).then((b) => { if (!h) setNChang(b.changDung.length); }, () => {});
    return () => { h = true; };
  }, [sua]);

  const dvChon = (dsDv ?? []).filter((d) => d.trangThai === "hoat_dong" || d.id === sua?.dichVuId);
  const lxChon = (dsLx ?? []).filter((l) => l.dichVuId === dichVuId && (l.trangThai === "hoat_dong" || l.id === sua?.loaiXeId));
  const khoa = nChang > 0;

  function doiDichVu(id: string) {
    setDichVuId(id);
    const conKhop = (dsLx ?? []).some((l) => l.id === loaiXeId && l.dichVuId === id);
    if (loaiXeId && !conKhop) {
      setLoaiXeId("");
      setGhiChuBo("Đã bỏ chọn loại xe vì không thuộc dịch vụ này");
    } else setGhiChuBo(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (guiRef.current || busy) return;
    setLoiChung(null); // banner lỗi lần gửi trước không được sống sót sang lần validate mới
    const l: Record<string, string> = {};
    if (!ten.trim()) l.ten = "Tên bảng giá là bắt buộc";
    if (!dichVuId) l.dichVuId = "Chọn dịch vụ";
    if (!loaiXeId) l.loaiXeId = "Chọn loại xe";
    const nl = soGia(giaNl), te = soGia(giaTe), eb = soGia(giaEb);
    if (nl == null || Number.isNaN(nl) || nl < 1) l.giaNl = "Giá người lớn chỉ nhập chữ số, từ 1 trở lên — vd 4.800.000 (không dùng chữ 'triệu')";
    if (te == null || Number.isNaN(te)) l.giaTe = "Giá trẻ em chỉ nhập chữ số, không âm — vd 3.600.000";
    if (eb == null || Number.isNaN(eb)) l.giaEb = "Giá em bé chỉ nhập chữ số, không âm — miễn phí thì nhập 0";
    if (!tuNgay) l.tuNgay = "Chọn ngày bắt đầu";
    else if (!ngayIsoHopLe(tuNgay)) l.tuNgay = MSG_NGAY_SAI;
    if (!denNgay) l.denNgay = "Chọn ngày kết thúc";
    else if (!ngayIsoHopLe(denNgay)) l.denNgay = MSG_NGAY_SAI;
    else if (tuNgay && ngayIsoHopLe(tuNgay) && denNgay < tuNgay) l.denNgay = "Đến ngày phải sau hoặc bằng Từ ngày";
    if (Object.keys(l).length) { setLoi(l); return; }

    xd.xoa();
    guiRef.current = true;
    setBusy(true);
    setLoi({});
    setLoiChung(null);
    const req = { ten, dichVuId, loaiXeId, giaNl: nl!, giaTe: te!, giaEb: eb!, muaApDung: mua, tuNgay, denNgay, trangThai };
    const r = await ghi(() => (sua ? bangGiaApi.update(sua.id, req, sua.version) : bangGiaApi.create(req)));
    guiRef.current = false;
    setBusy(false);
    if (r.ok) return onSaved(r.value);
    if (xd.xuLy(r.error)) return;
    if (r.error.field) setLoi({ [r.error.field]: r.error.message }); else setLoiChung(r.error.message);
  }

  return (
    <>
    <Modal title={sua ? "Sửa Bảng giá" : "Thêm Bảng giá"} onClose={huy} busy={busy}>
      <form onSubmit={submit} onChange={() => { setDirty(true); setLoi({}); }} noValidate>
        {loiChung && <div className="admin-error-banner" role="alert">{loiChung}</div>}
        {xd.hop}
        {loiTai && <div className="admin-error-banner" role="alert">Không tải được danh sách dịch vụ/loại xe, vui lòng đóng và thử lại</div>}
        <div className="cms-form-grid">
        <Field label="Tên bảng giá" htmlFor="bg-ten" error={loi.ten} batBuoc rong>
          <input id="bg-ten" value={ten} onChange={(e) => setTen(e.target.value)} maxLength={200} />
        </Field>
          <Field label="Loại dịch vụ" htmlFor="bg-dv" error={loi.dichVuId} batBuoc hint={khoa ? `Đang có ${nChang} chặng dùng bảng giá này — gỡ chặng trước khi đổi dịch vụ` : undefined}>
            <select id="bg-dv" value={dichVuId} onChange={(e) => doiDichVu(e.target.value)} disabled={!dsDv || khoa}>
              <option value="">{dsDv ? "Chọn dịch vụ…" : "Đang tải…"}</option>
              {dvChon.map((d) => <option key={d.id} value={d.id}>{d.ten}{d.trangThai === "ngung" ? " (đã ngừng)" : ""}</option>)}
            </select>
          </Field>
          <Field label="Loại xe" htmlFor="bg-lx" error={loi.loaiXeId} batBuoc hint={ghiChuBo ?? (dichVuId ? undefined : "Chọn dịch vụ trước")}>
            <select id="bg-lx" value={loaiXeId} onChange={(e) => setLoaiXeId(e.target.value)} disabled={!dsLx || !dichVuId || khoa}>
              <option value="">Chọn loại xe…</option>
              {lxChon.map((l) => <option key={l.id} value={l.id}>{l.ten} ({l.soCho} chỗ){l.trangThai === "ngung" ? " (đã ngừng)" : ""}</option>)}
            </select>
            {dsLx && dichVuId && lxChon.length === 0 && (
              <span className="cms-hint">Dịch vụ này chưa có loại xe — tạo ở <Link to="/admin-v2/loai-xe" className="cms-linkish">Loại xe</Link> trước.</span>
            )}
          </Field>
          <Field label="Giá Người lớn (NL)" htmlFor="bg-nl" error={loi.giaNl} hint="Chỉ chữ số, vd 4.800.000" batBuoc>
            <input id="bg-nl" inputMode="numeric" value={giaNl} onChange={(e) => setGiaNl(e.target.value)} />
          </Field>
          <Field label="Giá Trẻ em (TE)" htmlFor="bg-te" error={loi.giaTe} hint="Chỉ chữ số, vd 3.600.000" batBuoc>
            <input id="bg-te" inputMode="numeric" value={giaTe} onChange={(e) => setGiaTe(e.target.value)} />
          </Field>
          <Field label="Giá Em bé (EB)" htmlFor="bg-eb" error={loi.giaEb} hint="Miễn phí thì nhập 0" batBuoc>
            <input id="bg-eb" inputMode="numeric" value={giaEb} onChange={(e) => setGiaEb(e.target.value)} />
          </Field>
        <Field label="Mùa áp dụng" htmlFor="bg-mua" error={loi.muaApDung} rong>
          <select id="bg-mua" value={mua} onChange={(e) => setMua(e.target.value as MuaApDung)}>
            {MUA.map((m) => <option key={m.value} value={m.value}>{m.nhan}</option>)}
          </select>
        </Field>
          <Field label="Từ ngày" htmlFor="bg-tu" error={loi.tuNgay} batBuoc>
            <NgayInput id="bg-tu" value={tuNgay} onChange={setTuNgay} />
          </Field>
          <Field label="Đến ngày" htmlFor="bg-den" error={loi.denNgay} batBuoc>
            <NgayInput id="bg-den" value={denNgay} onChange={setDenNgay} />
          </Field>
        <div className="cms-span2">
          <CongTac id="bg-tt" checked={trangThai === "hoat_dong"} onChange={(b) => { setTrangThai(b ? "hoat_dong" : "ngung"); setDirty(true); }} />
        </div>
        </div>
        <ModalActions onCancel={huy} busy={busy} />
      </form>
    </Modal>
    {hop}
    </>
  );
}
