import type { CheDoGio, MocGio, Thu, Tour, TourReq, TrangThaiTour, Tuyen } from "../../services/adminV2Api";
import { GIO_RE, THU } from "./tuyenLogic";

// Logic thuần của Tour v2 wizard (vòng 17) — tách khỏi giao diện để test được.

export type MocForm = { gio: string; hoatDong: string; ghiChu: string };
export type ChangForm = {
  tuyenId: string; changId: string; tuyenTen: string; tenGoc: string; ngung: boolean;
  thu: Thu; tenOverride: string; anhBiaUrl: string; mocGios: MocForm[];
};
export type NoiDungForm = { tieuDe: string; moTa: string; noiDung: string };
export type AddonForm = { dichVuId: string; bangGiaId: string };
// Vòng 18: add-on lưu trú — khách sạn (khachSanId + phongId) HOẶC nhà hàng (nhaHangId + monIds). Bảng nối riêng, không lẫn với AddonForm.
export type LuuTruForm = { khachSanId?: string; phongId?: string; nhaHangId?: string; monIds?: string[] };
export type TourForm = {
  ten: string; diemXuatPhatId: string; diemThamGia: string; moTa: string;
  anhHanhTrinhUrl: string; anhBiaUrl: string; anhBannerUrl: string; linkYoutube: string;
  soNgay: string; soDem: string; tanSuat: string; cheDoGio: CheDoGio;
  gios: string[]; mocGioBatDau: string; buocNhayPhut: string;
  dichVuId: string; loaiXeId: string; bangGiaId: string; phuThuPhongDon: string;
  tuyenIds: string[]; changs: ChangForm[];
  diemDuLichIds: string[]; diemDungIds: string[]; bangGiaNoiDung: NoiDungForm[]; addons: AddonForm[];
  addonLuuTru: LuuTruForm[];
  trangThai: TrangThaiTour;
};

export const BUOC = [
  { n: 1, nhan: "Thông tin" },
  { n: 2, nhan: "Thời gian" },
  { n: 3, nhan: "Nội dung" },
  { n: 4, nhan: "Giá bán" },
  { n: 5, nhan: "Add-on" },
] as const;

export function formRong(): TourForm {
  return {
    ten: "", diemXuatPhatId: "", diemThamGia: "", moTa: "", anhHanhTrinhUrl: "", anhBiaUrl: "", anhBannerUrl: "", linkYoutube: "",
    soNgay: "", soDem: "", tanSuat: "", cheDoGio: "khung_gio", gios: [], mocGioBatDau: "", buocNhayPhut: "",
    dichVuId: "", loaiXeId: "", bangGiaId: "", phuThuPhongDon: "0", tuyenIds: [], changs: [],
    diemDuLichIds: [], diemDungIds: [], bangGiaNoiDung: [], addons: [], addonLuuTru: [], trangThai: "nhap",
  };
}

