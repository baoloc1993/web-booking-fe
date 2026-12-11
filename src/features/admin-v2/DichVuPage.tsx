import { useState, useRef } from "react";
import { dichVuApi, type DichVu, type TrangThaiChung } from "../../services/adminV2Api";
import {
  ConfirmDelete, CrumbList, EmptyBox, Field, Modal, ModalActions, PageHead, Skeleton, StatusChip,
  useCmsList, useGhi, LoiDong, PhanTrang, useChipKetQua, useDoiTrangThai, useTrang, useBanMoi, useXungDot, useChanRoi } from "./cmsUi";

// S11 — Danh mục Dịch vụ (vòng 14, AC-55). Danh mục dùng chung: Loại xe (và vòng sau Bảng giá, Chặng) trỏ vào đây.

// Sinh mã từ tên, cùng quy tắc với backend (bỏ dấu → HOA → `_`): "Đưa đón sân bay" → DUA_DON_SAN_BAY.
// Chỉ để người nhập thấy trước; nguồn sự thật vẫn là backend.
function sinhMa(ten: string): string {
  return ten
    .replace(/đ/g, "d").replace(/Đ/g, "D")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}

export default function DichVuPage() {
  const { state, reload } = useCmsList(dichVuApi.list);
  const pg = useTrang(state.kind === "ready" ? state.items : [], "");
  const ghi = useGhi();
  const { chip, bao } = useChipKetQua();
  const dt = useDoiTrangThai(reload, bao);
  const [form, setForm] = useState<{ sua: DichVu | null } | null>(null);
  const [xoa, setXoa] = useState<DichVu | null>(null);

  const doiTT = (d: DichVu) => dt.doi(d.id, () => dichVuApi.setStatus(d.id, d.trangThai === "hoat_dong" ? "ngung" : "hoat_dong", d.version));

  const themMoi = () => setForm({ sua: null });

  return (
    <>
      <CrumbList nhom="Danh mục" muc="Dịch vụ" />
      <PageHead
        chip={chip}
        title="Danh sách Dịch vụ"
        sub={state.kind === "ready" ? `${state.items.length} dịch vụ — danh mục dùng chung cho Bảng giá & Chặng` : "Danh mục dùng chung cho Bảng giá & Chặng"}
        action={<button type="button" className="admin-btn-primary" onClick={themMoi}>+ Thêm mới dịch vụ</button>}
      />

      {state.kind === "loading" && <Skeleton />}
      {state.kind === "error" && <EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} />}
      {state.kind === "ready" && state.items.length === 0 && (
        <EmptyBox text="Chưa có dịch vụ nào — dịch vụ là nhóm dịch vụ bạn bán (đưa đón, xe theo ngày…); Loại xe, Bảng giá và Chặng đều gắn vào đây." actionLabel="+ Thêm mới dịch vụ" onAction={themMoi} />
      )}
      {state.kind === "ready" && state.items.length > 0 && (
        <>
        <div className="cms-table-wrap">
          <table className="admin-table">
            <thead><tr><th className="cms-hide-sm">Mã dịch vụ</th><th className="cms-col-ten">Tên dịch vụ</th><th>Trạng thái</th><th className="cms-col-tt"><span className="cms-sr">Thao tác</span></th></tr></thead>
            <tbody>
              {pg.items.map((d) => (
                <tr key={d.id}>
                  <td className="cms-hide-sm"><span className="cms-ma">{d.ma}</span></td>
                  <td className="cms-col-ten">{d.ten}</td>
                  <td><StatusChip value={d.trangThai} /></td>
                  <td className="cms-col-tt">
                    <div className="cms-row-actions">
                      <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => setForm({ sua: d })}>Sửa</button>
                      <button type="button" className="admin-btn-ghost" onClick={() => doiTT(d)}>Đổi TT</button>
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

      {form && <DichVuForm sua={form.sua} onXoa={(d) => setXoa(d)} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); bao("luu"); }} />}
      {xoa && (
        <ConfirmDelete
          ten={xoa.ten}
          onCancel={() => setXoa(null)}
          onConfirm={async () => {
            const r = await ghi(() => dichVuApi.remove(xoa.id));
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

function DichVuForm(props: { sua: DichVu | null; onXoa: (d: DichVu) => void; onClose: () => void; onSaved: () => void }) {
  const { ban, lan, taiBanMoi } = useBanMoi(props.sua, dichVuApi.get);
  return <DichVuFormInner key={lan} {...props} sua={ban} onTaiBanMoi={taiBanMoi} />;
}

function DichVuFormInner({ sua, onXoa, onClose, onSaved, onTaiBanMoi }: { sua: DichVu | null; onXoa: (d: DichVu) => void; onClose: () => void; onSaved: () => void; onTaiBanMoi: () => Promise<string | null> }) {
  const ghi = useGhi();
  const guiRef = useRef(false); // khoá ĐỒNG BỘ: busy (state) chậm một nhịp nên bấm dồn vẫn lọt
  const [dirty, setDirty] = useState(false);
  const { roi: huy, hop } = useChanRoi({ dirty, dangGuiRef: guiRef, onBo: onClose });
  const xd = useXungDot(onTaiBanMoi);
  const [ten, setTen] = useState(sua?.ten ?? "");
  const [ma, setMa] = useState(sua?.ma ?? "");
  const [maSuaTay, setMaSuaTay] = useState(!!sua);
  const [trangThai, setTrangThai] = useState<TrangThaiChung>(sua?.trangThai ?? "hoat_dong");
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [loiChung, setLoiChung] = useState<string | null>(null);

  function doiTen(v: string) {
    setTen(v);
    if (!maSuaTay) setMa(sinhMa(v).slice(0, 100));
    if (loi.ten) setLoi((l) => ({ ...l, ten: "" }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (guiRef.current || busy) return;
    if (!ten.trim()) { setLoi({ ten: "Tên dịch vụ là bắt buộc" }); return; }
    xd.xoa();
    guiRef.current = true;
    setBusy(true);
    setLoi({});
    setLoiChung(null);
    const req = { ten, ma, trangThai };
    const r = await ghi(() => (sua ? dichVuApi.update(sua.id, req, sua.version) : dichVuApi.create(req)));
    guiRef.current = false;
    setBusy(false);
    if (r.ok) return onSaved();
    if (xd.xuLy(r.error)) return;
    if (r.error.field) setLoi({ [r.error.field]: r.error.message }); else setLoiChung(r.error.message);
  }

  return (
    <>
    <Modal title={sua ? "Sửa Dịch vụ" : "Thêm mới Dịch vụ"} onClose={huy} busy={busy} rong={384}>
      <form onSubmit={submit} onChange={() => setDirty(true)} noValidate>
        {loiChung && <div className="admin-error-banner" role="alert">{loiChung}</div>}
        {xd.hop}
        <div className="cms-form-grid">
        <Field label="Tên dịch vụ" htmlFor="dv-ten" error={loi.ten} batBuoc rong>
          <input id="dv-ten" value={ten} onChange={(e) => doiTen(e.target.value)} maxLength={200} placeholder="VD: Đưa đón sân bay" />
        </Field>
        <Field label="Mã dịch vụ" htmlFor="dv-ma" error={loi.ma} hint="Tự động sinh từ tên, có thể sửa tay" batBuoc rong>
          <input id="dv-ma" className="cms-bks" placeholder="VD: AIRPORT_TRANSFER" value={ma} onChange={(e) => { setMa(e.target.value); setMaSuaTay(true); if (loi.ma) setLoi((l) => ({ ...l, ma: "" })); }} maxLength={100} />
        </Field>
        <Field label="Trạng thái" htmlFor="dv-tt" error={loi.trangThai} batBuoc rong>
          <select id="dv-tt" value={trangThai} onChange={(e) => setTrangThai(e.target.value as TrangThaiChung)}>
            <option value="hoat_dong">Hoạt động</option>
            <option value="ngung">Ngừng hoạt động</option>
          </select>
        </Field>
        </div>
        <ModalActions onCancel={huy} busy={busy} onXoa={sua ? () => onXoa(sua) : undefined} />
      </form>
    </Modal>
    {hop}
    </>
  );
}
