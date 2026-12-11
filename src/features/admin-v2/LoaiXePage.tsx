import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { dichVuApi, loaiXeApi, type DichVu, type LoaiXe, type TrangThaiChung } from "../../services/adminV2Api";
import { sacDichVu } from "./danhMucLogic";
import {
  ConfirmDelete, CongTac, CrumbList, EmptyBox, Field, Modal, ModalActions, PageHead, Skeleton, StatusChip, TypeChip,
  useCmsList, useGhi, LoiDong, PhanTrang, useChipKetQua, useDoiTrangThai, useTrang, useBanMoi, useXungDot, useChanRoi } from "./cmsUi";

// S12 — Danh mục Loại xe (vòng 14, AC-56). Loại xe định nghĩa số chỗ; Xe vật lý tham chiếu tới đây.
export default function LoaiXePage() {
  const { state, reload } = useCmsList(loaiXeApi.list);
  const pg = useTrang(state.kind === "ready" ? state.items : [], "");
  const ghi = useGhi();
  const { chip, bao } = useChipKetQua();
  const dt = useDoiTrangThai(reload, bao);
  const [form, setForm] = useState<{ sua: LoaiXe | null } | null>(null);
  const [xoa, setXoa] = useState<LoaiXe | null>(null);

  const doiTT = (l: LoaiXe) => dt.doi(l.id, () => loaiXeApi.setStatus(l.id, l.trangThai === "hoat_dong" ? "ngung" : "hoat_dong", l.version));

  const themMoi = () => setForm({ sua: null });

  return (
    <>
      <CrumbList nhom="Danh mục" muc="Loại xe" />
      <PageHead
        chip={chip}
        title="Danh sách Loại xe"
        sub="Loại xe định nghĩa số chỗ — Xe vật lý tham chiếu tới đây"
        action={<button type="button" className="admin-btn-primary" onClick={themMoi}>+ Thêm loại xe</button>}
      />

      {state.kind === "loading" && <Skeleton />}
      {state.kind === "error" && <EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} />}
      {state.kind === "ready" && state.items.length === 0 && (
        <EmptyBox text="Chưa có loại xe nào — loại xe cho biết số chỗ ngồi; Xe thật và Bảng giá chọn loại xe từ đây." actionLabel="+ Thêm loại xe" onAction={themMoi} />
      )}
      {state.kind === "ready" && state.items.length > 0 && (
        <>
        <div className="cms-table-wrap">
          <table className="admin-table">
            <thead><tr><th className="cms-col-ten">Tên loại xe</th><th>Số chỗ ngồi</th><th>Loại dịch vụ</th><th>Trạng thái</th><th className="cms-col-tt"><span className="cms-sr">Thao tác</span></th></tr></thead>
            <tbody>
              {pg.items.map((l) => (
                <tr key={l.id}>
                  <td className="cms-col-ten">{l.ten}</td>
                  <td>{l.soCho} chỗ</td>
                  <td><TypeChip sac={sacDichVu(l.dichVuTen)}>{l.dichVuTen}</TypeChip>{l.dichVuTrangThai === "ngung" && <span className="cms-muted"> (đã ngừng)</span>}</td>
                  <td><StatusChip value={l.trangThai} /></td>
                  <td className="cms-col-tt">
                    <div className="cms-row-actions">
                      <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => setForm({ sua: l })}>Sửa</button>
                      <button type="button" className="admin-btn-ghost" onClick={() => doiTT(l)}>Đổi TT</button>
<LoiDong loi={dt.loi} id={l.id} />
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

      {form && <LoaiXeForm sua={form.sua} onXoa={(l) => setXoa(l)} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); bao("luu"); }} />}
      {xoa && (
        <ConfirmDelete
          ten={xoa.ten}
          onCancel={() => setXoa(null)}
          onConfirm={async () => {
            const r = await ghi(() => loaiXeApi.remove(xoa.id));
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

function LoaiXeForm(props: { sua: LoaiXe | null; onXoa: (l: LoaiXe) => void; onClose: () => void; onSaved: () => void }) {
  const { ban, lan, taiBanMoi } = useBanMoi(props.sua, loaiXeApi.get);
  return <LoaiXeFormInner key={lan} {...props} sua={ban} onTaiBanMoi={taiBanMoi} />;
}

function LoaiXeFormInner({ sua, onXoa, onClose, onSaved, onTaiBanMoi }: { sua: LoaiXe | null; onXoa: (l: LoaiXe) => void; onClose: () => void; onSaved: () => void; onTaiBanMoi: () => Promise<string | null> }) {
  const ghi = useGhi();
  const guiRef = useRef(false); // khoá ĐỒNG BỘ: busy (state) chậm một nhịp nên bấm dồn vẫn lọt
  const [dirty, setDirty] = useState(false);
  const { roi: huy, hop } = useChanRoi({ dirty, dangGuiRef: guiRef, onBo: onClose });
  const xd = useXungDot(onTaiBanMoi);
  const [dsDichVu, setDsDichVu] = useState<DichVu[] | null>(null);
  const [loiTaiDv, setLoiTaiDv] = useState(false);
  const [ten, setTen] = useState(sua?.ten ?? "");
  const [soCho, setSoCho] = useState(sua ? String(sua.soCho) : "");
  const [dichVuId, setDichVuId] = useState(sua?.dichVuId ?? "");
  const [trangThai, setTrangThai] = useState<TrangThaiChung>(sua?.trangThai ?? "hoat_dong");
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [loiChung, setLoiChung] = useState<string | null>(null);

  useEffect(() => {
    let huy = false;
    dichVuApi.list().then((d) => { if (!huy) setDsDichVu(d); }, () => { if (!huy) setLoiTaiDv(true); });
    return () => { huy = true; };
  }, []);

  // Dịch vụ đang ngừng không hiện khi tạo MỚI, nhưng bản ghi cũ vẫn thấy đúng giá trị hiện tại của nó.
  const luaChon = (dsDichVu ?? []).filter((d) => d.trangThai === "hoat_dong" || d.id === sua?.dichVuId);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (guiRef.current || busy) return;
    const l: Record<string, string> = {};
    if (!ten.trim()) l.ten = "Tên loại xe là bắt buộc";
    const so = Number(soCho);
    if (soCho.trim() === "") l.soCho = "Số chỗ ngồi là bắt buộc";
    else if (!Number.isInteger(so) || so < 1) l.soCho = "Số chỗ ngồi phải là số nguyên từ 1 trở lên";
    if (!dichVuId) l.dichVuId = "Chọn dịch vụ";
    if (Object.keys(l).length) { setLoi(l); return; }
    xd.xoa();
    guiRef.current = true;
    setBusy(true);
    setLoi({});
    setLoiChung(null);
    const req = { ten, soCho: so, dichVuId, trangThai };
    const r = await ghi(() => (sua ? loaiXeApi.update(sua.id, req, sua.version) : loaiXeApi.create(req)));
    guiRef.current = false;
    setBusy(false);
    if (r.ok) return onSaved();
    if (xd.xuLy(r.error)) return;
    if (r.error.field) setLoi({ [r.error.field]: r.error.message }); else setLoiChung(r.error.message);
  }

  return (
    <>
    <Modal title={sua ? "Sửa Loại xe" : "Thêm mới Loại xe"} onClose={huy} busy={busy} rong={384}>
      <form onSubmit={submit} onChange={() => setDirty(true)} noValidate>
        {loiChung && <div className="admin-error-banner" role="alert">{loiChung}</div>}
        {xd.hop}
        <div className="cms-form-grid">
        <Field label="Tên xe (Tên loại xe)" htmlFor="lx-ten" error={loi.ten} batBuoc rong>
          <input id="lx-ten" value={ten} onChange={(e) => setTen(e.target.value)} maxLength={200} placeholder="VD: Xe 45 chỗ Tour" />
        </Field>
        <Field label="Số chỗ ngồi" htmlFor="lx-cho" error={loi.soCho} batBuoc>
          <input id="lx-cho" inputMode="numeric" value={soCho} onChange={(e) => setSoCho(e.target.value)} />
        </Field>
        <Field
          label="Loại dịch vụ"
          htmlFor="lx-dv"
          batBuoc
          error={loi.dichVuId ?? (loiTaiDv ? "Không tải được danh sách dịch vụ, vui lòng đóng và thử lại" : undefined)}
          hint={dsDichVu && luaChon.length === 0 ? undefined : "Chọn từ danh mục Dịch vụ"}
        >
          <select id="lx-dv" value={dichVuId} onChange={(e) => setDichVuId(e.target.value)} disabled={!dsDichVu}>
            <option value="">{dsDichVu ? "Chọn dịch vụ…" : "Đang tải…"}</option>
            {luaChon.map((d) => <option key={d.id} value={d.id}>{d.ten}{d.trangThai === "ngung" ? " (đã ngừng)" : ""}</option>)}
          </select>
          {dsDichVu && luaChon.length === 0 && (
            <span className="cms-hint">Chưa có dịch vụ nào đang hoạt động — hãy tạo ở <Link to="/admin-v2/dich-vu" className="cms-linkish">Dịch vụ</Link> trước.</span>
          )}
        </Field>
        <div className="cms-span2">
          <CongTac id="lx-tt" checked={trangThai === "hoat_dong"} onChange={(b) => { setTrangThai(b ? "hoat_dong" : "ngung"); setDirty(true); }} />
        </div>
        </div>
        <ModalActions onCancel={huy} busy={busy} onXoa={sua ? () => onXoa(sua) : undefined} />
      </form>
    </Modal>
    {hop}
    </>
  );
}