// Điểm người nhập chọn tay = điểm đã lưu, TRỪ những điểm "tự động" (server không lưu bản sao, nhưng nếu vừa tự động
// vừa chọn tay thì nó đã được server bỏ khỏi phần chọn tay khi đọc — nên ở đây chỉ còn điểm chọn tay thật).
export function formTuTour(t: Tour): TourForm {
  return {
    ten: t.ten, diemXuatPhatId: t.diemXuatPhat?.id ?? "", diemThamGia: t.diemThamGia ?? "", moTa: t.moTa ?? "",
    anhHanhTrinhUrl: t.anhHanhTrinhUrl ?? "", anhBiaUrl: t.anhBiaUrl ?? "", anhBannerUrl: t.anhBannerUrl ?? "", linkYoutube: t.linkYoutube ?? "",
    soNgay: t.soNgay == null ? "" : String(t.soNgay), soDem: t.soDem == null ? "" : String(t.soDem), tanSuat: t.tanSuat ?? "",
    cheDoGio: t.cheDoGio, gios: [...t.gios], mocGioBatDau: t.mocGioBatDau ?? "", buocNhayPhut: t.buocNhayPhut == null ? "" : String(t.buocNhayPhut),
    dichVuId: t.dichVu?.id ?? "", loaiXeId: t.loaiXe?.id ?? "", bangGiaId: t.bangGia?.id ?? "", phuThuPhongDon: String(t.phuThuPhongDon),
    tuyenIds: t.tuyens.map((x) => x.id),
    changs: t.changs.map((c) => ({
      tuyenId: c.tuyenId, changId: c.changId, tuyenTen: c.tuyenTen, tenGoc: c.tenGoc, ngung: c.trangThaiChang === "ngung",
      thu: c.thu, tenOverride: c.tenOverride ?? "", anhBiaUrl: c.anhBiaUrl ?? "",
      mocGios: c.mocGios.map((m) => ({ gio: m.gio, hoatDong: m.hoatDong, ghiChu: m.ghiChu ?? "" })),
    })),
    diemDuLichIds: t.diemDuLich.filter((d) => !d.tuDong).map((d) => d.id),
    diemDungIds: t.diemDung.filter((d) => !d.tuDong).map((d) => d.id),
    bangGiaNoiDung: t.bangGiaNoiDung.map((n) => ({ tieuDe: n.tieuDe, moTa: n.moTa ?? "", noiDung: n.noiDung })),
    addons: t.addons.map((a) => ({ dichVuId: a.dichVuId, bangGiaId: a.bangGiaId })),
    // tour tạo trước vòng 18 không có khối này: mảng rỗng, KHÔNG được làm mất add-on dịch vụ ở trên khi lưu lại
    addonLuuTru: (t.addonLuuTru ?? []).map((a) => (a.loai === "khach_san"
      ? { khachSanId: a.id, phongId: a.phongId ?? "" }
      : { nhaHangId: a.id, monIds: a.mons.map((m) => m.id) })),
    trangThai: t.trangThai,
  };
}

const chang = (tuyen: Tuyen, c: Tuyen["changs"][number]): ChangForm => ({
  tuyenId: tuyen.id, changId: c.id, tuyenTen: tuyen.ten, tenGoc: c.ten, ngung: c.trangThai === "ngung",
  thu: "t2", tenOverride: "", anhBiaUrl: "", mocGios: [],
});

// Xếp chặng theo thứ tự tuyến trong tour rồi chặng trong tuyến (server cũng xếp như vậy khi lưu)
export function sapXepChang(changs: ChangForm[], tuyenIds: string[], tuyens: Tuyen[]): ChangForm[] {
  const idx = (tid: string) => { const i = tuyenIds.indexOf(tid); return i < 0 ? 999 : i; };
  const viTri = (c: ChangForm) => tuyens.find((t) => t.id === c.tuyenId)?.changs.find((x) => x.id === c.changId)?.thuTu ?? 999;
  return [...changs].sort((a, b) => idx(a.tuyenId) - idx(b.tuyenId) || viTri(a) - viTri(b));
}

// Thêm một tuyến vào tour: mỗi chặng của tuyến sinh một khối (mặc định T2), theo đúng thứ tự chặng trong tuyến
export function themTuyen(f: TourForm, tuyen: Tuyen, tuyens: Tuyen[]): TourForm {
  if (f.tuyenIds.includes(tuyen.id)) return f;
  const tuyenIds = [...f.tuyenIds, tuyen.id];
  return { ...f, tuyenIds, changs: sapXepChang([...f.changs, ...tuyen.changs.map((c) => chang(tuyen, c))], tuyenIds, tuyens) };
}

// Gỡ tuyến khỏi tour: chặng của tuyến đó đi theo (không đụng Tuyến gốc)
export function goTuyen(f: TourForm, tuyenId: string): TourForm {
  return { ...f, tuyenIds: f.tuyenIds.filter((x) => x !== tuyenId), changs: f.changs.filter((c) => c.tuyenId !== tuyenId) };
}

