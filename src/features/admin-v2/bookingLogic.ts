import type {
  Booking, BookingReq, CauHinh, DaiLy, DaiLyReq, HangDaiLy, HinhThucBooking, KenhBooking, KhachBooking, LoaiGia, NguonBooking,
  TrangThaiBooking, TrangThaiChung, TrangThaiTt, Tuyen,
} from "../../services/adminV2Api";
import { ngayIsoHopLe } from "./cmsLogic";
import { soTien } from "./khoLogic";
import type { SacChip } from "./cmsUi";

// Logic thuần của Đại lý · Cấu hình Đại lý · Booking (vòng 24, AC-109..AC-113) — tách khỏi component để test được.

export const HANG_DAI_LY: { v: HangDaiLy; nhan: string }[] = [
  { v: "chien_luoc", nhan: "Đại lý chiến lược" },
  { v: "tieu_chuan", nhan: "Đại lý tiêu chuẩn" },
  { v: "ctv", nhan: "Cộng tác viên" },
];
export const hangNhan = (v: string) => HANG_DAI_LY.find((o) => o.v === v)?.nhan ?? v;

export const KENH: { v: KenhBooking; nhan: string }[] = [
  { v: "website_b2b", nhan: "Website B2B" },
  { v: "tong_dai", nhan: "Tổng đài" },
  { v: "ota", nhan: "OTA" },
  { v: "cong_khach_hang", nhan: "Cổng khách hàng" },
];
export const kenhNhan = (v: string) => KENH.find((o) => o.v === v)?.nhan ?? v;

export const LOAI_GIA: { v: LoaiGia; nhan: string }[] = [
  { v: "nguoi_lon", nhan: "Người lớn" },
  { v: "tre_em_ghe", nhan: "Trẻ em – ghế riêng" },
  { v: "tre_em_khong_ghe", nhan: "Trẻ em – không ghế" },
  { v: "em_be", nhan: "Em bé" },
];

export const TT_BOOKING: { v: TrangThaiBooking; nhan: string; sac: SacChip }[] = [
  { v: "giu_cho", nhan: "Đang giữ chỗ", sac: "amber" },
  { v: "cho_thanh_toan", nhan: "Chờ thanh toán", sac: "orange" },
  { v: "xac_nhan", nhan: "Đã xác nhận", sac: "blue" },
  { v: "hoan_tat", nhan: "Hoàn tất", sac: "success" },
  { v: "da_huy", nhan: "Đã huỷ", sac: "gray" },
];
export const TT_THANH_TOAN: { v: TrangThaiTt; nhan: string; sac: SacChip }[] = [
  { v: "chua", nhan: "Chưa thanh toán", sac: "gray" },
  { v: "mot_phan", nhan: "Thanh toán một phần", sac: "amber" },
  { v: "du", nhan: "Đã thanh toán đủ", sac: "success" },
  { v: "qua_han", nhan: "Quá hạn", sac: "danger" },
  { v: "hoan_tien", nhan: "Đã hoàn tiền", sac: "violet" },
];
export const ttBooking = (v: string) => TT_BOOKING.find((o) => o.v === v) ?? { v, nhan: v, sac: "neutral" as SacChip };
export const ttThanhToan = (v: string) => TT_THANH_TOAN.find((o) => o.v === v) ?? { v, nhan: v, sac: "neutral" as SacChip };

// Như server (BookingService.tongThanhToan): "Toàn bộ đơn hàng" chiết khấu cả phụ thu, các phạm vi khác chỉ tiền gốc
export function tongThanhToan(goc: number, phuThu: number, ck: number, phamVi: CauHinh["chietKhau"]["phamVi"]): number {
  const heSo = 1 - ck / 100;
  if (phamVi === "toan_bo") return Math.round((goc + phuThu) * heSo);
  return Math.round(goc * heSo) + phuThu;
}

export function tyLeTheoHang(ch: CauHinh, hang: HangDaiLy): number {
  return hang === "chien_luoc" ? ch.chietKhau.chienLuoc : hang === "ctv" ? ch.chietKhau.ctv : ch.chietKhau.tieuChuan;
}

