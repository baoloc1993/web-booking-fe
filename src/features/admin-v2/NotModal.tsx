import { useEffect, useRef, useState } from "react";
import { xeApi, type Not, type NotReq, type Thu, type TrangThaiChung, type Xe } from "../../services/adminV2Api";
import { Field, Modal, ModalActions, useGhi, useChanRoi } from "./cmsUi";
import { GIO_RE, THU } from "./tuyenLogic";

// Modal thêm/sửa Nốt xuất phát (S21 tab 2, vòng 16, AC-67). Nốt sống trong Tuyến nên `luu` do trang cha cấp
// (gọi API con của đúng tuyến) — modal chỉ lo nhập liệu, kiểm phía client và hiện lỗi đúng ô.
export default function NotModal({ sua, tenGoiY, luu, onClose, onSaved }: {
  sua: Not | null;
  tenGoiY: string;
  luu: (req: NotReq) => Promise<Not>;
  onClose: () => void;
  onSaved: (n: Not) => void;
}) {
  const ghi = useGhi();
  const guiRef = useRef(false); // khoá ĐỒNG BỘ — bấm Lưu dồn chỉ tạo một nốt
  const [dirty, setDirty] = useState(false);
  const { roi: huy, hop } = useChanRoi({ dirty, dangGuiRef: guiRef, onBo: onClose });

  const [dsXe, setDsXe] = useState<Xe[] | null>(null);
  const [loiTai, setLoiTai] = useState(false);
  const [ten, setTen] = useState(sua?.ten ?? tenGoiY);
  const [gio, setGio] = useState(sua?.gioXuatPhat ?? "");
  const [xeId, setXeId] = useState(sua?.xeId ?? "");
  const [thu, setThu] = useState<Thu[]>(sua?.cacThu ?? []);
  const [trangThai, setTrangThai] = useState<TrangThaiChung>(sua?.trangThai ?? "hoat_dong");
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [loiChung, setLoiChung] = useState<string | null>(null);

  useEffect(() => {
    let h = false;
    xeApi.list().then(
      (x) => { if (!h) setDsXe(x); },
      () => { if (!h) setLoiTai(true); },
    );
    return () => { h = true; };
  }, []);

  // Chỉ xe Đang chạy được chọn mới; xe đang gán cho nốt này (dù đã bảo trì) vẫn hiện để sửa các field khác.
  const xeChon = (dsXe ?? []).filter((x) => x.trangThai === "dang_chay" || x.id === sua?.xeId);

  const bat = (t: Thu) => { setThu((cu) => (cu.includes(t) ? cu.filter((x) => x !== t) : [...cu, t])); setDirty(true); setLoi((l) => ({ ...l, cacThu: "" })); };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (guiRef.current || busy) return;
    setLoiChung(null);
    const l: Record<string, string> = {};
    if (!ten.trim()) l.ten = "Tên nốt là bắt buộc";
    if (!gio) l.gioXuatPhat = "Giờ xuất phát là bắt buộc";
    else if (!GIO_RE.test(gio)) l.gioXuatPhat = "Giờ phải theo dạng HH:MM (00:00 đến 23:59)";
    if (!xeId) l.xeId = "Chọn xe áp dụng";
    if (thu.length === 0) l.cacThu = "Chọn ít nhất một ngày chạy";
    if (Object.keys(l).length) { setLoi(l); return; }

    guiRef.current = true;
    setBusy(true);
    setLoi({});
    const req: NotReq = { ten: ten.trim(), gioXuatPhat: gio, xeId, cacThu: THU.map((t) => t.v).filter((v) => thu.includes(v)), trangThai };
    const r = await ghi(() => luu(req));
    guiRef.current = false;
    setBusy(false);
    if (r.ok) return onSaved(r.value);
    if (r.error.field) setLoi({ [r.error.field]: r.error.message }); else setLoiChung(r.error.message);
  }

  return (
    <>
    <Modal title={sua ? "Sửa nốt xuất phát" : "Thêm nốt xuất phát"} onClose={huy} busy={busy}>
      <form onSubmit={submit} onChange={() => { setDirty(true); }} noValidate>
        {loiChung && <div className="admin-error-banner" role="alert">{loiChung}</div>}
        {loiTai && <div className="admin-error-banner" role="alert">Không tải được danh sách xe, vui lòng đóng và thử lại</div>}
        <div className="cms-pair">
          <Field label="Tên nốt *" htmlFor="not-ten" error={loi.ten} hint="Không trùng tên nốt khác trong cùng tuyến">
            <input id="not-ten" value={ten} maxLength={200} onChange={(e) => { setTen(e.target.value); setLoi((l) => ({ ...l, ten: "" })); }} />
          </Field>
          <Field label="Giờ xuất phát *" htmlFor="not-gio" error={loi.gioXuatPhat}>
            <input id="not-gio" type="time" value={gio} onChange={(e) => { setGio(e.target.value); setLoi((l) => ({ ...l, gioXuatPhat: "" })); }} />
          </Field>
        </div>
        <Field label="Xe áp dụng *" htmlFor="not-xe" error={loi.xeId} hint="Một xe không chạy hai nơi cùng giờ và cùng thứ — kiểm qua mọi tuyến">
          <select id="not-xe" value={xeId} onChange={(e) => { setXeId(e.target.value); setLoi((l) => ({ ...l, xeId: "" })); }} disabled={!dsXe}>
            <option value="">{dsXe ? "Chọn xe…" : "Đang tải…"}</option>
            {xeChon.map((x) => (
              <option key={x.id} value={x.id}>
                {x.bienKiemSoat} — {x.loaiXeTen} {x.soGhe}ch{x.trangThai === "bao_tri" ? " (bảo trì)" : ""}
              </option>
            ))}
          </select>
        </Field>
        <div className={`admin-field${loi.cacThu ? " has-error" : ""}`}>
          <span className="cms-label" id="not-thu-lb">Ngày chạy trong tuần *</span>
          <div className="cms-thu-chon" role="group" aria-labelledby="not-thu-lb">
            {THU.map((t) => (
              <button key={t.v} type="button" className="cms-thu-btn" aria-pressed={thu.includes(t.v)} onClick={() => bat(t.v)}>{t.nhan}</button>
            ))}
          </div>
          {loi.cacThu && <span className="err-msg" role="alert">{loi.cacThu}</span>}
        </div>
        <Field label="Trạng thái" htmlFor="not-tt">
          <select id="not-tt" value={trangThai} onChange={(e) => setTrangThai(e.target.value as TrangThaiChung)}>
            <option value="hoat_dong">Hoạt động</option>
            <option value="ngung">Ngừng hoạt động</option>
          </select>
        </Field>
        <p className="cms-hint">Ghế trống = số ghế của xe đã chọn (chưa có đặt chỗ nên chưa trừ ai).</p>
        <ModalActions onCancel={huy} busy={busy} />
      </form>
    </Modal>
    {hop}
    </>
  );
}
