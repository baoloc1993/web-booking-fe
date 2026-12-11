import type {
  DoiTuongKm, KhachSan, KhachSanReq, KhuyenMai, KhuyenMaiReq, LoaiHinh, LoaiKm, NguonOta, NhaHang, NhaHangReq,
  TrangThaiChung,
} from "../../services/adminV2Api";
import { MSG_NGAY_SAI, ngayIsoHopLe } from "./cmsLogic";

// Logic thuần của Khách sạn · Nhà hàng · Khuyến mại (vòng 18) — tách khỏi giao diện để test được.
// Định dạng phía client đủ để không gửi rác; ràng buộc nghiệp vụ (trùng tên/mã, thuộc đúng cha…) do server kiểm.

// 7 thành phố Nhật gõ cứng — cùng danh sách backend (V2Support.THANH_PHO)
export const THANH_PHO = ["Osaka", "Kyoto", "Tokyo", "Nara", "Hiroshima", "Kobe", "Nagoya"];

export const NGUON_OTA: { v: NguonOta; nhan: string }[] = [
  { v: "khong_ket_noi", nhan: "Không kết nối" },
  { v: "agoda", nhan: "Agoda" },
  { v: "booking", nhan: "Booking.com" },
  { v: "truc_tiep", nhan: "Trực tiếp" },
];
export const nguonOtaNhan = (v: string) => NGUON_OTA.find((o) => o.v === v)?.nhan ?? v;

export const LOAI_HINH: { v: LoaiHinh; nhan: string }[] = [
  { v: "nha_hang", nhan: "Nhà hàng" },
  { v: "quan_ca_phe", nhan: "Quán cà phê" },
];
export const loaiHinhNhan = (v: string) => LOAI_HINH.find((o) => o.v === v)?.nhan ?? v;

export const KM_LOAI: { v: LoaiKm; nhan: string }[] = [
  { v: "phan_tram", nhan: "Giảm %" },
  { v: "so_tien_co_dinh", nhan: "Giảm số tiền cố định" },
  { v: "tang_dich_vu", nhan: "Tặng dịch vụ" },
];
// Không có "Kênh bán" — Authority chốt bỏ (hệ thống chưa có khái niệm kênh)
export const KM_DOI_TUONG: { v: DoiTuongKm; nhan: string }[] = [
  { v: "toan_he_thong", nhan: "Toàn hệ thống" },
  { v: "tour_cu_the", nhan: "Tour cụ thể" },
  { v: "tuyen_cu_the", nhan: "Tuyến cụ thể" },
];
export const kmLoaiNhan = (v: string) => KM_LOAI.find((o) => o.v === v)?.nhan ?? v;
export const kmDoiTuongNhan = (v: string) => KM_DOI_TUONG.find((o) => o.v === v)?.nhan ?? v;

const vnd = new Intl.NumberFormat("vi-VN");
export const tien = (n: number) => `${vnd.format(n)} ₫`;

// Giá tiền (đồng): "300.000" / "300,000" là ba trăm nghìn (dấu phân cách hàng nghìn, KHÔNG phải thập phân — dogfood vòng 14).
// Trống → null; không phải chuỗi chữ số → NaN.
export function soTien(s: string): number | null {
  const t = s.trim().replace(/[.,\s]/g, "");
  if (t === "") return null;
  return /^\d+$/.test(t) ? Number(t) : NaN;
}

const TRAN = 1_000_000_000_000;
function kiemTien(l: Record<string, string>, truong: string, s: string, nhan: string, toiThieu: number): number | null {
  const v = soTien(s);
  if (v == null) return null;
  if (Number.isNaN(v)) { l[truong] = `${nhan} phải là số nguyên (đồng)`; return null; }
  if (v < toiThieu) { l[truong] = toiThieu === 0 ? `${nhan} không được âm` : `${nhan} phải từ ${toiThieu} trở lên`; return null; }
  if (v > TRAN) { l[truong] = `${nhan} quá lớn`; return null; }
  return v;
}

const soNhoNguyen = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s.trim()) : NaN);

// ---- Khách sạn ----

export type PhongForm = { k: number; id?: string; ten: string; sucChua: string; giaDem: string };
export type KhachSanForm = {
  ten: string; thanhPho: string; diaChi: string; hangSao: string; phuPhiTreEm: string; phuThuPhongDon: string;
  nguonOta: NguonOta; maOta: string; bia: string | null; anh: string[]; moTa: string; trangThai: TrangThaiChung;
  phongs: PhongForm[];
};

