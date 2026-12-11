import { useEffect, useRef, useState } from "react";
import { diemApi, type Diem, type LoaiDiem, type TrangThaiChung } from "../../services/adminV2Api";
import { Field, Modal, ModalActions, useGhi, useBanMoi, useXungDot, useChanRoi } from "./cmsUi";
import { gopDanhSach, QUOC_GIA_THIET_KE, THANH_PHO_THIET_KE } from "./diemUi";
import { BanDo, ChonCoKhac, useTreHoan } from "./diemThanhPhan";
import OUpload from "./uploadUi";
import "./cms22-diem-kho.css";

// Nhãn theo bản thiết kế vòng 22 (bộ lọc + ô chọn "Loại điểm").
export const LOAI_DIEM: { value: LoaiDiem; nhan: string }[] = [
  { value: "don_tra", nhan: "Điểm đón/trả" },
  { value: "tham_quan", nhan: "Điểm thăm quan" },
  { value: "nghi", nhan: "Điểm nghỉ" },
  { value: "an_uong", nhan: "Điểm ăn uống" },
  { value: "trung_chuyen", nhan: "Điểm trung chuyển" },
  { value: "chung", nhan: "Điểm (chung)" },
];

export const loaiDiemNhan = (v: string) => LOAI_DIEM.find((l) => l.value === v)?.nhan ?? v;

const fmt = new Intl.NumberFormat("vi-VN");
export function khoangGia(d: Diem): string {
  if (d.loaiDiem !== "tham_quan" || d.giaTu == null || d.giaDen == null) return "—";
  if (d.giaTu === 0 && d.giaDen === 0) return "Miễn phí";
  return `${fmt.format(d.giaTu)} – ${fmt.format(d.giaDen)}đ`;
}

// Ô số thập phân nhập tay: chấp nhận dấu phẩy (bàn phím tiếng Việt). Trống → null; sai → NaN.
function soThuc(s: string): number | null {
  const t = s.trim().replace(",", ".");
  if (t === "") return null;
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}

// Giá tiền (đồng): người Việt gõ "300.000" hoặc "300,000" với nghĩa ba trăm nghìn — dấu chấm/phẩy là
// dấu phân cách hàng nghìn, KHÔNG phải thập phân (dogfood vai newbie: "300.000" từng bị lưu thành 300).
// Bỏ dấu phân cách rồi chỉ nhận chữ số; trống → null; sai → NaN.
export function soGia(s: string): number | null {
  const t = s.trim().replace(/[.,\s]/g, "");
  if (t === "") return null;
  return /^\d+$/.test(t) ? Number(t) : NaN;
}

const chuoi = (n: number | null | undefined) => (n == null ? "" : String(n));

// Form thêm/sửa Điểm (S14 + S15, vòng 14, AC-58) — dùng chung cho danh sách và màn chi tiết.
export default function DiemForm(props: { sua: Diem | null; onClose: () => void; onSaved: (d: Diem) => void }) {
  const { ban, lan, taiBanMoi } = useBanMoi(props.sua, diemApi.get);
  return <DiemFormInner key={lan} {...props} sua={ban} onTaiBanMoi={taiBanMoi} />;
}

