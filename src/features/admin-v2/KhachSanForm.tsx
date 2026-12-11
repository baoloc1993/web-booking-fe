import { useRef, useState } from "react";
import { khachSanApi, type KhachSan, type NguonOta, type TrangThaiChung } from "../../services/adminV2Api";
import { CongTac, cuonToiLoi, EmptyBox, Field, Modal, ModalActions, useGhi, useBanMoi, useXungDot, useChanRoi } from "./cmsUi";
import { khachSanRong, khachSanTu, kiemKhachSan, loiPhong, NGUON_OTA, phongMoi, THANH_PHO, type KhachSanForm } from "./khoLogic";
import OUpload from "./uploadUi";

// Form thêm/sửa Khách sạn (S26/S27, vòng 18, AC-75; khuôn vòng 22: lưới 2 cột, dấu * đỏ, công tắc "Đang hoạt động", ô upload viền đứt).
// Loại phòng đối chiếu theo id: dòng đã có giữ `id` khi lưu (Tour chọn phòng qua FK — đổi id là làm chết add-on).
export default function KhachSanFormModal(props: { sua: KhachSan | null; onClose: () => void; onSaved: (k: KhachSan) => void }) {
  const { ban, lan, taiBanMoi } = useBanMoi(props.sua, khachSanApi.get);
  return <KhachSanFormModalInner key={lan} {...props} sua={ban} onTaiBanMoi={taiBanMoi} />;
}