let demK = 0;
export const khoaDong = () => ++demK;

export function khachSanRong(): KhachSanForm {
  return {
    ten: "", thanhPho: THANH_PHO[0], diaChi: "", hangSao: "3", phuPhiTreEm: "0", phuThuPhongDon: "0",
    nguonOta: "khong_ket_noi", maOta: "", bia: null, anh: [], moTa: "", trangThai: "hoat_dong", phongs: [],
  };
}

export function khachSanTu(k: KhachSan): KhachSanForm {
  return {
    ten: k.ten, thanhPho: k.thanhPho, diaChi: k.diaChi ?? "", hangSao: String(k.hangSao), phuPhiTreEm: String(k.phuPhiTreEm),
    phuThuPhongDon: String(k.phuThuPhongDon), nguonOta: k.nguonOta, maOta: k.maOta ?? "", bia: k.anhBiaUrl, anh: [...k.anh],
    moTa: k.moTa ?? "", trangThai: k.trangThai,
    phongs: k.phongs.map((p) => ({ k: khoaDong(), id: p.id, ten: p.ten, sucChua: String(p.sucChua), giaDem: String(p.giaDem) })),
  };
}

export function phongMoi(): PhongForm {
  return { k: khoaDong(), ten: "", sucChua: "2", giaDem: "" };
}

export function kiemKhachSan(f: KhachSanForm): { req: KhachSanReq; loi: null } | { req: null; loi: Record<string, string> } {
  const l: Record<string, string> = {};
  if (!f.ten.trim()) l.ten = "Tên khách sạn là bắt buộc";
  if (!THANH_PHO.includes(f.thanhPho)) l.thanhPho = "Chọn thành phố";
  const sao = soNhoNguyen(f.hangSao);
  if (!(sao >= 1 && sao <= 5)) l.hangSao = "Hạng sao từ 1 đến 5";
  const ppTre = kiemTien(l, "phuPhiTreEm", f.phuPhiTreEm, "Phụ phí trẻ em", 0);
  const ppDon = kiemTien(l, "phuThuPhongDon", f.phuThuPhongDon, "Phụ thu phòng đơn", 0);
  if (f.nguonOta !== "khong_ket_noi" && !f.maOta.trim()) l.maOta = "Nhập mã OTA khi chọn nhà cung cấp OTA";
  if (f.phongs.length === 0) l.phongs = "Chưa có loại phòng — thêm ít nhất một loại phòng";
  const daCo = new Set<string>();
  const phongs = f.phongs.map((p, i) => {
    const pf = `phongs[${i}].`;
    const ten = p.ten.trim();
    if (!ten) l[`${pf}ten`] = "Tên loại phòng là bắt buộc";
    else if (daCo.has(ten.toLowerCase())) l[`${pf}ten`] = `Tên loại phòng "${ten}" đã có trong khách sạn này`;
    else daCo.add(ten.toLowerCase());
    const suc = soNhoNguyen(p.sucChua);
    if (!(suc >= 1 && suc <= 20)) l[`${pf}sucChua`] = "Sức chứa từ 1 đến 20";
    const gia = kiemTien(l, `${pf}giaDem`, p.giaDem, "Giá/đêm", 0);
    if (gia == null && !l[`${pf}giaDem`]) l[`${pf}giaDem`] = "Giá/đêm là bắt buộc";
    return { id: p.id, ten, sucChua: suc, giaDem: gia ?? 0 };
  });
  if (Object.keys(l).length) return { req: null, loi: l };
  return {
    loi: null,
    req: {
      ten: f.ten.trim(), thanhPho: f.thanhPho, diaChi: f.diaChi.trim(), hangSao: sao, phuPhiTreEm: ppTre ?? 0, phuThuPhongDon: ppDon ?? 0,
      nguonOta: f.nguonOta, maOta: f.nguonOta === "khong_ket_noi" ? "" : f.maOta.trim(), anhBiaUrl: f.bia, moTa: f.moTa.trim(),
      trangThai: f.trangThai, phongs, anh: f.anh,
    },
  };
}

// ---- Nhà hàng ----

export type MonForm = { k: number; id?: string; ten: string; gia: string };
export type NhaHangForm = {
  ten: string; thanhPho: string; loaiHinh: LoaiHinh; bia: string | null; moTa: string; trangThai: TrangThaiChung; mons: MonForm[];
};

