import { clearStoredAuth, getStoredAuth } from "./adminApi";

// CMS v2 (vòng 14) — client riêng cho /api/v2/admin/**. Chỉ mượn phần xác thực dùng chung
// (cùng tài khoản admin, AC-54): getStoredAuth/clearStoredAuth. Không mượn adminFetch của v1.
const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

export type TrangThaiChung = "hoat_dong" | "ngung";
export type TrangThaiXe = "dang_chay" | "bao_tri" | "ngung";
export type LoaiDiem = "don_tra" | "tham_quan" | "nghi" | "an_uong" | "trung_chuyen" | "chung";

export type DichVu = { version: number; id: string; ma: string; ten: string; trangThai: TrangThaiChung };
export type DichVuReq = { ten: string; ma: string; trangThai: TrangThaiChung };

export type LoaiXe = {
  version: number; id: string; ten: string; soCho: number; dichVuId: string; dichVuTen: string;
  dichVuTrangThai: TrangThaiChung; trangThai: TrangThaiChung;
};
export type LoaiXeReq = { ten: string; soCho: number | null; dichVuId: string; trangThai: TrangThaiChung };

export type Xe = {
  version: number; id: string; bienKiemSoat: string; hangXe: string | null; loaiXeId: string; loaiXeTen: string;
  soGhe: number; soDangKiem: string | null; hanDangKiem: string | null; giayDangKiemUrl: string | null; trangThai: TrangThaiXe;
};
// Vòng 30 (AC-134): Hãng xe + Số ghế bắt buộc; giấy đăng kiểm là một đường dẫn /uploads/… (ảnh hoặc PDF)
export type XeReq = {
  bienKiemSoat: string; hangXe: string; loaiXeId: string; soGhe: number;
  soDangKiem: string; hanDangKiem: string | null; giayDangKiemUrl: string | null; trangThai: TrangThaiXe;
};
export type XeNot = {
  id: string; tuyenId: string; tuyenTen: string; mau: string; ten: string; gioXuatPhat: string;
  cacThu: string[]; trangThai: TrangThaiChung; gheTrong: number;
};

export type Diem = {
  version: number; id: string; ma: string; ten: string; loaiDiem: LoaiDiem; quocGia: string; thanhPho: string;
  diaChi: string | null; viDo: number | null; kinhDo: number | null; moTa: string | null;
  anhBiaUrl: string | null; giaTu: number | null; giaDen: number | null; trangThai: TrangThaiChung; anh: string[];
};
export type DiemReq = {
  ten: string; loaiDiem: LoaiDiem; quocGia: string; thanhPho: string; diaChi: string;
  viDo: number | null; kinhDo: number | null; moTa: string; anhBiaUrl: string | null;
  giaTu: number | null; giaDen: number | null; trangThai: TrangThaiChung; anh: string[];
};

export type MuaApDung = "ca_nam" | "cao_diem" | "thap_diem";
export type ChangTomTat = { id: string; ten: string; trangThai: TrangThaiChung };
export type BangGia = {
  version: number; id: string; ten: string; dichVuId: string; dichVuTen: string; dichVuTrangThai: TrangThaiChung;
  loaiXeId: string; loaiXeTen: string; loaiXeTrangThai: TrangThaiChung; loaiXeSoCho: number;
  giaNl: number; giaTe: number; giaEb: number; muaApDung: MuaApDung; tuNgay: string; denNgay: string;
  trangThai: TrangThaiChung; changDung: ChangTomTat[];
  tourDung: { id: string; ten: string; trangThai: string }[]; // vòng 30 (C6): tour dùng bảng giá làm giá bán hoặc add-on
};
export type BangGiaReq = {
  ten: string; dichVuId: string; loaiXeId: string; giaNl: number; giaTe: number; giaEb: number;
  muaApDung: MuaApDung; tuNgay: string; denNgay: string; trangThai: TrangThaiChung;
};