// Chiết khấu mặc định khi chọn đại lý: tỷ lệ riêng (nếu cấu hình cho phép) hoặc mức theo hạng
export function ckMacDinh(ch: CauHinh, d: Pick<DaiLy, "hang" | "tyLeChietKhau">): number {
  return ch.chietKhau.choPhepRieng ? d.tyLeChietKhau : tyLeTheoHang(ch, d.hang);
}

// "t2".."cn" của một ngày ISO (lịch, không phụ thuộc múi giờ)
export function thuCuaNgay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return ["cn", "t2", "t3", "t4", "t5", "t6", "t7"][w];
}

// Điểm của tuyến theo thứ tự: điểm đi chặng 1, rồi điểm đến từng chặng. Lên: mọi điểm trừ điểm cuối; xuống: sau điểm lên.
export type DiemTuyen = { i: number; id: string; ten: string };
export function diemCuaTuyen(t: Pick<Tuyen, "changs">): DiemTuyen[] {
  if (t.changs.length === 0) return [];
  const ds: DiemTuyen[] = [{ i: 0, id: t.changs[0].diemDiId, ten: t.changs[0].diemDiTen }];
  t.changs.forEach((c, k) => ds.push({ i: k + 1, id: c.diemDenId, ten: c.diemDenTen }));
  return ds;
}

export function demLoai(khach: { loaiGia: LoaiGia }[]) {
  return {
    nl: khach.filter((k) => k.loaiGia === "nguoi_lon").length,
    te: khach.filter((k) => k.loaiGia === "tre_em_ghe" || k.loaiGia === "tre_em_khong_ghe").length,
    eb: khach.filter((k) => k.loaiGia === "em_be").length,
  };
}

export function soNgayToi(iso: string, homNay = new Date()): number {
  const [y, m, d] = iso.split("-").map(Number);
  const a = Date.UTC(y, m - 1, d);
  const b = Date.UTC(homNay.getFullYear(), homNay.getMonth(), homNay.getDate());
  return Math.round((a - b) / 86_400_000);
}

export function phiHuyDuKien(ch: CauHinh, soNgay: number, tong: number): { pt: number; tien: number } {
  const h = ch.huyTour;
  const pt = soNgay >= 30 ? h.truoc30 : soNgay >= 15 ? h.tu15Den29 : soNgay >= 7 ? h.tu7Den14 : h.duoi7;
  return { pt, tien: Math.round((tong * pt) / 100) };
}

// ---------------------------------------------------------------- Đại lý

