import { Fragment, useEffect, useRef, useState } from "react";
import { cauHinhApi, V2AuthError, V2Error, type CauHinh } from "../../services/adminV2Api";
import { CrumbList, EmptyBox, Field, PageHead, Skeleton, useChanRoi, useChipKetQua, useDangNhapLai, useGhi, useXungDot } from "./cmsUi";

// S35 — Cấu hình Đại lý (vòng 24, AC-110): 7 tab, MỘT nút "Lưu cấu hình". Ô số giữ dạng chuỗi tới lúc Lưu để gõ dở không bị ép số.
const TAB = ["Chiết khấu Đại lý", "Giữ chỗ", "Huỷ tour", "Khởi hành", "Thanh toán", "Hoàn tiền", "Vận hành khác"] as const;
const NHOM = ["chietKhau", "giuCho", "huyTour", "khoiHanh", "thanhToan", "hoanTien", "vanHanh"] as const;
type Nhom = (typeof NHOM)[number];
type Dong = Record<string, unknown>;
type ChoTat = Record<string, string>;

const o = (v: string, nhan: string) => ({ v, nhan });
const CHON: Record<string, { v: string; nhan: string }[]> = {
  "chietKhau.phamVi": [o("ve", "Chỉ giá vé tour"), o("toan_bo", "Toàn bộ đơn hàng"), o("ve_dich_vu", "Giá vé + dịch vụ đủ điều kiện")],
  "chietKhau.thoiDiemChot": [o("tao", "Khi tạo booking"), o("thanh_toan", "Khi thanh toán")],
  "giuCho.khiHetHan": [o("tu_huy", "Tự động huỷ booking"), o("thong_bao", "Chỉ gửi thông báo")],
  "thanhToan.phuongThuc": [o("ck_the", "Chuyển khoản và thẻ tín dụng"), o("chi_ck", "Chỉ chuyển khoản")],
  "hoanTien.phuongThuc": [o("goc", "Theo phương thức thanh toán gốc"), o("chuyen_khoan", "Chuyển khoản ngân hàng")],
  "hoanTien.capDuyet": [o("admin", "Quản trị viên"), o("ke_toan", "Kế toán trưởng")],
  "vanHanh.donVi": [o("truoc_khoi_hanh", "Ngày trước khởi hành"), o("sau_dat", "Ngày sau khi đặt")],
};
type Truong = { k: string; nhan: string; kieu: "so" | "chon" | "bat"; hint?: string; chuThich?: string; nhom?: string };
const NOI_DUNG: { tieuDe: string; mo: string; truong: Truong[]; ghiChu?: string }[] = [
  { tieuDe: "Cấu hình chiết khấu Đại lý", mo: "Thiết lập mức mặc định theo phân hạng. Có thể ghi đè riêng tại hồ sơ từng đại lý.", truong: [
    { k: "chienLuoc", nhan: "Đại lý chiến lược (%)", kieu: "so", hint: "Từ 100 booking/năm" }, { k: "tieuChuan", nhan: "Đại lý tiêu chuẩn (%)", kieu: "so", hint: "Đang hoạt động" },
    { k: "ctv", nhan: "Cộng tác viên (%)", kieu: "so", hint: "Thanh toán ngay" },
    { k: "choPhepRieng", nhan: "Cho phép thiết lập tỷ lệ riêng theo từng đại lý", kieu: "bat", hint: "Tỷ lệ riêng được ưu tiên hơn mức theo phân hạng và được lưu tại thời điểm tạo booking." },
    { k: "phamVi", nhan: "Giá trị được chiết khấu", kieu: "chon", nhom: "Phạm vi áp dụng chiết khấu" }, { k: "thoiDiemChot", nhan: "Thời điểm chốt tỷ lệ", kieu: "chon" } ] },
  { tieuDe: "Chính sách giữ chỗ", mo: "Áp dụng cho booking ở trạng thái Đang giữ chỗ.", truong: [
    { k: "soNgayToiDa", nhan: "Thời gian giữ chỗ tối đa (ngày)", kieu: "so" }, { k: "soKhachToiDa", nhan: "Số khách tối đa mỗi lần giữ", kieu: "so" },
    { k: "truocKhoiHanhToiThieu", nhan: "Chỉ cho giữ trước ngày khởi hành tối thiểu", kieu: "so" }, { k: "khiHetHan", nhan: "Khi hết hạn giữ chỗ", kieu: "chon" },
    { k: "canhBao24h", nhan: "Gửi cảnh báo trước khi hết hạn 24 giờ", kieu: "bat" } ],
    ghiChu: "Vòng này chỉ lưu cách xử lý khi hết hạn và cảnh báo — chưa có tiến trình tự động huỷ / gửi thông báo." },
  { tieuDe: "Biểu phí huỷ tour", mo: "Phí huỷ được tính theo số ngày còn lại trước ngày khởi hành.", truong: [
    { k: "truoc30", nhan: "Trước 30 ngày", kieu: "so", chuThich: "% giá trị booking — còn từ 30 ngày trở lên" }, { k: "tu15Den29", nhan: "Từ 15–29 ngày", kieu: "so", chuThich: "% giá trị booking" },
    { k: "tu7Den14", nhan: "Từ 7–14 ngày", kieu: "so", chuThich: "% giá trị booking" }, { k: "duoi7", nhan: "Dưới 7 ngày", kieu: "so", chuThich: "% giá trị booking — gồm cả đã quá ngày khởi hành" } ] },
  { tieuDe: "Điều kiện khởi hành", mo: "Theo dõi số khách tối thiểu trên cùng Tour và ngày khởi hành.", truong: [
    { k: "soKhachToiThieu", nhan: "Số khách tối thiểu", kieu: "so" }, { k: "chotTruoc", nhan: "Chốt điều kiện trước khởi hành (ngày)", kieu: "so" },
    { k: "canhBaoChuaDu", nhan: "Gửi cảnh báo khi tour chưa đủ khách", kieu: "bat", hint: "Hiện dấu ⚠ ở danh sách Booking." }, { k: "tuHuy", nhan: "Tự động huỷ khi không đủ điều kiện", kieu: "bat" } ],
    ghiChu: "Công tắc tự động huỷ chỉ được lưu — vòng này chưa có tiến trình chạy nền." },
  { tieuDe: "Cấu hình thanh toán", mo: "Thiết lập hạn thanh toán, công nợ và lãi chậm trả cho đại lý.", truong: [
    { k: "hanTruocKhoiHanh", nhan: "Hạn thanh toán trước khởi hành (ngày)", kieu: "so" }, { k: "canNgayDuoi", nhan: "Booking cận ngày được nhập hạn thủ công khi dưới (ngày)", kieu: "so" },
    { k: "laiCham", nhan: "Lãi chậm thanh toán (%/tháng)", kieu: "so", hint: "Chỉ lưu — chưa tính lãi." }, { k: "phuongThuc", nhan: "Phương thức cho phép", kieu: "chon" } ] },
  { tieuDe: "Cấu hình hoàn tiền", mo: "Quy định thời gian xử lý và kênh hoàn trả sau khi duyệt.", truong: [
    { k: "soNgayXuLy", nhan: "Thời gian xử lý tối đa (ngày làm việc)", kieu: "so" }, { k: "phiXuLy", nhan: "Phí xử lý hoàn tiền (VNĐ)", kieu: "so" },
    { k: "phuongThuc", nhan: "Phương thức hoàn mặc định", kieu: "chon" }, { k: "capDuyet", nhan: "Cấp duyệt", kieu: "chon" } ],
    ghiChu: "Tab này chỉ lưu — chưa có quy trình hoàn tiền và cấp duyệt." },
  { tieuDe: "Cấu hình vận hành khác", mo: "Các mốc dữ liệu và thông báo trong quá trình xử lý booking.", truong: [
    { k: "hanBoSungNgaySinh", nhan: "Hạn đại lý bổ sung ngày sinh khách", kieu: "so" }, { k: "donVi", nhan: "Đơn vị thời gian", kieu: "chon" },
    { k: "emailXacNhan", nhan: "Gửi email khi booking được xác nhận", kieu: "bat", hint: "Chỉ lưu — chưa gửi email." },
    { k: "ghiNhatKy", nhan: "Ghi nhật ký khi sửa giá trị đơn hàng", kieu: "bat" }, { k: "lyDoDoiCk", nhan: "Yêu cầu lý do khi thay đổi chiết khấu", kieu: "bat" } ] },
];