export type Chang = {
  version: number; id: string; ten: string; tenSuaTay: boolean;
  diemDiId: string; diemDiTen: string; diemDiMa: string; diemDiTrangThai: TrangThaiChung;
  diemDenId: string; diemDenTen: string; diemDenMa: string; diemDenTrangThai: TrangThaiChung;
  dichVuId: string; dichVuTen: string; dichVuTrangThai: TrangThaiChung;
  loaiXeId: string; loaiXeTen: string; loaiXeTrangThai: TrangThaiChung; loaiXeSoCho: number;
  soGhe: number;
  bangGiaId: string; bangGiaTen: string; bangGiaTrangThai: TrangThaiChung;
  giaNl: number; giaTe: number; giaEb: number; muaApDung: MuaApDung; tuNgay: string; denNgay: string;
  trangThai: TrangThaiChung;
};
export type ChangReq = {
  ten: string; diemDiId: string; diemDenId: string; dichVuId: string; loaiXeId: string;
  soGhe: number | null; bangGiaId: string; trangThai: TrangThaiChung;
};

// Lỗi từ API. Backend trả 400/409 gắn với một ô dưới dạng "<field>: <nội dung>" → tách ra để
// viền đỏ đúng ô (AC-59c). Lỗi không gắn ô (vd 409 chặn xoá, 404) giữ nguyên trong message.
export class V2Error extends Error {
  status: number;
  field: string | null;
  constructor(status: number, message: string) {
    const m = /^([A-Za-z][A-Za-z0-9_.[\]]*): (.*)$/s.exec(message);
    super(m ? m[2] : message);
    this.status = status;
    this.field = m ? m[1] : null;
  }
}

// 401 = phiên hết hạn: xoá thông tin đăng nhập, để RequireAdminV2 đẩy về màn đăng nhập.
export class V2AuthError extends Error {}

const MSG_MANG = "Không tải được dữ liệu, vui lòng thử lại";
const MSG_MANG_GHI = "Không lưu được, kiểm tra kết nối rồi thử lại";

