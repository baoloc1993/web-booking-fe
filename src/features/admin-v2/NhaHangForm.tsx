import { useRef, useState } from "react";
import { nhaHangApi, type LoaiHinh, type NhaHang, type TrangThaiChung } from "../../services/adminV2Api";
import { CongTac, cuonToiLoi, EmptyBox, Field, Modal, ModalActions, useGhi, useBanMoi, useXungDot, useChanRoi } from "./cmsUi";
import { kiemNhaHang, LOAI_HINH, loiMon, monMoi, nhaHangRong, nhaHangTu, THANH_PHO, type NhaHangForm } from "./khoLogic";
import OUpload from "./uploadUi";

// Form thêm/sửa Nhà hàng (S28/S29, vòng 18, AC-76). Món đối chiếu theo id — giữ id món đã có khi lưu (Tour chọn món qua FK).
export default function NhaHangFormModal(props: { sua: NhaHang | null; onClose: () => void; onSaved: (n: NhaHang) => void }) {
  const { ban, lan, taiBanMoi } = useBanMoi(props.sua, nhaHangApi.get);
  return <NhaHangFormModalInner key={lan} {...props} sua={ban} onTaiBanMoi={taiBanMoi} />;
}

function NhaHangFormModalInner({ sua, onClose, onSaved, onTaiBanMoi }: { sua: NhaHang | null; onClose: () => void; onSaved: (n: NhaHang) => void; onTaiBanMoi: () => Promise<string | null> }) {
  const ghi = useGhi();
  const guiRef = useRef(false);
  const [f, setF] = useState<NhaHangForm>(() => (sua ? nhaHangTu(sua) : nhaHangRong()));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dangTai, setDangTai] = useState(0);
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [loiChung, setLoiChung] = useState<string | null>(null);
  const { roi: huy, hop } = useChanRoi({ dirty, dangGuiRef: guiRef, onBo: onClose });
  const xd = useXungDot(onTaiBanMoi);

  const dangTaiDelta = (d: 1 | -1) => setDangTai((n) => n + d);
  const doi = (fn: (x: NhaHangForm) => NhaHangForm) => { setF(fn); setDirty(true); };
  const set = <K extends keyof NhaHangForm>(k: K, v: NhaHangForm[K]) => doi((x) => ({ ...x, [k]: v }));
  const sachLoi = (...khoa: string[]) => setLoi((l) => { const n = { ...l }; khoa.forEach((k) => delete n[k]); return n; });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (guiRef.current || busy || dangTai > 0) return;
    setLoiChung(null);
    const kt = kiemNhaHang(f);
    if (kt.loi) { setLoi(kt.loi); cuonToiLoi(); return; }
    xd.xoa();
    guiRef.current = true;
    setBusy(true);
    setLoi({});
    const r = await ghi(() => (sua ? nhaHangApi.update(sua.id, kt.req, sua.version) : nhaHangApi.create(kt.req)));
    guiRef.current = false;
    setBusy(false);
    if (r.ok) return onSaved(r.value);
    if (xd.xuLy(r.error)) return;
    if (r.error.field) setLoi({ [r.error.field]: r.error.message }); else setLoiChung(r.error.message);
    cuonToiLoi();
  }

  return (
    <>
    <Modal title={sua ? "Sửa Nhà hàng" : "Thêm mới Nhà hàng"} onClose={huy} busy={busy}>
      <form onSubmit={submit} noValidate>
        {loiChung && <div className="admin-error-banner" role="alert">{loiChung}</div>}
        {xd.hop}
        <div className="cms-form-grid">
        <Field label="Tên nhà hàng" htmlFor="nh-ten" error={loi.ten} batBuoc rong hint="Trùng tên (không phân biệt hoa thường) thì báo ngay tại ô này.">
          <input id="nh-ten" value={f.ten} maxLength={200} placeholder="VD: Nhà hàng Sushi Namba" onChange={(e) => { set("ten", e.target.value); sachLoi("ten"); }} />
        </Field>
          <Field label="Thành phố" htmlFor="nh-tp" error={loi.thanhPho} batBuoc>
            <select id="nh-tp" value={f.thanhPho} onChange={(e) => set("thanhPho", e.target.value)}>
              {THANH_PHO.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Loại hình" htmlFor="nh-lh" error={loi.loaiHinh}>
            <select id="nh-lh" value={f.loaiHinh} onChange={(e) => set("loaiHinh", e.target.value as LoaiHinh)}>
              {LOAI_HINH.map((o) => <option key={o.v} value={o.v}>{o.nhan}</option>)}
            </select>
          </Field>

        <div className="cms-lines-form cms-span2">
          <div className="cms-lines-head">
            <p>Tên món ăn &amp; Giá tiền *</p>
            <button type="button" className="admin-btn-ghost" onClick={() => { doi((x) => ({ ...x, mons: [...x.mons, monMoi()] })); sachLoi("mons"); }}>+ Thêm món</button>
          </div>
          {f.mons.length === 0 && <EmptyBox text="Chưa có món ăn — phải có ít nhất một dòng mới lưu được." loi={!!loi.mons} />}
          {f.mons.length > 0 && (
            <div className="cms-line-cols" aria-hidden="true"><span>Tên món / set</span><span className="gia">Giá (đ)</span><span className="x" /></div>
          )}
          {f.mons.map((m, i) => (
            <div key={m.k} className="cms-line-block">
              <div className="cms-line-edit">
                <label className="cms-mini"><span>Tên món / set</span><input aria-label={`Tên món ${i + 1}`} placeholder="Tên món / set" value={m.ten} maxLength={200} aria-invalid={!!loiMon(loi, i, "ten")}
                  onChange={(e) => { doi((x) => ({ ...x, mons: x.mons.map((q) => (q.k === m.k ? { ...q, ten: e.target.value } : q)) })); sachLoi(`mons[${i}].ten`); }} /></label>
                <label className="cms-mini gia"><span>Giá (đ)</span><input inputMode="numeric" aria-label={`Giá món ${i + 1}`} placeholder="Giá (đ)" value={m.gia} aria-invalid={!!loiMon(loi, i, "gia")}
                  onChange={(e) => { doi((x) => ({ ...x, mons: x.mons.map((q) => (q.k === m.k ? { ...q, gia: e.target.value } : q)) })); sachLoi(`mons[${i}].gia`); }} /></label>
                <button type="button" className="admin-btn-ghost admin-btn-danger" aria-label={`Gỡ món ${m.ten || i + 1}`}
                  onClick={() => doi((x) => ({ ...x, mons: x.mons.filter((q) => q.k !== m.k) }))}>✕</button>
              </div>
              {(loiMon(loi, i, "ten") || loiMon(loi, i, "gia") || loi[`mons[${i}].id`]) && (
                <span className="err-msg" role="alert">{loiMon(loi, i, "ten") ?? loiMon(loi, i, "gia") ?? loi[`mons[${i}].id`]}</span>
              )}
            </div>
          ))}
          {loi.mons && f.mons.length > 0 && <span className="err-msg" role="alert">{loi.mons}</span>}
          <span className="cms-hint">Giá đơn vị đồng — gõ số liền hay có dấu chấm (1.200.000) đều được. Tên món không trùng trong cùng nhà hàng.</span>
        </div>

        <OUpload id="nh-bia" nhan="Hình ảnh (1 ảnh)" chu="Upload ảnh" urls={f.bia ? [f.bia] : []} onDoi={(u) => set("bia", u[0] ?? null)} onDangTai={dangTaiDelta} />
        <Field label="Mô tả" htmlFor="nh-mota" error={loi.moTa} rong>
          <textarea id="nh-mota" value={f.moTa} maxLength={2000} placeholder="Mô tả nhà hàng…" onChange={(e) => set("moTa", e.target.value)} />
        </Field>
        <div className="admin-field cms-span2">
          <CongTac id="nh-tt" checked={f.trangThai === "hoat_dong"} onChange={(b) => set("trangThai", (b ? "hoat_dong" : "ngung") as TrangThaiChung)} />
        </div>
        </div>
        <ModalActions onCancel={huy} busy={busy || dangTai > 0} />
      </form>
    </Modal>
    {hop}
    </>
  );
}
