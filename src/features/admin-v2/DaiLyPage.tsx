import { useEffect, useRef, useState } from "react";
import { cauHinhApi, daiLyApi, V2AuthError, type CauHinh, type DaiLy, type HangDaiLy, type TrangThaiChung } from "../../services/adminV2Api";
import {
  ConfirmDelete, CongTac, CrumbList, cuonToiLoi, EmptyBox, Field, LoiDong, Modal, ModalActions, PageHead, PhanTrang, Skeleton, StatusChip, TypeChip,
  useBanMoi, useChanRoi, useChipKetQua, useCmsList, useDangNhapLai, useDoiTrangThai, useGhi, useTrang, useXungDot,
} from "./cmsUi";
import type { SacChip } from "./cmsUi";
import { HANG_DAI_LY, daiLyRong, daiLyTu, hangNhan, kiemDaiLy, tyLeTheoHang, type DaiLyForm } from "./bookingLogic";
import { tien } from "./khoLogic";

const SAC_HANG: Record<HangDaiLy, SacChip> = { chien_luoc: "purple", tieu_chuan: "blue", ctv: "teal" };

// S33 — Danh sách Đại lý (vòng 24, AC-109). Công nợ + "N booking quá hạn" do server tính từ booking của đại lý.
export default function DaiLyPage() {
  const { state, reload } = useCmsList(daiLyApi.list);
  const ghi = useGhi();
  const { chip, bao } = useChipKetQua();
  const dt = useDoiTrangThai(reload, bao);
  const [loc, setLoc] = useState<"" | TrangThaiChung>("");
  const [form, setForm] = useState<{ sua: DaiLy | null } | null>(null);
  const [xoa, setXoa] = useState<DaiLy | null>(null);

  const all = state.kind === "ready" ? state.items : [];
  const items = all.filter((d) => !loc || d.trangThai === loc);
  const pg = useTrang(items, loc);
  const themMoi = () => setForm({ sua: null });
  const doiTT = (d: DaiLy) => dt.doi(d.id, () => daiLyApi.setStatus(d.id, d.trangThai === "hoat_dong" ? "ngung" : "hoat_dong", d.version));

  return (
    <>
      <CrumbList muc="Đại lý" />
      <PageHead
        chip={chip}
        title="Danh sách Đại lý"
        sub={state.kind === "ready" ? `${all.filter((d) => d.trangThai === "hoat_dong").length} đại lý đang hoạt động` : "Hồ sơ đại lý"}
        action={<button type="button" className="admin-btn-primary" onClick={themMoi}>+ Thêm đại lý</button>}
      />
      {state.kind === "loading" && <Skeleton />}
      {state.kind === "error" && <EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} />}
      {state.kind === "ready" && all.length === 0 && <EmptyBox text="Chưa có đại lý nào — thêm đại lý để tạo booking theo chính sách B2B." actionLabel="+ Thêm đại lý" onAction={themMoi} />}
      {state.kind === "ready" && all.length > 0 && (
        <>
          <div className="cms-filters">
            <select aria-label="Lọc trạng thái" value={loc} onChange={(e) => setLoc(e.target.value as "" | TrangThaiChung)}>
              <option value="">Tất cả trạng thái</option>
              <option value="hoat_dong">Đang hoạt động</option>
              <option value="ngung">Ngừng hoạt động</option>
            </select>
          </div>
          {items.length === 0 ? <EmptyBox text="Không có đại lý nào khớp bộ lọc." actionLabel="Bỏ lọc" onAction={() => setLoc("")} /> : (
            <>
              <div className="cms-table-wrap">
                <table className="admin-table">
                  <thead><tr><th className="cms-col-ten">Đại lý</th><th>Phân hạng</th><th>Liên hệ</th><th className="cms-num">Chiết khấu</th><th className="cms-num">Công nợ</th><th>Trạng thái</th><th className="cms-col-tt"><span className="cms-sr">Thao tác</span></th></tr></thead>
                  <tbody>
                    {pg.items.map((d) => (
                      <tr key={d.id}>
                        <td className="cms-col-ten">{d.ten}<br /><span className="cms-ma">{d.ma}</span></td>
                        <td><TypeChip sac={SAC_HANG[d.hang]}>{hangNhan(d.hang)}</TypeChip></td>
                        <td>{d.nguoiDaiDien}<br /><span className="cms-hint">{d.soDienThoai}</span></td>
                        <td className="cms-num">{d.tyLeChietKhau}%</td>
                        <td className="cms-num">{tien(d.congNo)}{d.soBookingQuaHan > 0 && <><br /><span className="cms-badge exp">{d.soBookingQuaHan} booking quá hạn</span></>}</td>
                        <td><StatusChip value={d.trangThai} /></td>
                        <td className="cms-col-tt">
                          <div className="cms-row-actions">
                            <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => setForm({ sua: d })}>Sửa</button>
                            <button type="button" className="admin-btn-ghost" onClick={() => void doiTT(d)}>Đổi TT</button>
                            <LoiDong loi={dt.loi} id={d.id} />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PhanTrang pg={pg} />
            </>
          )}
        </>
      )}
      {form && <DaiLyFormModal sua={form.sua} onXoa={(d) => setXoa(d)} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); bao("luu"); }} />}
      {xoa && (
        <ConfirmDelete
          ten={xoa.ten}
          onCancel={() => setXoa(null)}
          onConfirm={async () => {
            const r = await ghi(() => daiLyApi.remove(xoa.id));
            if (!r.ok) return r.error.message;
            setXoa(null); setForm(null); reload(); bao("xoa");
            return null;
          }}
        />
      )}
    </>
  );
}