async function v2Fetch<T>(path: string, init?: RequestInit): Promise<T> {
  const auth = getStoredAuth();
  if (!auth) throw new V2AuthError("Chưa đăng nhập");
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers: { ...(init?.headers ?? {}), Authorization: auth } });
  } catch {
    throw new V2Error(0, init?.method && init.method !== "GET" ? MSG_MANG_GHI : MSG_MANG);
  }
  if (res.status === 401) {
    clearStoredAuth();
    throw new V2AuthError("Phiên đăng nhập hết hạn");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    // 5xx: không đưa thông điệp kỹ thuật của server ra cho người dùng
    const ghi = !!init?.method && init.method !== "GET";
    throw new V2Error(res.status, res.status >= 500 ? (ghi ? MSG_MANG_GHI : MSG_MANG) : (body?.message ?? MSG_MANG));
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

const JSON_HDR = { "Content-Type": "application/json" };
const B = "/api/v2/admin";

function crud<T, R>(seg: string) {
  return {
    list: () => v2Fetch<T[]>(`${B}/${seg}`),
    get: (id: string) => v2Fetch<T>(`${B}/${seg}/${id}`),
    create: (req: R) => v2Fetch<T>(`${B}/${seg}`, { method: "POST", headers: JSON_HDR, body: JSON.stringify(req) }),
    // Khoá lạc quan (AC-80): Sửa và Đổi trạng thái phải gửi lại `version` đã đọc; lệch → 409 "version: …"
    update: (id: string, req: R, version: number) =>
      v2Fetch<T>(`${B}/${seg}/${id}`, { method: "PUT", headers: JSON_HDR, body: JSON.stringify({ ...req, version }) }),
    setStatus: (id: string, trangThai: string, version: number) =>
      v2Fetch<T>(`${B}/${seg}/${id}/trang-thai`, { method: "PUT", headers: JSON_HDR, body: JSON.stringify({ trangThai, version }) }),
    remove: (id: string) => v2Fetch<void>(`${B}/${seg}/${id}`, { method: "DELETE" }),
  };
}

export const dichVuApi = crud<DichVu, DichVuReq>("dich-vu");
export const loaiXeApi = crud<LoaiXe, LoaiXeReq>("loai-xe");
export const xeApi = {
  ...crud<Xe, XeReq>("xe"),
  // Khối "Nốt đang gán xe này" ở trang chi tiết Xe (vòng 30)
  nots: (id: string) => v2Fetch<XeNot[]>(`${B}/xe/${id}/not`),
};
export const diemApi = crud<Diem, DiemReq>("diem");
export const bangGiaApi = crud<BangGia, BangGiaReq>("bang-gia");
export const changApi = crud<Chang, ChangReq>("chang");

// ---- Slide banner (vòng 28, AC-127..AC-130) — DÙNG CHUNG bảng hero_slide với /api/admin/slides (v1) ----
// Giá là SỐ ĐỒNG (null = không có giá); ghiChu là nội bộ (không ra banner); PUT bắt buộc `version` (409 khi lệch).
export type TrangThaiSlide = "hoat_dong" | "an";
export type Slide = {
  version: number; id: string; thuTu: number; anhUrl: string; tenAnh: string; ten: string;
  moTa: string | null; lichKhoiHanh: string | null;
  giaCapDoi: number | null; giaTreEm: number | null; giaTreDuoi2: number | null; giaCaNhan: number | null;
  ghiChu: string | null; trangThai: TrangThaiSlide; nguoiDang: string;
};
export type SlideReq = {
  anhUrl: string; tenAnh: string; ten: string; moTa: string | null; lichKhoiHanh: string | null;
  giaCapDoi: number | null; giaTreEm: number | null; giaTreDuoi2: number | null; giaCaNhan: number | null;
  ghiChu: string | null; trangThai: TrangThaiSlide;
};
export const slideApi = {
  ...crud<Slide, SlideReq>("slides"),
  // Đổi vị trí là sắp xếp (không phải sửa nội dung) nên không cần version; trả lại cả danh sách đã xếp
  move: (id: string, huong: "len" | "xuong") =>
    v2Fetch<Slide[]>(`${B}/slides/${id}/thu-tu`, { method: "PUT", headers: JSON_HDR, body: JSON.stringify({ huong }) }),
};

// Vòng 22 (AC-101): 5MB → 10MB cho upload v2 (ảnh chụp điện thoại hay 3–8MB); upload v1 vẫn 5MB.
export const ANH_TOI_DA = 10 * 1024 * 1024;
export const MSG_ANH_HEIC = "Ảnh HEIC của iPhone chưa hỗ trợ — chuyển sang JPEG rồi tải lại";

// Trả đường dẫn tương đối "/uploads/xxx" (dev proxy same-origin như ảnh v1).
// `giayTo` (vòng 30): ô Giấy đăng kiểm của Xe nhận thêm PDF — các ô ảnh khác vẫn chỉ nhận ảnh.
export async function uploadAnh(file: File, giayTo = false): Promise<string> {
  if (/^image\/(heic|heif)$/.test(file.type) || /\.(heic|heif)$/i.test(file.name)) throw new V2Error(400, MSG_ANH_HEIC);
  const hopLe = /^image\/(jpeg|png|webp|gif)$/.test(file.type) || (giayTo && file.type === "application/pdf");
  if (!hopLe) throw new V2Error(400, giayTo ? "Chỉ nhận ảnh JPEG, PNG, WebP, GIF hoặc PDF" : "Chỉ nhận ảnh JPEG, PNG, WebP hoặc GIF");
  if (file.size > ANH_TOI_DA) throw new V2Error(400, "File quá lớn (tối đa 10MB)");
  const fd = new FormData();
  fd.append("file", file);
  try {
    const r = await v2Fetch<{ url: string }>(`${B}/uploads${giayTo ? "?cho=giay-to" : ""}`, { method: "POST", body: fd });
    return r.url;
  } catch (e) {
    // "Không lưu được" dễ bị hiểu là lưu cả form (dogfood rushed vòng 28)
    if (e instanceof V2Error && (e.status === 0 || e.status >= 500)) throw new V2Error(e.status, "Không tải được ảnh lên, kiểm tra kết nối rồi thử lại");
    throw e;
  }
}

// ---- Tuyến & Nốt (vòng 16, AC-65..AC-69) ----
export type MauTuyen = "do" | "vang" | "hong" | "xanh_bien" | "tim" | "cam" | "xanh_la" | "bac" | "nau";
export type Thu = "t2" | "t3" | "t4" | "t5" | "t6" | "t7" | "cn";

export type TuyenChang = {
  thuTu: number; id: string; ten: string; trangThai: TrangThaiChung;
  diemDiId: string; diemDiTen: string; diemDenId: string; diemDenTen: string;
  giaNl: number; giaTe: number; giaEb: number;
  soTour: number; // số tour đang dùng chặng này trong tuyến — để cảnh báo trước khi gỡ (AC-73d)
};
export type Not = {
  id: string; tuyenId: string; ten: string; gioXuatPhat: string; xeId: string; bienKiemSoat: string;
  xeTrangThai: TrangThaiXe; gheTrong: number; cacThu: Thu[]; trangThai: TrangThaiChung;
};
export type Tuyen = {
  version: number; id: string; ten: string; mau: MauTuyen; dieuChinhGia: number; trangThai: TrangThaiChung;
  soChang: number; soNot: number; tongNl: number; tongTe: number; tongEb: number;
  changs: TuyenChang[]; nots: Not[];
  tourDung: { id: string; ten: string; trangThai: "nhap" | "da_xuat_ban" | "ngung_ban" }[];
};
// changIds theo THỨ TỰ hiển thị; server đánh số lại liên tục từ 1
export type TuyenReq = { ten: string; mau: MauTuyen; dieuChinhGia: number; changIds: string[]; trangThai: TrangThaiChung };
export type NotReq = { ten: string; gioXuatPhat: string; xeId: string; cacThu: Thu[]; trangThai: TrangThaiChung };

export const tuyenApi = {
  ...crud<Tuyen, TuyenReq>("tuyen"),
  // Nốt là tài nguyên con của Tuyến — không có đường nào đứng ngoài tuyến
  createNot: (tuyenId: string, req: NotReq) =>
    v2Fetch<Not>(`${B}/tuyen/${tuyenId}/not`, { method: "POST", headers: JSON_HDR, body: JSON.stringify(req) }),
  updateNot: (tuyenId: string, notId: string, req: NotReq) =>
    v2Fetch<Not>(`${B}/tuyen/${tuyenId}/not/${notId}`, { method: "PUT", headers: JSON_HDR, body: JSON.stringify(req) }),
  removeNot: (tuyenId: string, notId: string) => v2Fetch<void>(`${B}/tuyen/${tuyenId}/not/${notId}`, { method: "DELETE" }),
};

// ---- Tour v2 (vòng 17, AC-70..AC-74) ----
export type TrangThaiTour = "nhap" | "da_xuat_ban" | "ngung_ban";
export type CheDoGio = "khung_gio" | "moc_buoc";
export type TourDong = {
  id: string; ten: string; anhBiaUrl: string | null; soTuyen: number; soNgay: number | null; soDem: number | null; trangThai: TrangThaiTour;
};
export type TourTomTat = { id: string; ten: string; trangThai: TrangThaiTour };
export type ThamChieu = { id: string; ten: string; trangThai: TrangThaiChung };
export type MocGio = { gio: string; hoatDong: string; ghiChu: string | null };
export type TourChangRes = {
  tuyenId: string; tuyenTen: string; tuyenMau: MauTuyen; changId: string; tenGoc: string; trangThaiChang: TrangThaiChung;
  thu: Thu; tenOverride: string | null; anhBiaUrl: string | null; diemDiId: string; diemDiTen: string;
  diemDenId: string; diemDenTen: string; mocGios: MocGio[];
};
export type DiemTrongTour = { id: string; ten: string; loaiDiem: LoaiDiem; trangThai: TrangThaiChung; tuDong: boolean };
export type Tour = {
  version: number; id: string; ten: string; diemXuatPhat: ThamChieu | null; diemThamGia: string | null; moTa: string | null;
  anhHanhTrinhUrl: string | null; anhBiaUrl: string | null; anhBannerUrl: string | null; linkYoutube: string | null;
  soNgay: number | null; soDem: number | null; tanSuat: string | null; cheDoGio: CheDoGio;
  mocGioBatDau: string | null; buocNhayPhut: number | null; gios: string[]; gioKhoiHanh: string[];
  bangGia: { id: string; ten: string; trangThai: TrangThaiChung; giaNl: number; giaTe: number; giaEb: number } | null;
  dichVu: ThamChieu | null; loaiXe: ThamChieu | null; phuThuPhongDon: number; trangThai: TrangThaiTour;
  tuyens: { id: string; ten: string; mau: MauTuyen; trangThai: TrangThaiChung; soChang: number; tongNl: number; tongTe: number; tongEb: number }[];
  tongNl: number; tongTe: number; tongEb: number;
  changs: TourChangRes[]; diemDuLich: DiemTrongTour[]; diemDung: DiemTrongTour[];
  bangGiaNoiDung: { tieuDe: string; moTa: string | null; noiDung: string }[];
  addons: {
    dichVuId: string; dichVuTen: string; dichVuTrangThai: TrangThaiChung; bangGiaId: string; bangGiaTen: string;
    bangGiaTrangThai: TrangThaiChung; giaNl: number; giaTe: number; giaEb: number;
  }[];
  addonLuuTru: AddonLuuTruRes[]; // vòng 18
};
export type TourReq = {
  ten: string; diemXuatPhatId: string | null; diemThamGia: string | null; moTa: string | null;
  anhHanhTrinhUrl: string | null; anhBiaUrl: string | null; anhBannerUrl: string | null; linkYoutube: string | null;
  soNgay: number | null; soDem: number | null; tanSuat: string | null; cheDoGio: CheDoGio;
  gios: string[]; mocGioBatDau: string | null; buocNhayPhut: number | null;
  bangGiaId: string | null; dichVuId: string | null; loaiXeId: string | null; phuThuPhongDon: number;
  tuyenIds: string[];
  changs: { tuyenId: string; changId: string; thu: Thu; tenOverride: string | null; anhBiaUrl: string | null; mocGios: MocGio[] }[];
  diemDuLichIds: string[]; diemDungIds: string[];
  bangGiaNoiDung: { tieuDe: string; moTa: string | null; noiDung: string }[];
  addons: { dichVuId: string; bangGiaId: string | null }[];
  // vòng 18: khách sạn (khachSanId + phongId) hoặc nhà hàng (nhaHangId + monIds). Luôn gửi mảng — thiếu = server giữ nguyên
  addonLuuTru: AddonLuuTruReq[];
  trangThai: TrangThaiTour;
};

export type TourTuyChon = {
  diem: Diem[]; dichVu: DichVu[]; loaiXe: LoaiXe[]; bangGia: BangGia[]; tuyen: Tuyen[]; khachSan: KhachSan[]; nhaHang: NhaHang[];
};
// Thiếu mảng nào coi là rỗng — wizard không sập vì một nguồn vắng mặt
export function chuanHoaTuyChon(r: Partial<TourTuyChon> | null | undefined): TourTuyChon {
  return {
    diem: r?.diem ?? [], dichVu: r?.dichVu ?? [], loaiXe: r?.loaiXe ?? [], bangGia: r?.bangGia ?? [],
    tuyen: r?.tuyen ?? [], khachSan: r?.khachSan ?? [], nhaHang: r?.nhaHang ?? [],
  };
}

export const tourApi = {
  list: () => v2Fetch<TourDong[]>(`${B}/tour`),
  get: (id: string) => v2Fetch<Tour>(`${B}/tour/${id}`),
  create: (req: TourReq) => v2Fetch<Tour>(`${B}/tour`, { method: "POST", headers: JSON_HDR, body: JSON.stringify(req) }),
  update: (id: string, req: TourReq, version: number) =>
    v2Fetch<Tour>(`${B}/tour/${id}`, { method: "PUT", headers: JSON_HDR, body: JSON.stringify({ ...req, version }) }),
  remove: (id: string) => v2Fetch<void>(`${B}/tour/${id}`, { method: "DELETE" }),
  // Vòng 19 (AC-84c): một request thay 7 GET lẻ khi mở wizard; mỗi mảng y hệt endpoint list tương ứng
  tuyChon: async (): Promise<TourTuyChon> => {
    const r = await v2Fetch<Partial<TourTuyChon>>(`${B}/tour/tuy-chon`);
    return chuanHoaTuyChon(r);
  },
};

// ---- Khách sạn · Nhà hàng · Khuyến mại (vòng 18, AC-75..AC-79) ----
export type NguonOta = "khong_ket_noi" | "agoda" | "booking" | "truc_tiep";
export type LoaiHinh = "nha_hang" | "quan_ca_phe";
export type LoaiKm = "phan_tram" | "so_tien_co_dinh" | "tang_dich_vu";
export type DoiTuongKm = "toan_he_thong" | "tour_cu_the" | "tuyen_cu_the";

// Tour đang dùng khách sạn/nhà hàng làm add-on. `dong` = tên loại phòng / các món đã chọn.
export type TourDungLuuTru = { tourId: string; ten: string; trangThai: TrangThaiTour; soNgay: number | null; soDem: number | null; dong: string };

export type KhachSanPhong = { id: string; ten: string; sucChua: number; giaDem: number; soTour: number };
export type KhachSan = {
  version: number; id: string; ten: string; thanhPho: string; diaChi: string | null; hangSao: number; phuPhiTreEm: number;
  phuThuPhongDon: number; nguonOta: NguonOta; maOta: string | null; dongBoOta: string; anhBiaUrl: string | null;
  moTa: string | null; trangThai: TrangThaiChung; phongs: KhachSanPhong[]; anh: string[]; tourDung: TourDungLuuTru[];
};
export type KhachSanReq = {
  ten: string; thanhPho: string; diaChi: string; hangSao: number; phuPhiTreEm: number; phuThuPhongDon: number;
  nguonOta: NguonOta; maOta: string; anhBiaUrl: string | null; moTa: string; trangThai: TrangThaiChung;
  phongs: { id?: string; ten: string; sucChua: number; giaDem: number }[]; anh: string[];
};

export type NhaHangMon = { id: string; ten: string; gia: number; soTour: number };
export type NhaHang = {
  version: number; id: string; ten: string; thanhPho: string; loaiHinh: LoaiHinh; soMon: number; anhBiaUrl: string | null;
  moTa: string | null; trangThai: TrangThaiChung; mons: NhaHangMon[]; tourDung: TourDungLuuTru[];
};
export type NhaHangReq = {
  ten: string; thanhPho: string; loaiHinh: LoaiHinh; anhBiaUrl: string | null; moTa: string; trangThai: TrangThaiChung;
  mons: { id?: string; ten: string; gia: number }[];
};

export type KhuyenMai = {
  version: number; id: string; ten: string; ma: string | null; loai: LoaiKm; giaTri: number | null; doiTuong: DoiTuongKm;
  gioiHanLuot: number | null; dieuKien: string | null; tuNgay: string; denNgay: string; trangThai: TrangThaiChung;
  dangChay: boolean; hetHan: boolean;
  tours: { id: string; ten: string; trangThai: TrangThaiTour }[];
  tuyens: ThamChieu[]; dichVus: ThamChieu[];
};
export type KhuyenMaiReq = {
  ten: string; ma: string; loai: LoaiKm; giaTri: number | null; doiTuong: DoiTuongKm; gioiHanLuot: number | null;
  dieuKien: string; tuNgay: string; denNgay: string; trangThai: TrangThaiChung;
  tourIds: string[]; tuyenIds: string[]; dichVuIds: string[];
};

// Add-on lưu trú của Tour: khách sạn có ĐÚNG MỘT phòng, nhà hàng có ≥1 món. Giá đọc từ dòng phòng/món.
export type AddonLuuTruRes = {
  loai: "khach_san" | "nha_hang"; id: string; ten: string; trangThai: TrangThaiChung;
  phongId: string | null; phongTen: string | null; sucChua: number | null; giaDem: number | null;
  mons: { id: string; ten: string; gia: number }[];
};
export type AddonLuuTruReq = { khachSanId?: string; phongId?: string; nhaHangId?: string; monIds?: string[] };

export const khachSanApi = crud<KhachSan, KhachSanReq>("khach-san");
export const nhaHangApi = crud<NhaHang, NhaHangReq>("nha-hang");
export const khuyenMaiApi = crud<KhuyenMai, KhuyenMaiReq>("khuyen-mai");

// ---- Đại lý · Cấu hình Đại lý · Booking (vòng 24, AC-109..AC-114) ----
export type HangDaiLy = "chien_luoc" | "tieu_chuan" | "ctv";
export type DaiLy = {
  version: number; id: string; ma: string; ten: string; hang: HangDaiLy; maSoThue: string | null; nguoiDaiDien: string;
  thiTruong: string; soDienThoai: string; email: string; diaChi: string; tyLeChietKhau: number; hanMucCongNo: number;
  thoiHanThanhToan: number; ghiChu: string | null; trangThai: TrangThaiChung; congNo: number; soBookingQuaHan: number; soBooking: number;
};
export type DaiLyReq = {
  ma: string; ten: string; hang: HangDaiLy; maSoThue: string; nguoiDaiDien: string; thiTruong: string; soDienThoai: string;
  email: string; diaChi: string; tyLeChietKhau: number | null; hanMucCongNo: number | null; thoiHanThanhToan: number | null;
  ghiChu: string; trangThai: TrangThaiChung;
};
export const daiLyApi = crud<DaiLy, DaiLyReq>("dai-ly");

export type CauHinh = {
  chietKhau: { chienLuoc: number; tieuChuan: number; ctv: number; choPhepRieng: boolean; phamVi: "ve" | "toan_bo" | "ve_dich_vu"; thoiDiemChot: "tao" | "thanh_toan" };
  giuCho: { soNgayToiDa: number; soKhachToiDa: number; truocKhoiHanhToiThieu: number; khiHetHan: "tu_huy" | "thong_bao"; canhBao24h: boolean };
  huyTour: { truoc30: number; tu15Den29: number; tu7Den14: number; duoi7: number };
  khoiHanh: { soKhachToiThieu: number; chotTruoc: number; canhBaoChuaDu: boolean; tuHuy: boolean };
  thanhToan: { hanTruocKhoiHanh: number; canNgayDuoi: number; laiCham: number; phuongThuc: "ck_the" | "chi_ck" };
  hoanTien: { soNgayXuLy: number; phiXuLy: number; phuongThuc: "goc" | "chuyen_khoan"; capDuyet: "admin" | "ke_toan" };
  vanHanh: { hanBoSungNgaySinh: number; donVi: "truoc_khoi_hanh" | "sau_dat"; emailXacNhan: boolean; ghiNhatKy: boolean; lyDoDoiCk: boolean };
};
// version = -1 khi chưa ai lưu (đang dùng mặc định của bản thiết kế); lần lưu đầu gửi lại -1
export type CauHinhRes = { cauHinh: CauHinh; macDinh: boolean; version: number };
export const cauHinhApi = {
  get: () => v2Fetch<CauHinhRes>(`${B}/cau-hinh-dai-ly`),
  save: (cauHinh: CauHinh, version: number) =>
    v2Fetch<CauHinhRes>(`${B}/cau-hinh-dai-ly`, { method: "PUT", headers: JSON_HDR, body: JSON.stringify({ cauHinh, version }) }),
};

export type NguonBooking = "dai_ly" | "khach_tu_dat";
export type KenhBooking = "website_b2b" | "tong_dai" | "ota" | "cong_khach_hang";
export type HinhThucBooking = "tour" | "doan";
export type LoaiGia = "nguoi_lon" | "tre_em_ghe" | "tre_em_khong_ghe" | "em_be";
export type TrangThaiBooking = "giu_cho" | "cho_thanh_toan" | "xac_nhan" | "hoan_tat" | "da_huy";
export type TrangThaiTt = "chua" | "mot_phan" | "du" | "qua_han" | "hoan_tien";
export type KhachBooking = {
  hoTen: string; ngaySinh: string | null; gioiTinh: "nam" | "nu" | "khac" | null; loaiGia: LoaiGia;
  soDienThoai: string | null; hoChieu: string | null; yeuCau: string | null;
};
export type Booking = {
  version: number; id: string; ma: string; nguon: NguonBooking; daiLy: ThamChieu | null; kenh: KenhBooking; hinhThuc: HinhThucBooking;
  tour: { id: string; ten: string; trangThai: string } | null; ngayKhoiHanh: string | null;
  tuyen: ThamChieu | null; not: ThamChieu | null; ngayDi: string | null; diemLen: ThamChieu | null; diemXuong: ThamChieu | null;
  changTu: number | null; changDen: number | null;
  nguoiDatTen: string; nguoiDatSdt: string; nguoiDatEmail: string | null; khach: (KhachBooking & { thuTu: number })[]; soKhach: number;
  tongGoc: number; phuThu: number; chietKhau: number; maKhuyenMai: string | null; tongThanhToan: number; hanThanhToan: string | null;
  phuongThuc: "chuyen_khoan" | "the" | null; trangThaiTt: TrangThaiTt; trangThai: TrangThaiBooking; phiHuy: number | null;
  ghiChu: string | null; nhatKy: string | null; maDonHang: string | null; quaHan: boolean; canhBaoKhoiHanh: boolean;
  hetHanGiuCho: string | null; taoLuc: string;
};
export type BookingReq = {
  khoaChongTrung?: string; nguon: NguonBooking; daiLyId: string | null; kenh: KenhBooking | null; hinhThuc: HinhThucBooking;
  tourId: string | null; ngayKhoiHanh: string | null; tuyenId: string | null; notId: string | null; ngayDi: string | null;
  diemLenId: string | null; diemXuongId: string | null; khach: KhachBooking[];
  nguoiDatTen: string; nguoiDatSdt: string; nguoiDatEmail: string | null;
  tongGoc: number; phuThu: number; chietKhau: number | null; lyDoDoiCk: string | null; maKhuyenMai: string | null;
  hanThanhToan: string | null; phuongThuc: "chuyen_khoan" | "the" | null; trangThaiTt: TrangThaiTt; trangThai: TrangThaiBooking;
  ghiChu: string | null;
};
export type LocBooking = Partial<Record<"q" | "nguon" | "hinhThuc" | "daiLyId" | "kenh" | "trangThai" | "trangThaiTt" | "tuNgay" | "denNgay", string>>;
export type ThongKeBooking = { tong: number; khachTuDat: number; choXuLy: number; daThanhToan: number; noQuaHan: number; soQuaHan: number; tongGiaTri: number };
export type ChoTrong = { soGhe: number; conTrong: number; changDiQua: string[] };

const qs = (o: Record<string, string | number | null | undefined>) =>
  Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== "").map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join("&");