// Số → chuỗi để gõ; chuỗi → số lúc Lưu (rỗng hoặc không phải số → null để server báo "Nhập …" đúng ô)
function sangForm(c: CauHinh): Record<Nhom, Dong> {
  const out = {} as Record<Nhom, Dong>;
  for (const n of NHOM) {
    const d: Dong = {};
    for (const [k, v] of Object.entries(c[n] as unknown as Dong)) d[k] = typeof v === "number" ? String(v) : v;
    out[n] = d;
  }
  return out;
}
function sangReq(f: Record<Nhom, Dong>): CauHinh {
  const out: Record<string, Dong> = {};
  NHOM.forEach((n, i) => {
    const d: Dong = { ...f[n] };
    for (const t of NOI_DUNG[i].truong) if (t.kieu === "so") {
      const v = String(d[t.k] ?? "").trim().replace(",", ".");
      d[t.k] = v === "" || Number.isNaN(Number(v)) ? null : Number(v);
    }
    out[n] = d;
  });
  return out as unknown as CauHinh;
}

// Ô số: trống / không phải số / âm → báo ngay ở đúng ô (server cũng kiểm, đây là lớp để người dùng khỏi phải đoán)
function kiemSo(f: Record<Nhom, Dong>): Record<string, string> {
  const loi: Record<string, string> = {};
  NHOM.forEach((n, i) => {
    for (const t of NOI_DUNG[i].truong) if (t.kieu === "so") {
      const v = String(f[n][t.k] ?? "").trim().replace(",", ".");
      if (v === "") loi[`${n}.${t.k}`] = "Nhập một số";
      else if (Number.isNaN(Number(v))) loi[`${n}.${t.k}`] = "Phải là số (không nhập chữ)";
      else if (Number(v) < 0) loi[`${n}.${t.k}`] = "Không được âm";
    }
  });
  return loi;
}