function DiemFormInner({ sua, onClose, onSaved, onTaiBanMoi }: { sua: Diem | null; onClose: () => void; onSaved: (d: Diem) => void; onTaiBanMoi: () => Promise<string | null> }) {
  const ghi = useGhi();
  const guiRef = useRef(false); // khoá ĐỒNG BỘ: busy (state) chậm một nhịp nên bấm dồn vẫn lọt
  const [dirty, setDirty] = useState(false);
  const { roi: huy, hop } = useChanRoi({ dirty, dangGuiRef: guiRef, onBo: onClose });
  const xd = useXungDot(onTaiBanMoi);
  const [ten, setTen] = useState(sua?.ten ?? "");
  const [loai, setLoai] = useState<LoaiDiem>(sua?.loaiDiem ?? "don_tra");
  const [quocGia, setQuocGia] = useState(sua?.quocGia ?? QUOC_GIA_THIET_KE[0]);
  const [thanhPho, setThanhPho] = useState(sua?.thanhPho ?? "");
  const [diaChi, setDiaChi] = useState(sua?.diaChi ?? "");
  const [viDo, setViDo] = useState(chuoi(sua?.viDo));
  const [kinhDo, setKinhDo] = useState(chuoi(sua?.kinhDo));
  const [moTa, setMoTa] = useState(sua?.moTa ?? "");
  const [giaTu, setGiaTu] = useState(chuoi(sua?.giaTu));
  const [giaDen, setGiaDen] = useState(chuoi(sua?.giaDen));
  const [bia, setBia] = useState<string | null>(sua?.anhBiaUrl ?? null);
  const [anh, setAnh] = useState<string[]>(sua?.anh ?? []);
  const [trangThai, setTrangThai] = useState<TrangThaiChung>(sua?.trangThai ?? "hoat_dong");
  const [busy, setBusy] = useState(false);
  const [dangTai, setDangTai] = useState(0);
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [loiChung, setLoiChung] = useState<string | null>(null);
  // Danh sách quốc gia / thành phố cho ô chọn: mẫu của thiết kế ∪ giá trị của bản ghi đang sửa ∪ mọi giá trị có trong dữ liệu.
  const [duLieu, setDuLieu] = useState<Diem[]>([]);
  useEffect(() => {
    let huy = false;
    diemApi.list().then((ds) => { if (!huy) setDuLieu(ds); }, () => { /* danh sách gợi ý là phần thêm — lỗi thì chỉ dùng mẫu */ });
    return () => { huy = true; };
  }, []);
  const dsQuocGia = gopDanhSach(QUOC_GIA_THIET_KE, [sua?.quocGia], duLieu.map((d) => d.quocGia));
  const dsThanhPho = gopDanhSach(THANH_PHO_THIET_KE, [sua?.thanhPho], duLieu.map((d) => d.thanhPho));
  // Bản đồ nhúng chỉ nạp lại khi người nhập dừng gõ ~600ms (không nạp iframe mỗi phím).
  const [bdVi, bdKinh, bdDiaChi, bdTp, bdQg] = JSON.parse(useTreHoan(JSON.stringify([viDo, kinhDo, diaChi, thanhPho, quocGia]))) as string[];
  const doiAnh = () => setDirty(true); // kéo-thả và ✕ không phát `change` cho <form> (hợp đồng OUpload)
  const dangTaiDelta = (d: 1 | -1) => setDangTai((n) => n + d);

  const thamQuan = loai === "tham_quan";
  // Đổi khỏi Thăm quan khi đã gõ giá: báo trước là sẽ mất, để người nhập không bất ngờ.
  const seMatGia = !thamQuan && (giaTu.trim() !== "" || giaDen.trim() !== "");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (guiRef.current || busy || dangTai > 0) return;
    const l: Record<string, string> = {};
    if (!ten.trim()) l.ten = "Tên điểm là bắt buộc";
    if (!quocGia.trim()) l.quocGia = "Quốc gia là bắt buộc";
    if (!thanhPho.trim()) l.thanhPho = "Thành phố là bắt buộc";
    const vi = soThuc(viDo), kinh = soThuc(kinhDo);
    if (Number.isNaN(vi)) l.viDo = "Vĩ độ phải là số";
    else if (vi != null && (vi < -90 || vi > 90)) l.viDo = "Vĩ độ trong khoảng -90 đến 90";
    if (Number.isNaN(kinh)) l.kinhDo = "Kinh độ phải là số";
    else if (kinh != null && (kinh < -180 || kinh > 180)) l.kinhDo = "Kinh độ trong khoảng -180 đến 180";
    if (!l.viDo && !l.kinhDo && (vi == null) !== (kinh == null)) {
      l[vi == null ? "viDo" : "kinhDo"] = "Cần cả vĩ độ và kinh độ, hoặc để trống cả hai";
    }
    let gTu = null as number | null, gDen = null as number | null;
    if (thamQuan) {
      gTu = soGia(giaTu);
      gDen = soGia(giaDen);
      if (gTu == null || Number.isNaN(gTu) || gTu < 0) l.giaTu = "Điểm thăm quan cần nhập giá từ (số không âm)";
      if (gDen == null || Number.isNaN(gDen) || gDen < 0) l.giaDen = "Điểm thăm quan cần nhập giá đến (số không âm)";
      if (!l.giaTu && !l.giaDen && gTu! > gDen!) l.giaDen = "Giá đến phải lớn hơn hoặc bằng giá từ";
    }
    if (Object.keys(l).length) { setLoi(l); return; }

    xd.xoa();
    guiRef.current = true;
    setBusy(true);
    setLoi({});
    setLoiChung(null);
    const req = {
      ten, loaiDiem: loai, quocGia, thanhPho, diaChi, viDo: vi, kinhDo: kinh, moTa, anhBiaUrl: bia,
      giaTu: thamQuan ? gTu : null, giaDen: thamQuan ? gDen : null, trangThai, anh,
    };
    const r = await ghi(() => (sua ? diemApi.update(sua.id, req, sua.version) : diemApi.create(req)));
    guiRef.current = false;
    setBusy(false);
    if (r.ok) return onSaved(r.value);
    if (xd.xuLy(r.error)) return;
    if (r.error.field) setLoi({ [r.error.field]: r.error.message }); else setLoiChung(r.error.message);
  }

  return (
    <>
    <Modal title={sua ? "Sửa Điểm" : "Thêm mới Điểm"} onClose={huy} busy={busy}>
      <form onSubmit={submit} onChange={() => setDirty(true)} noValidate>
        {loiChung && <div className="admin-error-banner" role="alert">{loiChung}</div>}
        {xd.hop}
        {sua && <p className="cms-hint" style={{ marginTop: 0 }}>Mã điểm: <strong>{sua.ma}</strong> (tự sinh, không đổi)</p>}
        <div className="cms-form-grid">
          <Field label="Tên điểm" htmlFor="dm-ten" error={loi.ten} batBuoc>
            <input id="dm-ten" value={ten} onChange={(e) => setTen(e.target.value)} maxLength={200} placeholder="VD: Sân bay Kansai – Cửa số 4" />
          </Field>
          <Field label="Loại điểm" htmlFor="dm-loai" error={loi.loaiDiem} batBuoc
            hint={loai === "trung_chuyen" ? "Điểm trung chuyển chính là HUB — nơi đổi tuyến." : undefined}>
            <select id="dm-loai" value={loai} onChange={(e) => setLoai(e.target.value as LoaiDiem)}>
              {LOAI_DIEM.map((l) => <option key={l.value} value={l.value}>{l.nhan}</option>)}
            </select>
          </Field>
          <Field label="Quốc gia" htmlFor="dm-qg" error={loi.quocGia} batBuoc>
            <ChonCoKhac id="dm-qg" value={quocGia} options={dsQuocGia} onChange={setQuocGia} chonNhan="Chọn quốc gia" khacPlaceholder="Nhập tên quốc gia" />
          </Field>
          <Field label="Thành phố / Địa danh" htmlFor="dm-tp" error={loi.thanhPho} batBuoc hint={sua ? undefined : "Mã điểm tự sinh theo thành phố, vd OSK-001 — không gõ tay."}>
            <ChonCoKhac id="dm-tp" value={thanhPho} options={dsThanhPho} onChange={setThanhPho} chonNhan="Chọn thành phố" khacPlaceholder="Nhập tên thành phố / địa danh" />
          </Field>
          <Field label="Địa chỉ chi tiết" htmlFor="dm-dc" error={loi.diaChi} rong hint="Dùng để tự động lấy toạ độ bản đồ">
            <input id="dm-dc" value={diaChi} onChange={(e) => setDiaChi(e.target.value)} maxLength={300} placeholder="Số nhà, đường, quận…" />
          </Field>

          <div className="admin-field cms-span2">
            <span className="cms-upload-nhan" id="dm-bd-nhan">Toạ độ — Google Map</span>
            <BanDo viDo={bdVi} kinhDo={bdKinh} diaChi={bdDiaChi} thanhPho={bdTp} quocGia={bdQg} />
            <div className="cms-form-grid cms-toado">
              <Field label="Vĩ độ" htmlFor="dm-vi" error={loi.viDo}>
                <input id="dm-vi" inputMode="decimal" value={viDo} onChange={(e) => setViDo(e.target.value)} placeholder="VD: 34.6873" />
              </Field>
              <Field label="Kinh độ" htmlFor="dm-kinh" error={loi.kinhDo}>
                <input id="dm-kinh" inputMode="decimal" value={kinhDo} onChange={(e) => setKinhDo(e.target.value)} placeholder="VD: 135.5259" />
              </Field>
            </div>
            <span className="cms-hint">Nhập tay hoặc copy từ Google Maps — cả hai ô, hoặc để trống cả hai. Không nhập thì bản đồ theo địa chỉ.</span>
          </div>

          {thamQuan && (
            <>
              <Field label="Giá từ (đ)" htmlFor="dm-gtu" error={loi.giaTu} hint="Số tiền đồng, vd 300.000">
                <input id="dm-gtu" inputMode="decimal" value={giaTu} onChange={(e) => setGiaTu(e.target.value)} />
              </Field>
              <Field label="Giá đến (đ)" htmlFor="dm-gden" error={loi.giaDen} hint="Số tiền đồng, vd 300.000">
                <input id="dm-gden" inputMode="decimal" value={giaDen} onChange={(e) => setGiaDen(e.target.value)} />
              </Field>
            </>
          )}
          {seMatGia && <p className="cms-hint cms-span2" role="status">Loại điểm này không có khoảng giá — giá đã nhập sẽ bị xoá khi lưu.</p>}
          <Field label="Mô tả" htmlFor="dm-mota" error={loi.moTa} rong>
            <textarea id="dm-mota" value={moTa} onChange={(e) => setMoTa(e.target.value)} maxLength={2000} placeholder="Ghi chú vận hành, lưu ý khi tới điểm…" />
          </Field>

          <OUpload
            id="dm-bia" nhan="Hình ảnh bìa (1 ảnh)" chu="Upload ảnh bìa" urls={bia ? [bia] : []}
            onDoi={(u) => { setBia(u[0] ?? null); doiAnh(); }} onDangTai={dangTaiDelta}
          />
          <OUpload
            id="dm-anh" nhan="Hình ảnh chi tiết (nhiều ảnh)" chu="Upload nhiều ảnh" nhieu urls={anh}
            onDoi={(u) => { setAnh(u); doiAnh(); }} onDangTai={dangTaiDelta}
          />

          <Field label="Trạng thái" htmlFor="dm-tt" error={loi.trangThai} batBuoc>
            <select id="dm-tt" value={trangThai} onChange={(e) => setTrangThai(e.target.value as TrangThaiChung)}>
              <option value="hoat_dong">Hoạt động</option>
              <option value="ngung">Ngừng hoạt động</option>
            </select>
          </Field>
        </div>
        <ModalActions onCancel={huy} busy={busy || dangTai > 0} />
      </form>
    </Modal>
    {hop}
    </>
  );
}