function KhachSanFormModalInner({ sua, onClose, onSaved, onTaiBanMoi }: { sua: KhachSan | null; onClose: () => void; onSaved: (k: KhachSan) => void; onTaiBanMoi: () => Promise<string | null> }) {
  const ghi = useGhi();
  const guiRef = useRef(false); // khoá ĐỒNG BỘ: busy (state) chậm một nhịp nên bấm dồn vẫn lọt
  const [f, setF] = useState<KhachSanForm>(() => (sua ? khachSanTu(sua) : khachSanRong()));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dangTai, setDangTai] = useState(0);
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [loiChung, setLoiChung] = useState<string | null>(null);
  const { roi: huy, hop } = useChanRoi({ dirty, dangGuiRef: guiRef, onBo: onClose });
  const xd = useXungDot(onTaiBanMoi);

  const doi = (fn: (x: KhachSanForm) => KhachSanForm) => { setF(fn); setDirty(true); };
  const set = <K extends keyof KhachSanForm>(k: K, v: KhachSanForm[K]) => doi((x) => ({ ...x, [k]: v }));
  // Sửa ô nào thì xoá lỗi của ô đó (không giữ lỗi cũ khi người dùng đã sửa)
  const sachLoi = (...khoa: string[]) => setLoi((l) => { const n = { ...l }; khoa.forEach((k) => delete n[k]); return n; });
  const dangTaiDelta = (d: 1 | -1) => setDangTai((n) => n + d);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (guiRef.current || busy || dangTai > 0) return;
    setLoiChung(null);
    const kt = kiemKhachSan(f);
    if (kt.loi) { setLoi(kt.loi); cuonToiLoi(); return; }
    xd.xoa();
    guiRef.current = true;
    setBusy(true);
    setLoi({});
    const r = await ghi(() => (sua ? khachSanApi.update(sua.id, kt.req, sua.version) : khachSanApi.create(kt.req)));
    guiRef.current = false;
    setBusy(false);
    if (r.ok) return onSaved(r.value);
    if (xd.xuLy(r.error)) return;
    if (r.error.field) setLoi({ [r.error.field]: r.error.message }); else setLoiChung(r.error.message);
    cuonToiLoi();
  }

  const seBoMa = f.nguonOta === "khong_ket_noi" && f.maOta.trim() !== "";

  return (
    <>
    <Modal title={sua ? "Sửa Khách sạn" : "Thêm mới Khách sạn"} onClose={huy} busy={busy} rong={896}>
      <form onSubmit={submit} noValidate>
        {loiChung && <div className="admin-error-banner" role="alert">{loiChung}</div>}
        {xd.hop}
        <div className="cms-form-grid">
          <Field label="Tên khách sạn" htmlFor="ks-ten" error={loi.ten} batBuoc rong hint="Trùng tên (không phân biệt hoa thường) thì báo ngay tại ô này.">
            <input id="ks-ten" value={f.ten} maxLength={200} placeholder="VD: Kyoto Grand Hotel & Spa" onChange={(e) => { set("ten", e.target.value); sachLoi("ten"); }} />
          </Field>
          <Field label="Thành phố" htmlFor="ks-tp" error={loi.thanhPho} batBuoc>
            <select id="ks-tp" value={f.thanhPho} onChange={(e) => set("thanhPho", e.target.value)}>
              {THANH_PHO.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Hạng sao" htmlFor="ks-sao" error={loi.hangSao}>
            <select id="ks-sao" value={f.hangSao} onChange={(e) => set("hangSao", e.target.value)}>
              {[1, 2, 3, 4, 5].map((n) => <option key={n} value={String(n)}>{n} sao</option>)}
            </select>
          </Field>
          <Field label="Địa chỉ" htmlFor="ks-dc" error={loi.diaChi} rong>
            <input id="ks-dc" value={f.diaChi} maxLength={300} placeholder="Số nhà, phường, thành phố" onChange={(e) => set("diaChi", e.target.value)} />
          </Field>

          <div className="cms-lines-form cms-span2">
            <div className="cms-lines-head">
              <p>Loại phòng &amp; Giá *</p>
              <button type="button" className="admin-btn-ghost" onClick={() => { doi((x) => ({ ...x, phongs: [...x.phongs, phongMoi()] })); sachLoi("phongs"); }}>+ Thêm loại phòng</button>
            </div>
            {f.phongs.length === 0 && <EmptyBox text="Chưa có loại phòng — phải có ít nhất một dòng mới lưu được." loi={!!loi.phongs} />}
            {f.phongs.length > 0 && (
              <div className="cms-line-cols" aria-hidden="true"><span>Tên loại phòng</span><span className="so">Sức chứa</span><span className="gia">Giá/đêm (đ)</span><span className="x" /></div>
            )}
            {f.phongs.map((p, i) => (
              <div key={p.k} className="cms-line-block">
                <div className="cms-line-edit">
                  <label className="cms-mini"><span>Tên loại phòng</span><input aria-label={`Tên loại phòng ${i + 1}`} placeholder="Tên loại phòng" value={p.ten} maxLength={200} aria-invalid={!!loiPhong(loi, i, "ten")}
                    onChange={(e) => { doi((x) => ({ ...x, phongs: x.phongs.map((q) => (q.k === p.k ? { ...q, ten: e.target.value } : q)) })); sachLoi(`phongs[${i}].ten`); }} /></label>
                  <label className="cms-mini so"><span>Sức chứa (người)</span><input inputMode="numeric" aria-label={`Sức chứa loại phòng ${i + 1}`} placeholder="Sức chứa" value={p.sucChua} aria-invalid={!!loiPhong(loi, i, "sucChua")}
                    onChange={(e) => { doi((x) => ({ ...x, phongs: x.phongs.map((q) => (q.k === p.k ? { ...q, sucChua: e.target.value } : q)) })); sachLoi(`phongs[${i}].sucChua`); }} /></label>
                  <label className="cms-mini gia"><span>Giá/đêm (đ)</span><input inputMode="numeric" aria-label={`Giá mỗi đêm loại phòng ${i + 1}`} placeholder="Giá/đêm (đ)" value={p.giaDem} aria-invalid={!!loiPhong(loi, i, "giaDem")}
                    onChange={(e) => { doi((x) => ({ ...x, phongs: x.phongs.map((q) => (q.k === p.k ? { ...q, giaDem: e.target.value } : q)) })); sachLoi(`phongs[${i}].giaDem`); }} /></label>
                  <button type="button" className="admin-btn-ghost admin-btn-danger" aria-label={`Gỡ loại phòng ${p.ten || i + 1}`}
                    onClick={() => doi((x) => ({ ...x, phongs: x.phongs.filter((q) => q.k !== p.k) }))}>✕</button>
                </div>
                {(loiPhong(loi, i, "ten") || loiPhong(loi, i, "sucChua") || loiPhong(loi, i, "giaDem") || loi[`phongs[${i}].id`]) && (
                  <span className="err-msg" role="alert">{loiPhong(loi, i, "ten") ?? loiPhong(loi, i, "sucChua") ?? loiPhong(loi, i, "giaDem") ?? loi[`phongs[${i}].id`]}</span>
                )}
              </div>
            ))}
            {loi.phongs && f.phongs.length > 0 && <span className="err-msg" role="alert">{loi.phongs}</span>}
            <span className="cms-hint">Sức chứa 1–20 người. Giá theo đêm, đơn vị đồng — gõ số liền (3200000) hay có dấu chấm (3.200.000) đều được.</span>
          </div>

          <Field label="Phụ phí trẻ em (VNĐ)" htmlFor="ks-pptre" error={loi.phuPhiTreEm}>
            <input id="ks-pptre" inputMode="numeric" value={f.phuPhiTreEm} onChange={(e) => { set("phuPhiTreEm", e.target.value); sachLoi("phuPhiTreEm"); }} />
          </Field>
          <Field label="Phụ thu phòng đơn (VNĐ)" htmlFor="ks-ppdon" error={loi.phuThuPhongDon}>
            <input id="ks-ppdon" inputMode="numeric" value={f.phuThuPhongDon} onChange={(e) => { set("phuThuPhongDon", e.target.value); sachLoi("phuThuPhongDon"); }} />
          </Field>
          <Field label="Nhà cung cấp OTA" htmlFor="ks-ota" error={loi.nguonOta}>
            <select id="ks-ota" value={f.nguonOta} onChange={(e) => { set("nguonOta", e.target.value as NguonOta); sachLoi("maOta"); }}>
              {NGUON_OTA.map((o) => <option key={o.v} value={o.v}>{o.nhan}</option>)}
            </select>
          </Field>
          <Field label="Mã OTA" htmlFor="ks-maota" error={loi.maOta} hint={seBoMa ? "Nguồn đang là Không kết nối — mã này sẽ không được lưu." : "Bắt buộc khi đã chọn nguồn OTA. Chỉ là ghi chú — vòng này không gọi API."}>
            <input id="ks-maota" value={f.maOta} maxLength={100} placeholder="VD: KGH-12345" onChange={(e) => { set("maOta", e.target.value); sachLoi("maOta"); }} />
          </Field>

          <OUpload
            id="ks-bia" nhan="Hình ảnh bìa (1 ảnh)" chu="Upload ảnh bìa" urls={f.bia ? [f.bia] : []}
            onDoi={(u) => set("bia", u[0] ?? null)} onDangTai={dangTaiDelta}
          />
          <OUpload
            id="ks-anh" nhan="Hình ảnh chi tiết (nhiều ảnh)" chu="Upload nhiều ảnh" nhieu urls={f.anh}
            onDoi={(u) => set("anh", u)} onDangTai={dangTaiDelta}
          />

          <Field label="Mô tả" htmlFor="ks-mota" error={loi.moTa} rong>
            <textarea id="ks-mota" value={f.moTa} maxLength={2000} placeholder="Mô tả khách sạn…" onChange={(e) => set("moTa", e.target.value)} />
          </Field>
          <div className="admin-field cms-span2">
            <CongTac id="ks-tt" checked={f.trangThai === "hoat_dong"} onChange={(b) => set("trangThai", (b ? "hoat_dong" : "ngung") as TrangThaiChung)} />
          </div>
        </div>
        <ModalActions onCancel={huy} busy={busy || dangTai > 0} />
      </form>
    </Modal>
    {hop}
    </>
  );
}