// S34 — Form Thêm / Sửa đại lý. Ô tỷ lệ bị khoá khi Cấu hình tắt "tỷ lệ riêng" (server luôn lấy mức theo hạng).
function DaiLyFormModal(props: { sua: DaiLy | null; onXoa?: (d: DaiLy) => void; onClose: () => void; onSaved: () => void }) {
  const { ban, lan, taiBanMoi } = useBanMoi(props.sua, daiLyApi.get);
  return <DaiLyFormInner key={lan} {...props} sua={ban} onTaiBanMoi={taiBanMoi} />;
}

function DaiLyFormInner({ sua, onXoa, onClose, onSaved, onTaiBanMoi }: { sua: DaiLy | null; onXoa?: (d: DaiLy) => void; onClose: () => void; onSaved: () => void; onTaiBanMoi: () => Promise<string | null> }) {
  const ghi = useGhi();
  const dangNhapLai = useDangNhapLai();
  const guiRef = useRef(false);
  const [f, setF] = useState<DaiLyForm>(() => (sua ? daiLyTu(sua) : daiLyRong()));
  const [ch, setCh] = useState<CauHinh | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [loiChung, setLoiChung] = useState<string | null>(null);
  const { roi: huy, hop } = useChanRoi({ dirty, dangGuiRef: guiRef, onBo: onClose });
  const xd = useXungDot(onTaiBanMoi);

  useEffect(() => {
    cauHinhApi.get().then((r) => setCh(r.cauHinh), (e) => { if (e instanceof V2AuthError) dangNhapLai(); });
  }, [dangNhapLai]);

  const tyLeTay = useRef(!!sua);   // mở Sửa: giữ số đã lưu; thêm mới: điền sẵn theo hạng cho tới khi gõ tay
  const khoa = ch ? !ch.chietKhau.choPhepRieng : false;
  useEffect(() => {
    if (ch && !tyLeTay.current) setF((x) => ({ ...x, tyLe: String(tyLeTheoHang(ch, x.hang)) }));
  }, [ch, f.hang]);
  const set = <K extends keyof DaiLyForm>(k: K, v: DaiLyForm[K]) => { setF((x) => ({ ...x, [k]: v })); setDirty(true); setLoi((l) => { const n = { ...l }; delete n[k]; return n; }); };
  const macDinh = ch ? tyLeTheoHang(ch, f.hang) : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (guiRef.current || busy) return;
    setLoiChung(null);
    const kt = kiemDaiLy(f, khoa);
    if (kt.loi) { setLoi(kt.loi); cuonToiLoi(); return; }
    xd.xoa();
    guiRef.current = true; setBusy(true); setLoi({});
    const r = await ghi(() => (sua ? daiLyApi.update(sua.id, kt.req, sua.version) : daiLyApi.create(kt.req)));
    guiRef.current = false; setBusy(false);
    if (r.ok) return onSaved();
    if (xd.xuLy(r.error)) return;
    if (r.error.field) setLoi({ [r.error.field]: r.error.message }); else setLoiChung(r.error.message);
    cuonToiLoi();
  }

  return (
    <>
      <Modal title={sua ? "Sửa hồ sơ đại lý" : "Thêm đại lý mới"} onClose={huy} busy={busy} rong={896}>
        <form onSubmit={submit} noValidate>
          {loiChung && <div className="admin-error-banner" role="alert">{loiChung}</div>}
          {xd.hop}
          <h4 className="cms-section-title">Thông tin doanh nghiệp</h4>
          <div className="cms-form-grid">
            <Field label="Mã đại lý" htmlFor="dl-ma" error={loi.ma} batBuoc><input id="dl-ma" value={f.ma} maxLength={50} placeholder="VD: DL-TYO-001" onChange={(e) => set("ma", e.target.value)} /></Field>
            <Field label="Tên đại lý" htmlFor="dl-ten" error={loi.ten} batBuoc><input id="dl-ten" value={f.ten} maxLength={200} onChange={(e) => set("ten", e.target.value)} /></Field>
            <Field label="Loại đại lý" htmlFor="dl-hang" error={loi.hang} batBuoc>
              <select id="dl-hang" value={f.hang} onChange={(e) => set("hang", e.target.value as HangDaiLy)}>{HANG_DAI_LY.map((o) => <option key={o.v} value={o.v}>{o.nhan}</option>)}</select>
            </Field>
            <Field label="Mã số thuế" htmlFor="dl-mst" error={loi.maSoThue}><input id="dl-mst" value={f.maSoThue} maxLength={50} onChange={(e) => set("maSoThue", e.target.value)} /></Field>
          </div>
          <h4 className="cms-section-title">Liên hệ</h4>
          <div className="cms-form-grid">
            <Field label="Người đại diện" htmlFor="dl-nguoi" error={loi.nguoiDaiDien} batBuoc><input id="dl-nguoi" value={f.nguoiDaiDien} maxLength={200} onChange={(e) => set("nguoiDaiDien", e.target.value)} /></Field>
            <Field label="Thị trường" htmlFor="dl-tt" error={loi.thiTruong} batBuoc><input id="dl-tt" value={f.thiTruong} maxLength={200} placeholder="VD: Nhật Bản" onChange={(e) => set("thiTruong", e.target.value)} /></Field>
            <Field label="Số điện thoại" htmlFor="dl-sdt" error={loi.soDienThoai} batBuoc><input id="dl-sdt" value={f.soDienThoai} maxLength={30} onChange={(e) => set("soDienThoai", e.target.value)} /></Field>
            <Field label="Email" htmlFor="dl-email" error={loi.email} batBuoc><input id="dl-email" type="email" value={f.email} maxLength={200} onChange={(e) => set("email", e.target.value)} /></Field>
            <Field label="Địa chỉ" htmlFor="dl-dc" error={loi.diaChi} batBuoc rong><input id="dl-dc" value={f.diaChi} maxLength={300} onChange={(e) => set("diaChi", e.target.value)} /></Field>
          </div>
          <h4 className="cms-section-title">Chiết khấu &amp; công nợ</h4>
          <div className="cms-form-grid">
            <Field label="Tỷ lệ chiết khấu (%)" htmlFor="dl-ck" error={loi.tyLeChietKhau} batBuoc
              hint={khoa ? `Cấu hình đang tắt tỷ lệ riêng — áp mức theo hạng${macDinh !== null ? ` (${macDinh}%)` : ""}.` : macDinh !== null ? `Mặc định theo phân hạng: ${macDinh}%. Sửa nếu đại lý có tỷ lệ riêng.` : undefined}>
              <input id="dl-ck" inputMode="decimal" value={khoa && macDinh !== null ? String(macDinh) : f.tyLe} disabled={khoa} placeholder={macDinh !== null ? String(macDinh) : ""} onChange={(e) => { tyLeTay.current = true; set("tyLe", e.target.value); }} />
            </Field>
            <Field label="Hạn mức công nợ (VNĐ)" htmlFor="dl-hm" error={loi.hanMucCongNo}><input id="dl-hm" inputMode="numeric" value={f.hanMuc} onChange={(e) => set("hanMuc", e.target.value)} /></Field>
            <Field label="Thời hạn thanh toán (ngày)" htmlFor="dl-th" error={loi.thoiHanThanhToan} hint="Nhập 0 nếu yêu cầu thanh toán ngay"><input id="dl-th" inputMode="numeric" value={f.thoiHan} onChange={(e) => set("thoiHan", e.target.value)} /></Field>
            <Field label="Ghi chú nội bộ" htmlFor="dl-gc" error={loi.ghiChu} rong><textarea id="dl-gc" value={f.ghiChu} maxLength={2000} onChange={(e) => set("ghiChu", e.target.value)} /></Field>
            <div className="cms-span2"><CongTac id="dl-hd" nhan="Đại lý đang hoạt động" checked={f.trangThai === "hoat_dong"} onChange={(b) => set("trangThai", b ? "hoat_dong" : "ngung")} /></div>
          </div>
          <ModalActions onCancel={huy} busy={busy} submitLabel="Lưu đại lý" onXoa={sua && onXoa ? () => onXoa(sua) : undefined} />
        </form>
      </Modal>
      {hop}
    </>
  );
}

