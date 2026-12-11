import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { MSG_NGAY_SAI, ngayIsoHopLe } from "./cmsLogic";
import { loaiXeApi, xeApi, type LoaiXe, type TrangThaiXe, type Xe, type XeReq } from "../../services/adminV2Api";
import {
  ConfirmDelete, CrumbList, EmptyBox, Field, Modal, ModalActions, PageHead, Skeleton, StatusChip,
  trangThaiNhan, useCmsList, useGhi, PhanTrang, useChipKetQua, useTrang, useBanMoi, useXungDot, useChanRoi, NgayInput } from "./cmsUi";
import OUpload from "./uploadUi";

// S13 — Đội xe (vòng 14, AC-57). Xe vật lý; loại xe chọn từ S12, số ghế tự điền theo loại nhưng sửa tay được.
// Vòng 30 (AC-134) khớp bản thiết kế: biển số bấm mở chi tiết (S13b), "N chỗ", chỉ nút Sửa ở dòng (đổi trạng thái nằm ở form Sửa),
// Hãng xe + Số ghế bắt buộc, nhóm "Giấy đăng kiểm" = số + ngày + ô tải ảnh/PDF.
const TT_XE: TrangThaiXe[] = ["dang_chay", "bao_tri", "ngung"];

export default function XePage() {
  const { state, reload } = useCmsList(xeApi.list);
  const pg = useTrang(state.kind === "ready" ? state.items : [], "");
  const ghi = useGhi();
  const { chip, bao } = useChipKetQua();
  const [form, setForm] = useState<{ sua: Xe | null } | null>(null);
  const [xoa, setXoa] = useState<Xe | null>(null);

  const themMoi = () => setForm({ sua: null });
  const dem = (tt: TrangThaiXe) => (state.kind === "ready" ? state.items.filter((x) => x.trangThai === tt).length : 0);

  return (
    <>
      <CrumbList nhom="Vận hành" muc="Xe" />
      <PageHead
        chip={chip}
        title="Danh sách Xe"
        sub={state.kind === "ready" ? `${state.items.length} xe — ${dem("dang_chay")} đang chạy · ${dem("bao_tri")} bảo trì` : "Đội xe chạy thật"}
        action={<button type="button" className="admin-btn-primary" onClick={themMoi}>+ Thêm xe</button>}
      />

      {state.kind === "loading" && <Skeleton />}
      {state.kind === "error" && <EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} />}
      {state.kind === "ready" && state.items.length === 0 && (
        <EmptyBox text="Chưa có xe nào — khai đội xe thật (biển số, hạn đăng kiểm) để gắn vào Nốt xuất phát của Tuyến." actionLabel="+ Thêm xe" onAction={themMoi} />
      )}
      {state.kind === "ready" && state.items.length > 0 && (
        <>
        <div className="cms-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th className="cms-col-ten">Biển kiểm soát</th><th>Loại xe</th><th>Hãng xe</th><th>Số ghế</th><th>Trạng thái</th><th className="cms-col-tt"><span className="cms-sr">Thao tác</span></th></tr>
            </thead>
            <tbody>
              {pg.items.map((x) => (
                <tr key={x.id}>
                  <td className="cms-col-ten"><Link className="cms-linkish cms-bks" to={`/admin-v2/xe/${x.id}`}>{x.bienKiemSoat}</Link></td>
                  <td>{x.loaiXeTen}</td>
                  <td>{x.hangXe ?? "—"}</td>
                  <td>{x.soGhe} chỗ</td>
                  <td><StatusChip value={x.trangThai} /></td>
                  <td className="cms-col-tt">
                    <div className="cms-row-actions">
                      <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => setForm({ sua: x })}>Sửa</button>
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

      {form && <XeForm sua={form.sua} onXoa={(x) => setXoa(x)} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); bao("luu"); }} />}
      {xoa && (
        <ConfirmDelete
          ten={xoa.bienKiemSoat}
          onCancel={() => setXoa(null)}
          onConfirm={async () => {
            const r = await ghi(() => xeApi.remove(xoa.id));
            if (!r.ok) return r.error.message;
            setXoa(null);
            setForm(null);
            reload();
            bao("xoa");
            return null;
          }}
        />
      )}
    </>
  );
}