export type DaiLyForm = {
  ma: string; ten: string; hang: HangDaiLy; maSoThue: string; nguoiDaiDien: string; thiTruong: string; soDienThoai: string;
  email: string; diaChi: string; tyLe: string; hanMuc: string; thoiHan: string; ghiChu: string; trangThai: TrangThaiChung;
};
export function daiLyRong(): DaiLyForm {
  return { ma: "", ten: "", hang: "tieu_chuan", maSoThue: "", nguoiDaiDien: "", thiTruong: "", soDienThoai: "", email: "", diaChi: "",
    tyLe: "", hanMuc: "0", thoiHan: "15", ghiChu: "", trangThai: "hoat_dong" };
}
export function daiLyTu(d: DaiLy): DaiLyForm {
  return { ma: d.ma, ten: d.ten, hang: d.hang, maSoThue: d.maSoThue ?? "", nguoiDaiDien: d.nguoiDaiDien, thiTruong: d.thiTruong,
    soDienThoai: d.soDienThoai, email: d.email, diaChi: d.diaChi, tyLe: String(d.tyLeChietKhau), hanMuc: String(d.hanMucCongNo),
    thoiHan: String(d.thoiHanThanhToan), ghiChu: d.ghiChu ?? "", trangThai: d.trangThai };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Số điện thoại: chữ số, + ( ) - . và dấu cách, 6–30 ký tự (khớp server)
export const SDT = /^[-0-9+(). ]{6,30}$/;
export const MSG_SDT = "Số điện thoại chỉ gồm chữ số, dấu + ( ) - . và khoảng trắng";

export function kiemDaiLy(f: DaiLyForm, tyLeKhoa: boolean): { req: DaiLyReq; loi: null } | { req: null; loi: Record<string, string> } {
  const loi: Record<string, string> = {};
  const batBuoc: [keyof DaiLyForm, string][] = [["ma", "Mã đại lý"], ["ten", "Tên đại lý"], ["nguoiDaiDien", "Người đại diện"],
    ["thiTruong", "Thị trường"], ["soDienThoai", "Số điện thoại"], ["email", "Email"], ["diaChi", "Địa chỉ"]];
  for (const [k, nhan] of batBuoc) if (!String(f[k]).trim()) loi[k] = `${nhan} là bắt buộc`;
  if (f.ma.trim() && !/^[A-Za-z0-9_-]{1,50}$/.test(f.ma.trim())) loi.ma = "Mã chỉ gồm chữ A–Z, số 0–9, dấu gạch dưới và gạch ngang";
  if (f.email.trim() && !EMAIL.test(f.email.trim())) loi.email = "Email không hợp lệ";
  if (f.soDienThoai.trim() && !SDT.test(f.soDienThoai.trim())) loi.soDienThoai = MSG_SDT;
  let tyLe: number | null = null;
  if (!tyLeKhoa && f.tyLe.trim()) {
    tyLe = Number(f.tyLe.replace(",", "."));
    if (!Number.isFinite(tyLe) || tyLe < 0 || tyLe > 100) loi.tyLeChietKhau = "Tỷ lệ chiết khấu phải từ 0 đến 100";
  }
  const hanMuc = soTien(f.hanMuc);
  if (hanMuc !== null && Number.isNaN(hanMuc)) loi.hanMucCongNo = "Hạn mức phải là số tiền (đồng)";
  const thoiHan = f.thoiHan.trim() ? Number(f.thoiHan) : null;
  if (thoiHan !== null && (!Number.isInteger(thoiHan) || thoiHan < 0 || thoiHan > 3650)) loi.thoiHanThanhToan = "Thời hạn phải là số ngày từ 0 đến 3650";
  if (Object.keys(loi).length) return { req: null, loi };
  return { loi: null, req: {
    ma: f.ma.trim(), ten: f.ten.trim(), hang: f.hang, maSoThue: f.maSoThue.trim(), nguoiDaiDien: f.nguoiDaiDien.trim(),
    thiTruong: f.thiTruong.trim(), soDienThoai: f.soDienThoai.trim(), email: f.email.trim(), diaChi: f.diaChi.trim(),
    tyLeChietKhau: tyLe, hanMucCongNo: hanMuc, thoiHanThanhToan: thoiHan, ghiChu: f.ghiChu.trim(), trangThai: f.trangThai,
  } };
}

// ---------------------------------------------------------------- Booking

export type KhachForm = { k: number; hoTen: string; ngaySinh: string; gioiTinh: "nam" | "nu" | "khac" | ""; loaiGia: LoaiGia; soDienThoai: string; hoChieu: string; yeuCau: string };
export type BookingForm = {
  nguon: NguonBooking; daiLyId: string; kenh: KenhBooking; hinhThuc: HinhThucBooking;
  tourId: string; ngayKhoiHanh: string; tuyenId: string; notId: string; ngayDi: string; diemLenId: string; diemXuongId: string;
  khach: KhachForm[]; nguoiDatTen: string; nguoiDatSdt: string; nguoiDatEmail: string;
  tongGoc: string; phuThu: string; chietKhau: string; lyDoDoiCk: string; maKhuyenMai: string;
  hanThanhToan: string; phuongThuc: "" | "chuyen_khoan" | "the"; trangThaiTt: TrangThaiTt; trangThai: TrangThaiBooking; ghiChu: string;
};
let demK = 0;
export function khachMoi(loaiGia: LoaiGia = "nguoi_lon"): KhachForm {
  return { k: ++demK, hoTen: "", ngaySinh: "", gioiTinh: "nam", loaiGia, soDienThoai: "", hoChieu: "", yeuCau: "" };
}
export function bookingRong(): BookingForm {
  return { nguon: "dai_ly", daiLyId: "", kenh: "website_b2b", hinhThuc: "tour", tourId: "", ngayKhoiHanh: "", tuyenId: "", notId: "",
    ngayDi: "", diemLenId: "", diemXuongId: "", khach: [khachMoi()], nguoiDatTen: "", nguoiDatSdt: "", nguoiDatEmail: "",
    tongGoc: "0", phuThu: "0", chietKhau: "", lyDoDoiCk: "", maKhuyenMai: "", hanThanhToan: "", phuongThuc: "",
    trangThaiTt: "chua", trangThai: "giu_cho", ghiChu: "" };
}
export function bookingTu(b: Booking): BookingForm {
  return {
    nguon: b.nguon, daiLyId: b.daiLy?.id ?? "", kenh: b.kenh, hinhThuc: b.hinhThuc, tourId: b.tour?.id ?? "",
    ngayKhoiHanh: b.ngayKhoiHanh ?? "", tuyenId: b.tuyen?.id ?? "", notId: b.not?.id ?? "", ngayDi: b.ngayDi ?? "",
    diemLenId: b.diemLen?.id ?? "", diemXuongId: b.diemXuong?.id ?? "",
    khach: b.khach.map((k) => ({ k: ++demK, hoTen: k.hoTen, ngaySinh: k.ngaySinh ?? "", gioiTinh: k.gioiTinh ?? "", loaiGia: k.loaiGia,
      soDienThoai: k.soDienThoai ?? "", hoChieu: k.hoChieu ?? "", yeuCau: k.yeuCau ?? "" })),
    nguoiDatTen: b.nguoiDatTen, nguoiDatSdt: b.nguoiDatSdt, nguoiDatEmail: b.nguoiDatEmail ?? "",
    tongGoc: String(b.tongGoc), phuThu: String(b.phuThu), chietKhau: String(b.chietKhau), lyDoDoiCk: "", maKhuyenMai: b.maKhuyenMai ?? "",
    hanThanhToan: b.hanThanhToan ?? "", phuongThuc: b.phuongThuc ?? "", trangThaiTt: b.trangThaiTt, trangThai: b.trangThai, ghiChu: b.ghiChu ?? "",
  };
}

export function kiemBooking(f: BookingForm): { req: BookingReq; loi: null } | { req: null; loi: Record<string, string> } {
  const loi: Record<string, string> = {};
  if (f.nguon === "dai_ly" && !f.daiLyId) loi.daiLyId = "Chọn đại lý";
  if (f.hinhThuc === "tour") {
    if (!f.tourId) loi.tourId = "Chọn Tour";
    if (!f.ngayKhoiHanh) loi.ngayKhoiHanh = "Nhập ngày khởi hành";
    else if (!ngayIsoHopLe(f.ngayKhoiHanh)) loi.ngayKhoiHanh = "Ngày phải có dạng dd/mm/yyyy";
  } else {
    if (!f.tuyenId) loi.tuyenId = "Chọn tuyến";
    if (!f.notId) loi.notId = "Chọn Nốt";
    if (!f.ngayDi) loi.ngayDi = "Nhập ngày đi";
    else if (!ngayIsoHopLe(f.ngayDi)) loi.ngayDi = "Ngày phải có dạng dd/mm/yyyy";
    if (!f.diemLenId) loi.diemLenId = "Chọn điểm lên";
    if (!f.diemXuongId) loi.diemXuongId = "Chọn điểm xuống";
  }
  if (f.khach.length === 0) loi.khach = "Thêm ít nhất một khách";
  f.khach.forEach((k, i) => {
    if (!k.hoTen.trim()) loi[`khach[${i}].hoTen`] = "Họ tên là bắt buộc";
    if (k.ngaySinh && !ngayIsoHopLe(k.ngaySinh)) loi[`khach[${i}].ngaySinh`] = "Ngày phải có dạng dd/mm/yyyy";
  });
  if (f.khach[0] && !f.khach[0].soDienThoai.trim()) loi["khach[0].soDienThoai"] = "Khách đại diện cần số điện thoại";
  if (!f.nguoiDatTen.trim()) loi.nguoiDatTen = "Họ tên người đặt là bắt buộc";
  if (!f.nguoiDatSdt.trim()) loi.nguoiDatSdt = "Số điện thoại người đặt là bắt buộc";
  else if (!SDT.test(f.nguoiDatSdt.trim())) loi.nguoiDatSdt = MSG_SDT;
  f.khach.forEach((k, i) => { if (k.soDienThoai.trim() && !SDT.test(k.soDienThoai.trim())) loi[`khach[${i}].soDienThoai`] = MSG_SDT; });
  if (f.nguoiDatEmail.trim() && !EMAIL.test(f.nguoiDatEmail.trim())) loi.nguoiDatEmail = "Email không hợp lệ";
  const goc = soTien(f.tongGoc);
  if (goc === null || Number.isNaN(goc)) loi.tongGoc = "Nhập tổng tiền gốc (đồng)";
  else if (goc <= 0) loi.tongGoc = "Tổng tiền gốc phải lớn hơn 0 — bấm \"Tính lại từ bảng giá\" hoặc nhập tay";
  const phuThu = soTien(f.phuThu);
  if (phuThu !== null && Number.isNaN(phuThu)) loi.phuThu = "Phụ thu phải là số tiền (đồng)";
  let ck: number | null = null;
  if (f.nguon === "dai_ly" && f.chietKhau.trim()) {
    ck = Number(f.chietKhau.replace(",", "."));
    if (!Number.isFinite(ck) || ck < 0 || ck > 100) loi.chietKhau = "Chiết khấu phải từ 0 đến 100 (%)";
  }
  if (f.hanThanhToan && !ngayIsoHopLe(f.hanThanhToan)) loi.hanThanhToan = "Ngày phải có dạng dd/mm/yyyy";
  if (Object.keys(loi).length) return { req: null, loi };
  const s = (x: string) => (x.trim() ? x.trim() : null);
  const khach: KhachBooking[] = f.khach.map((k) => ({
    hoTen: k.hoTen.trim(), ngaySinh: k.ngaySinh || null, gioiTinh: k.gioiTinh || null, loaiGia: k.loaiGia,
    soDienThoai: s(k.soDienThoai), hoChieu: s(k.hoChieu), yeuCau: s(k.yeuCau),
  }));
  const laTour = f.hinhThuc === "tour";
  return { loi: null, req: {
    nguon: f.nguon, daiLyId: f.nguon === "dai_ly" ? f.daiLyId : null, kenh: f.kenh, hinhThuc: f.hinhThuc,
    tourId: laTour ? f.tourId : null, ngayKhoiHanh: laTour ? f.ngayKhoiHanh : null,
    tuyenId: laTour ? null : f.tuyenId, notId: laTour ? null : f.notId, ngayDi: laTour ? null : f.ngayDi,
    diemLenId: laTour ? null : f.diemLenId, diemXuongId: laTour ? null : f.diemXuongId,
    khach, nguoiDatTen: f.nguoiDatTen.trim(), nguoiDatSdt: f.nguoiDatSdt.trim(), nguoiDatEmail: s(f.nguoiDatEmail),
    tongGoc: goc as number, phuThu: phuThu ?? 0, chietKhau: f.nguon === "dai_ly" ? ck : 0, lyDoDoiCk: s(f.lyDoDoiCk),
    maKhuyenMai: s(f.maKhuyenMai), hanThanhToan: f.hanThanhToan || null, phuongThuc: f.phuongThuc || null,
    trangThaiTt: f.trangThaiTt, trangThai: f.trangThai, ghiChu: s(f.ghiChu),
  } };
}