export default function CauHinhDaiLyPage() {
  const ghi = useGhi();
  const dangNhapLai = useDangNhapLai();
  const { chip, bao } = useChipKetQua();
  const guiRef = useRef(false);
  const [tai, setTai] = useState<{ kind: "loading" } | { kind: "error"; message: string } | { kind: "ready" }>({ kind: "loading" });
  const [lan, setLan] = useState(0);
  const [f, setF] = useState<Record<Nhom, Dong> | null>(null);
  const [version, setVersion] = useState(-1);
  const [tab, setTab] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<ChoTat>({});
  const [loiChung, setLoiChung] = useState<string | null>(null);
  const { hop } = useChanRoi({ dirty, dangGuiRef: guiRef, onBo: () => undefined });
  const taiBanMoi = async (): Promise<string | null> => {
    try { const r = await cauHinhApi.get(); setF(sangForm(r.cauHinh)); setVersion(r.version); setDirty(false); setLoi({}); return null; }
    catch (e) { return e instanceof V2Error ? e.message : "Không tải được dữ liệu, vui lòng thử lại"; }
  };
  const xd = useXungDot(taiBanMoi);

  useEffect(() => {
    let boQua = false;
    setTai({ kind: "loading" });
    cauHinhApi.get().then(
      (r) => { if (boQua) return; setF(sangForm(r.cauHinh)); setVersion(r.version); setTai({ kind: "ready" }); },
      (e) => { if (boQua) return; if (e instanceof V2AuthError) return dangNhapLai(); setTai({ kind: "error", message: e instanceof V2Error ? e.message : "Không tải được dữ liệu, vui lòng thử lại" }); },
    );
    return () => { boQua = true; };
  }, [lan, dangNhapLai]);

  const set = (nhom: Nhom, k: string, v: unknown) => { setF((x) => (x ? { ...x, [nhom]: { ...x[nhom], [k]: v } } : x)); setDirty(true); setLoi((l) => { const n = { ...l }; delete n[`${nhom}.${k}`]; return n; }); };
  const tabLoi = new Set(Object.keys(loi).map((k) => NHOM.indexOf(k.split(".")[0] as Nhom)).filter((i) => i >= 0));

  async function luu() {
    if (guiRef.current || busy || !f) return;
    setLoiChung(null);
    const loiSo = kiemSo(f);
    if (Object.keys(loiSo).length) {
      setLoi(loiSo);
      const dau = Object.keys(loiSo)[0].split(".")[0] as Nhom;
      setTab(Math.max(0, NHOM.indexOf(dau)));
      return;
    }
    xd.xoa();
    guiRef.current = true; setBusy(true); setLoi({});
    const r = await ghi(() => cauHinhApi.save(sangReq(f), version));
    guiRef.current = false; setBusy(false);
    if (r.ok) { setF(sangForm(r.value.cauHinh)); setVersion(r.value.version); setDirty(false); bao("luu"); return; }
    if (xd.xuLy(r.error)) return;
    // Bean Validation trả khoá có tiền tố "cauHinh." (body bọc trong `cauHinh`) — bỏ đi để khớp ô; khoá lạ thì hiện ở đầu trang, không im lặng
    const khoa = r.error.field?.replace(/^cauHinh\./, "") ?? null;
    const i = khoa ? NHOM.indexOf(khoa.split(".")[0] as Nhom) : -1;
    if (khoa && i >= 0) { setLoi({ [khoa]: r.error.message }); setTab(i); } else setLoiChung(r.error.message);
  }

  return (
    <>
      <CrumbList muc="Cấu hình Đại lý" />
      <PageHead
        chip={chip}
        title="Cấu hình hệ thống"
        sub="Quản lý chính sách áp dụng cho đại lý và quy trình booking"
        action={<button type="button" className="admin-btn-primary" disabled={busy || tai.kind !== "ready"} onClick={() => void luu()}>{busy ? "Đang lưu…" : "Lưu cấu hình"}</button>}
      />
      {tai.kind === "loading" && <Skeleton />}
      {tai.kind === "error" && <EmptyBox text={tai.message} loi actionLabel="Thử lại" onAction={() => setLan((x) => x + 1)} />}
      {tai.kind === "ready" && f && (
        <>
          {loiChung && <div className="admin-error-banner" role="alert">{loiChung}</div>}
          {xd.hop}
          <div className="cms-ch">
            <div className="cms-ch-tabs" role="tablist" aria-label="Nhóm cấu hình" aria-orientation="vertical">
              {TAB.map((t, i) => (
                <button key={t} type="button" role="tab" id={`ch-tab-${i}`} aria-selected={tab === i} aria-controls="ch-panel" aria-current={tab === i ? "step" : undefined}
                  className={tabLoi.has(i) ? "err" : undefined} onClick={() => setTab(i)}>
                  <span className="n">{i + 1}</span>{t}{tabLoi.has(i) && <span aria-label="có lỗi"> ⚠</span>}
                </button>
              ))}
            </div>
            <section className="cms-card" id="ch-panel" role="tabpanel" aria-labelledby={`ch-tab-${tab}`}>
              <h2 className="cms-card-title">{NOI_DUNG[tab].tieuDe}</h2>
              <p className="cms-hint">{NOI_DUNG[tab].mo}</p>
              <div className={`cms-form-grid${tab === 0 ? " cms-ch-ck" : ""}`}>
                {NOI_DUNG[tab].truong.map((t) => {
                  const nhom = NHOM[tab];
                  const id = `ch-${nhom}-${t.k}`;
                  const v = f[nhom][t.k];
                  const e = loi[`${nhom}.${t.k}`];
                  const tieuDeNhom = t.nhom ? <h3 className="cms-ch-nhom cms-span2">{t.nhom}</h3> : null;
                  if (t.kieu === "bat") {
                    return (
                      <div key={t.k} className="cms-span2 cms-switch-box">
                        <label className="cms-switch" htmlFor={id}>
                          <input id={id} type="checkbox" role="switch" checked={!!v} onChange={(x) => set(nhom, t.k, x.target.checked)} />
                          <span className="cms-switch-track" aria-hidden="true" /><span>{t.nhan}</span>
                        </label>
                        {t.hint && <p className="cms-hint">{t.hint}</p>}
                      </div>
                    );
                  }
                  return (
                    <Fragment key={t.k}>
                      {tieuDeNhom}
                      <Field label={t.nhan} htmlFor={id} error={e} hint={t.hint ?? t.chuThich}>
                        {t.kieu === "chon"
                          ? <select id={id} value={String(v)} onChange={(x) => set(nhom, t.k, x.target.value)}>{CHON[`${nhom}.${t.k}`].map((c) => <option key={c.v} value={c.v}>{c.nhan}</option>)}</select>
                          : <input id={id} inputMode="decimal" aria-invalid={e ? true : undefined} value={String(v ?? "")} onChange={(x) => set(nhom, t.k, x.target.value)} />}
                      </Field>
                    </Fragment>
                  );
                })}
              </div>
              {NOI_DUNG[tab].ghiChu && <p className="cms-hint">{NOI_DUNG[tab].ghiChu}</p>}
              <div className="cms-modal-actions cms-ch-luu"><button type="button" className="admin-btn-primary" disabled={busy} onClick={() => void luu()}>{busy ? "Đang lưu…" : "Lưu cấu hình"}</button></div>
            </section>
          </div>
        </>
      )}
      {hop}
    </>
  );
}