// Chặng của các tuyến đã chọn nhưng đã bị ✕ Xoá khỏi lịch trình — để thêm lại được
export function changConThieu(f: TourForm, tuyens: Tuyen[]): { tuyen: Tuyen; chang: Tuyen["changs"][number] }[] {
  const kq: { tuyen: Tuyen; chang: Tuyen["changs"][number] }[] = [];
  for (const tid of f.tuyenIds) {
    const t = tuyens.find((x) => x.id === tid);
    if (!t) continue;
    for (const c of t.changs) if (!f.changs.some((x) => x.tuyenId === tid && x.changId === c.id)) kq.push({ tuyen: t, chang: c });
  }
  return kq;
}

export function themLaiChang(f: TourForm, tuyen: Tuyen, c: Tuyen["changs"][number], tuyens: Tuyen[]): TourForm {
  return { ...f, changs: sapXepChang([...f.changs, chang(tuyen, c)], f.tuyenIds, tuyens) };
}

// Cảnh báo (KHÔNG chặn, KHÔNG kiểm ở backend): số ngày khai ở bước ② lệch số thứ khác nhau dùng thật trong lịch trình.
// Chính là bẫy đã gây lỗi giá trên production vòng 13 (soNgay lệch số dòng lịch trình).
export function canhBaoSoNgay(soNgay: string, changs: Pick<ChangForm, "thu">[]): string | null {
  const n = soNguyenDuong(soNgay);
  if (n == null || changs.length === 0) return null;
  const dung = THU.filter((t) => changs.some((c) => c.thu === t.v));
  if (dung.length === n) return null;
  return `Tour khai ${n} ngày nhưng lịch trình chỉ dùng ${dung.length} thứ (${dung.map((t) => t.nhan).join(", ")}).`;
}

export function soNguyenDuong(s: string): number | null {
  const t = s.trim();
  return /^\d+$/.test(t) ? Number(t) : null;
}

// "5N4Đ" — danh sách và chi tiết
export function ngayDem(soNgay: number | null, soDem: number | null): string {
  if (soNgay == null) return "—";
  return soDem == null ? `${soNgay}N` : `${soNgay}N${soDem}Đ`;
}

// Trường lỗi → bước của wizard chứa nó (để nhảy về bước có lỗi, đánh dấu đỏ trên thanh bước)
export function buocCuaTruong(truong: string): 1 | 2 | 3 | 4 | 5 {
  if (/^(soNgay|soDem|tanSuat|cheDoGio|gios|mocGioBatDau|buocNhayPhut)/.test(truong)) return 2;
  if (/^(tuyenIds|changs|diemDuLichIds|diemDungIds|bangGiaNoiDung)/.test(truong)) return 3;
  if (/^(bangGiaId|dichVuId|loaiXeId|phuThuPhongDon)/.test(truong)) return 4;
  if (/^(addons|addonLuuTru|trangThai)/.test(truong)) return 5;
  return 1;
}

// Chỉ giữ lỗi thuộc đúng bước đang mở — "Tiếp" chỉ chặn vì lỗi của bước này (bước khác vẫn nhảy tự do)
export function loiCuaBuoc(loi: Record<string, string>, buoc: number): Record<string, string> {
  return Object.fromEntries(Object.entries(loi).filter(([k]) => buocCuaTruong(k) === buoc));
}

export function buocCoLoi(loi: Record<string, string>): Set<number> {
  return new Set(Object.keys(loi).map(buocCuaTruong));
}