export function nhaHangRong(): NhaHangForm {
  return { ten: "", thanhPho: THANH_PHO[0], loaiHinh: "nha_hang", bia: null, moTa: "", trangThai: "hoat_dong", mons: [] };
}

export function nhaHangTu(n: NhaHang): NhaHangForm {
  return {
    ten: n.ten, thanhPho: n.thanhPho, loaiHinh: n.loaiHinh, bia: n.anhBiaUrl, moTa: n.moTa ?? "", trangThai: n.trangThai,
    mons: n.mons.map((m) => ({ k: khoaDong(), id: m.id, ten: m.ten, gia: String(m.gia) })),
  };
}

export function monMoi(): MonForm {
  return { k: khoaDong(), ten: "", gia: "" };
}

export function kiemNhaHang(f: NhaHangForm): { req: NhaHangReq; loi: null } | { req: null; loi: Record<string, string> } {
  const l: Record<string, string> = {};
  if (!f.ten.trim()) l.ten = "Tên nhà hàng là bắt buộc";
  if (!THANH_PHO.includes(f.thanhPho)) l.thanhPho = "Chọn thành phố";
  if (f.mons.length === 0) l.mons = "Chưa có món ăn — thêm ít nhất một món/set";
  const daCo = new Set<string>();
  const mons = f.mons.map((m, i) => {
    const pf = `mons[${i}].`;
    const ten = m.ten.trim();
    if (!ten) l[`${pf}ten`] = "Tên món là bắt buộc";
    else if (daCo.has(ten.toLowerCase())) l[`${pf}ten`] = `Món "${ten}" đã có trong nhà hàng này`;
    else daCo.add(ten.toLowerCase());
    const gia = kiemTien(l, `${pf}gia`, m.gia, "Giá", 0);
    if (gia == null && !l[`${pf}gia`]) l[`${pf}gia`] = "Giá là bắt buộc";
    return { id: m.id, ten, gia: gia ?? 0 };
  });
  if (Object.keys(l).length) return { req: null, loi: l };
  return {
    loi: null,
    req: { ten: f.ten.trim(), thanhPho: f.thanhPho, loaiHinh: f.loaiHinh, anhBiaUrl: f.bia, moTa: f.moTa.trim(), trangThai: f.trangThai, mons },
  };
}

// ---- Khuyến mại ----

// Giữ dữ liệu CẢ HAI nhánh trong bộ nhớ: đổi Loại/Đối tượng chỉ đổi ô hiện ra, không mất công gõ lại — tới khi Lưu (AC-77)
export type KhuyenMaiForm = {
  ten: string; ma: string; loai: LoaiKm; giaTri: string; doiTuong: DoiTuongKm; gioiHanLuot: string; dieuKien: string;
  tuNgay: string; denNgay: string; trangThai: TrangThaiChung; tourIds: string[]; tuyenIds: string[]; dichVuIds: string[];
};

export function khuyenMaiRong(): KhuyenMaiForm {
  return {
    ten: "", ma: "", loai: "phan_tram", giaTri: "", doiTuong: "toan_he_thong", gioiHanLuot: "", dieuKien: "",
    tuNgay: "", denNgay: "", trangThai: "hoat_dong", tourIds: [], tuyenIds: [], dichVuIds: [],
  };
}

export function khuyenMaiTu(k: KhuyenMai): KhuyenMaiForm {
  return {
    ten: k.ten, ma: k.ma ?? "", loai: k.loai, giaTri: k.giaTri == null ? "" : String(k.giaTri), doiTuong: k.doiTuong,
    gioiHanLuot: k.gioiHanLuot == null ? "" : String(k.gioiHanLuot), dieuKien: k.dieuKien ?? "", tuNgay: k.tuNgay, denNgay: k.denNgay,
    trangThai: k.trangThai, tourIds: k.tours.map((x) => x.id), tuyenIds: k.tuyens.map((x) => x.id), dichVuIds: k.dichVus.map((x) => x.id),
  };
}