export const bookingApi = {
  list: (loc: LocBooking = {}) => v2Fetch<Booking[]>(`${B}/booking${qs(loc) ? "?" + qs(loc) : ""}`),
  thongKe: () => v2Fetch<ThongKeBooking>(`${B}/booking/thong-ke`),
  get: (id: string) => v2Fetch<Booking>(`${B}/booking/${id}`),
  create: (req: BookingReq) => v2Fetch<Booking>(`${B}/booking`, { method: "POST", headers: JSON_HDR, body: JSON.stringify(req) }),
  update: (id: string, req: BookingReq, version: number) =>
    v2Fetch<Booking>(`${B}/booking/${id}`, { method: "PUT", headers: JSON_HDR, body: JSON.stringify({ ...req, version }) }),
  goiYGia: (p: { hinhThuc: HinhThucBooking; tourId?: string | null; tuyenId?: string | null; diemLenId?: string | null; diemXuongId?: string | null; nl: number; te: number; eb: number }) =>
    v2Fetch<{ tongGoc: number }>(`${B}/booking/goi-y-gia?${qs(p)}`),
  choTrong: (p: { tuyenId: string; notId: string; ngayDi: string; diemLenId: string; diemXuongId: string; boQuaBookingId?: string | null }) =>
    v2Fetch<ChoTrong>(`${B}/booking/cho-trong?${qs(p)}`),
};