// Kiểm định dạng phía client (đủ để không gửi rác); ràng buộc nghiệp vụ do server kiểm — không lặp lại ở đây.
export function taoReq(f: TourForm): { req: TourReq; loi: null } | { req: null; loi: Record<string, string> } {
  const loi: Record<string, string> = {};
  const so = (truong: string, s: string, nhan: string) => {
    if (!s.trim()) return null;
    if (!/^\d+$/.test(s.trim())) { loi[truong] = `${nhan} phải là số nguyên không âm`; return null; }
    return Number(s.trim());
  };
  if (!f.ten.trim()) loi.ten = "Tên tour là bắt buộc";
  const soNgay = so("soNgay", f.soNgay, "Số ngày");
  const soDem = so("soDem", f.soDem, "Số đêm");
  const buoc = so("buocNhayPhut", f.buocNhayPhut, "Bước nhảy");
  const phuThu = f.phuThuPhongDon.trim() === "" ? 0 : so("phuThuPhongDon", f.phuThuPhongDon.replace(/[.,\s]/g, ""), "Phụ thu");
  if (f.mocGioBatDau.trim() && !GIO_RE.test(f.mocGioBatDau.trim())) loi.mocGioBatDau = "Giờ phải có dạng HH:MM, vd 07:30";
  f.changs.forEach((c, i) => c.mocGios.forEach((m, j) => {
    if (!GIO_RE.test(m.gio.trim())) loi[`changs[${i}].mocGios[${j}].gio`] = "Giờ phải có dạng HH:MM, vd 07:30";
    else if (!m.hoatDong.trim()) loi[`changs[${i}].mocGios[${j}].hoatDong`] = "Nội dung hoạt động là bắt buộc";
  }));
  f.bangGiaNoiDung.forEach((n, i) => {
    if (!n.tieuDe.trim()) loi[`bangGiaNoiDung[${i}].tieuDe`] = "Tiêu đề là bắt buộc";
    if (!n.noiDung.trim()) loi[`bangGiaNoiDung[${i}].noiDung`] = "Nội dung là bắt buộc";
  });
  // Khách sạn phải có loại phòng, nhà hàng phải có ≥1 món — đủ để không gửi rác; thuộc-đúng-cha do server kiểm
  f.addonLuuTru.forEach((a, i) => {
    if (a.khachSanId && !a.phongId) loi[`addonLuuTru[${i}].phongId`] = "Chọn loại phòng của khách sạn";
    if (a.nhaHangId && !(a.monIds ?? []).length) loi[`addonLuuTru[${i}].monIds`] = "Chọn ít nhất một món/set";
  });
  if (Object.keys(loi).length) return { req: null, loi };
  const rong = (s: string) => (s.trim() ? s.trim() : null);
  return {
    loi: null,
    req: {
      ten: f.ten.trim(), diemXuatPhatId: rong(f.diemXuatPhatId), diemThamGia: rong(f.diemThamGia), moTa: rong(f.moTa),
      anhHanhTrinhUrl: rong(f.anhHanhTrinhUrl), anhBiaUrl: rong(f.anhBiaUrl), anhBannerUrl: rong(f.anhBannerUrl), linkYoutube: rong(f.linkYoutube),
      soNgay, soDem, tanSuat: rong(f.tanSuat), cheDoGio: f.cheDoGio, gios: f.gios,
      mocGioBatDau: rong(f.mocGioBatDau), buocNhayPhut: buoc,
      bangGiaId: rong(f.bangGiaId), dichVuId: rong(f.dichVuId), loaiXeId: rong(f.loaiXeId), phuThuPhongDon: phuThu ?? 0,
      tuyenIds: f.tuyenIds,
      changs: f.changs.map((c) => ({
        tuyenId: c.tuyenId, changId: c.changId, thu: c.thu, tenOverride: rong(c.tenOverride), anhBiaUrl: rong(c.anhBiaUrl),
        mocGios: c.mocGios.map<MocGio>((m) => ({ gio: m.gio.trim(), hoatDong: m.hoatDong.trim(), ghiChu: rong(m.ghiChu) })),
      })),
      diemDuLichIds: f.diemDuLichIds, diemDungIds: f.diemDungIds,
      bangGiaNoiDung: f.bangGiaNoiDung.map((n) => ({ tieuDe: n.tieuDe.trim(), moTa: rong(n.moTa), noiDung: n.noiDung.trim() })),
      addons: f.addons.map((a) => ({ dichVuId: a.dichVuId, bangGiaId: rong(a.bangGiaId) })),
      // luôn gửi mảng (kể cả rỗng): bỏ tích hết thì server xoá hết; không gửi thì server giữ nguyên
      addonLuuTru: f.addonLuuTru.map((a) => (a.khachSanId
        ? { khachSanId: a.khachSanId, phongId: a.phongId }
        : { nhaHangId: a.nhaHangId, monIds: a.monIds ?? [] })),
      trangThai: f.trangThai,
    },
  };
}