export function kiemKhuyenMai(f: KhuyenMaiForm): { req: KhuyenMaiReq; loi: null } | { req: null; loi: Record<string, string> } {
  const l: Record<string, string> = {};
  if (!f.ten.trim()) l.ten = "Tên chương trình là bắt buộc";
  const ma = f.ma.trim().toUpperCase();
  if (ma && !/^[A-Z0-9_-]{1,50}$/.test(ma)) l.ma = "Mã chỉ gồm chữ A–Z, số 0–9, dấu gạch dưới và gạch ngang";
  let giaTri: number | null = null;
  if (f.loai === "phan_tram") {
    const v = soNhoNguyen(f.giaTri);
    if (!(v >= 1 && v <= 100)) l.giaTri = "Phần trăm giảm từ 1 đến 100";
    else giaTri = v;
  } else if (f.loai === "so_tien_co_dinh") {
    giaTri = kiemTien(l, "giaTri", f.giaTri, "Số tiền giảm", 1);
    if (giaTri == null && !l.giaTri) l.giaTri = "Nhập số tiền giảm";
  } else if (f.dichVuIds.length === 0) {
    l.dichVuIds = "Chọn ít nhất một dịch vụ được tặng";
  }
  if (f.doiTuong === "tour_cu_the" && f.tourIds.length === 0) l.tourIds = "Chọn ít nhất một tour";
  if (f.doiTuong === "tuyen_cu_the" && f.tuyenIds.length === 0) l.tuyenIds = "Chọn ít nhất một tuyến";
  let gioiHan: number | null = null;
  if (f.gioiHanLuot.trim()) {
    const v = soNhoNguyen(f.gioiHanLuot);
    if (!(v >= 1)) l.gioiHanLuot = "Giới hạn lượt dùng là số nguyên từ 1, hoặc để trống";
    else gioiHan = v;
  }
  if (!f.tuNgay) l.tuNgay = "Chọn ngày bắt đầu";
  if (!f.denNgay) l.denNgay = "Chọn ngày kết thúc";
  if (f.tuNgay && !ngayIsoHopLe(f.tuNgay)) l.tuNgay = MSG_NGAY_SAI;
  if (f.denNgay && !ngayIsoHopLe(f.denNgay)) l.denNgay = MSG_NGAY_SAI;
  if (f.tuNgay && f.denNgay && !l.tuNgay && !l.denNgay) {
    // ô ngày nhập dd/mm/yyyy, form giữ ISO; năm ngoài 2000–2100 cùng luật backend
    const nam = (s: string) => Number(s.split("-")[0]);
    if (nam(f.tuNgay) < 2000 || nam(f.tuNgay) > 2100) l.tuNgay = "Ngày không hợp lệ (năm từ 2000 đến 2100)";
    if (nam(f.denNgay) < 2000 || nam(f.denNgay) > 2100) l.denNgay = "Ngày không hợp lệ (năm từ 2000 đến 2100)";
    if (!l.tuNgay && !l.denNgay && f.denNgay < f.tuNgay) l.denNgay = "Đến ngày phải sau hoặc bằng Từ ngày";
  }
  if (Object.keys(l).length) return { req: null, loi: l };
  return {
    loi: null,
    req: {
      ten: f.ten.trim(), ma, loai: f.loai, giaTri, doiTuong: f.doiTuong, gioiHanLuot: gioiHan, dieuKien: f.dieuKien.trim(),
      tuNgay: f.tuNgay, denNgay: f.denNgay, trangThai: f.trangThai, tourIds: f.tourIds, tuyenIds: f.tuyenIds, dichVuIds: f.dichVuIds,
    },
  };
}

// Cột "Giá trị" của danh sách: -20% / -500.000 ₫ / tên dịch vụ tặng
export function kmGiaTri(k: KhuyenMai): string {
  if (k.loai === "phan_tram") return `-${k.giaTri}%`;
  if (k.loai === "so_tien_co_dinh") return `-${tien(k.giaTri ?? 0)}`;
  return k.dichVus.map((d) => d.ten).join(", ") || "—";
}

// "yyyy-mm-dd" → "dd/mm/yyyy"
export const ngayHienThi = (s: string) => s.split("-").reverse().join("/");

// Khuyến mại Ngừng hoặc hết hạn thì không tính vào "N chương trình đang chạy"
export const demDangChay = (ds: KhuyenMai[]) => ds.filter((k) => k.dangChay).length;

// Trường lỗi backend → khoá lỗi của form (backend đã dùng đúng tên trường của form nên đi thẳng)
export function loiPhong(loi: Record<string, string>, i: number, truong: "ten" | "sucChua" | "giaDem"): string | undefined {
  return loi[`phongs[${i}].${truong}`];
}
export function loiMon(loi: Record<string, string>, i: number, truong: "ten" | "gia"): string | undefined {
  return loi[`mons[${i}].${truong}`];
}