// Form Thêm/Sửa Xe dùng chung cho danh sách (S13) và trang chi tiết (S13b)
export function XeForm(props: { sua: Xe | null; onXoa: (x: Xe) => void; onClose: () => void; onSaved: () => void }) {
  const { ban, lan, taiBanMoi } = useBanMoi(props.sua, xeApi.get);
  return <XeFormInner key={lan} {...props} sua={ban} onTaiBanMoi={taiBanMoi} />;
}

function XeFormInner({ sua, onXoa, onClose, onSaved, onTaiBanMoi }: { sua: Xe | null; onXoa: (x: Xe) => void; onClose: () => void; onSaved: () => void; onTaiBanMoi: () => Promise<string | null> }) {
  const ghi = useGhi();
  const guiRef = useRef(false); // khoá ĐỒNG BỘ: busy (state) chậm một nhịp nên bấm dồn vẫn lọt
  const [dirty, setDirty] = useState(false);
  const { roi: huy, hop } = useChanRoi({ dirty, dangGuiRef: guiRef, onBo: onClose });
  const xd = useXungDot(onTaiBanMoi);
  const [dsLoai, setDsLoai] = useState<LoaiXe[] | null>(null);
  const [loiTai, setLoiTai] = useState(false);
  const [bks, setBks] = useState(sua?.bienKiemSoat ?? "");
  const [hang, setHang] = useState(sua?.hangXe ?? "");
  const [loaiXeId, setLoaiXeId] = useState(sua?.loaiXeId ?? "");
  const [soGhe, setSoGhe] = useState(sua ? String(sua.soGhe) : "");
  const [soDk, setSoDk] = useState(sua?.soDangKiem ?? "");
  const [hanDk, setHanDk] = useState(sua?.hanDangKiem ?? "");
  const [giayDk, setGiayDk] = useState(sua?.giayDangKiemUrl ?? "");
  const [dangTai, setDangTai] = useState(0); // số file đang tải lên — khoá Lưu tới khi xong
  const [trangThai, setTrangThai] = useState<TrangThaiXe>(sua?.trangThai ?? "dang_chay");
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [loiChung, setLoiChung] = useState<string | null>(null);

  useEffect(() => {
    let huyTai = false;
    loaiXeApi.list().then((d) => { if (!huyTai) setDsLoai(d); }, () => { if (!huyTai) setLoiTai(true); });
    return () => { huyTai = true; };
  }, []);

  const bo = (...ks: string[]) => setLoi((l) => (ks.some((k) => l[k]) ? { ...l, ...Object.fromEntries(ks.map((k) => [k, ""])) } : l));

  const luaChon = (dsLoai ?? []).filter((l) => l.trangThai === "hoat_dong" || l.id === sua?.loaiXeId);

  // Chọn loại xe → số ghế tự điền theo số chỗ của loại đó; vẫn sửa tay được cho xe hoán cải.
  function chonLoai(id: string) {
    setLoaiXeId(id);
    const l = dsLoai?.find((x) => x.id === id);
    if (l) setSoGhe(String(l.soCho));
    bo("loaiXeId", ...(l ? ["soGhe"] : []));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (guiRef.current || busy || dangTai > 0) return;
    const l: Record<string, string> = {};
    if (!bks.trim()) l.bienKiemSoat = "Biển kiểm soát là bắt buộc";
    if (!hang.trim()) l.hangXe = "Hãng xe là bắt buộc";
    if (!loaiXeId) l.loaiXeId = "Chọn loại xe";
    const ghe = Number(soGhe);
    if (soGhe.trim() === "") l.soGhe = "Số ghế là bắt buộc";
    else if (!Number.isInteger(ghe) || ghe < 1) l.soGhe = "Số ghế phải là số nguyên từ 1 trở lên";
    if (!ngayIsoHopLe(hanDk)) l.hanDangKiem = MSG_NGAY_SAI;
    if (Object.keys(l).length) { setLoi(l); return; }
    xd.xoa();
    guiRef.current = true;
    setBusy(true);
    setLoi({});
    setLoiChung(null);
    const req: XeReq = { bienKiemSoat: bks, hangXe: hang, loaiXeId, soGhe: ghe, soDangKiem: soDk, hanDangKiem: hanDk || null, giayDangKiemUrl: giayDk || null, trangThai };
    const r = await ghi(() => (sua ? xeApi.update(sua.id, req, sua.version) : xeApi.create(req)));
    guiRef.current = false;
    setBusy(false);
    if (r.ok) return onSaved();
    if (xd.xuLy(r.error)) return;
    if (r.error.field) setLoi({ [r.error.field]: r.error.message }); else setLoiChung(r.error.message);
  }

  return (
    <>
    <Modal title={sua ? "Sửa Xe" : "Thêm mới Xe"} onClose={huy} busy={busy} rong={512}>
      <form onSubmit={submit} onChange={() => setDirty(true)} noValidate>
        {loiChung && <div className="admin-error-banner" role="alert">{loiChung}</div>}
        {xd.hop}
        <div className="cms-form-grid">
          <Field label="Biển kiểm soát" htmlFor="xe-bks" error={loi.bienKiemSoat} batBuoc>
            <input id="xe-bks" className="cms-bks" value={bks} onChange={(e) => { setBks(e.target.value); bo("bienKiemSoat"); }} maxLength={30} placeholder="VD: 51B-12345" />
          </Field>
          <Field label="Hãng xe" htmlFor="xe-hang" error={loi.hangXe} batBuoc>
            <input id="xe-hang" value={hang} onChange={(e) => { setHang(e.target.value); bo("hangXe"); }} maxLength={100} placeholder="VD: Hyundai, Toyota" />
          </Field>
          <Field
            label="Loại xe"
            htmlFor="xe-loai"
            batBuoc
            error={loi.loaiXeId ?? (loiTai ? "Không tải được danh sách loại xe, vui lòng đóng và thử lại" : undefined)}
          >
            <select id="xe-loai" value={loaiXeId} onChange={(e) => chonLoai(e.target.value)} disabled={!dsLoai}>
              <option value="">{dsLoai ? "Chọn loại xe…" : "Đang tải…"}</option>
              {luaChon.map((l) => <option key={l.id} value={l.id}>{l.ten} ({l.soCho} chỗ){l.trangThai === "ngung" ? " — đã ngừng" : ""}</option>)}
            </select>
            {dsLoai && luaChon.length === 0 && (
              <span className="cms-hint">Chưa có loại xe nào — hãy tạo ở <Link to="/admin-v2/loai-xe" className="cms-linkish">Loại xe</Link> trước.</span>
            )}
          </Field>
          <Field label="Số ghế" htmlFor="xe-ghe" error={loi.soGhe} hint="Tự điền khi chọn Loại xe — sửa được" batBuoc>
            <input id="xe-ghe" inputMode="numeric" value={soGhe} onChange={(e) => { setSoGhe(e.target.value); bo("soGhe"); }} />
          </Field>
          <fieldset className="cms-span2 cms-giay-dk">
            <legend>Giấy đăng kiểm</legend>
            <div className="cms-pair">
              <Field label="Số đăng kiểm" htmlFor="xe-sodk" error={loi.soDangKiem}>
                <input id="xe-sodk" value={soDk} onChange={(e) => setSoDk(e.target.value)} maxLength={100} placeholder="Số đăng kiểm" />
              </Field>
              <Field label="Ngày hết hạn đăng kiểm" htmlFor="xe-handk" error={loi.hanDangKiem}>
                <NgayInput id="xe-handk" value={hanDk} onChange={(v) => { setHanDk(v); bo("hanDangKiem"); }} />
              </Field>
            </div>
            <OUpload
              id="xe-giay" nhan="Ảnh / PDF giấy đăng kiểm" chu="Upload ảnh / PDF đăng kiểm" urls={giayDk ? [giayDk] : []} giayTo
              onDoi={(u) => { setGiayDk(u[0] ?? ""); setDirty(true); }}
              onDangTai={(d) => setDangTai((n) => n + d)}
            />
          </fieldset>
          <Field label="Trạng thái" htmlFor="xe-tt" error={loi.trangThai} batBuoc rong>
            <select id="xe-tt" value={trangThai} onChange={(e) => setTrangThai(e.target.value as TrangThaiXe)}>
              {TT_XE.map((t) => <option key={t} value={t}>{trangThaiNhan(t)}</option>)}
            </select>
          </Field>
        </div>
        <ModalActions onCancel={huy} busy={busy || dangTai > 0} onXoa={sua ? () => onXoa(sua) : undefined} />
      </form>
    </Modal>
    {hop}
    </>
  );
}
