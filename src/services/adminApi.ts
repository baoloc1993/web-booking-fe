const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";
const AUTH_KEY = "demotravel_admin_auth";

export type NgayLichTrinh = {
  thuTuNgay: number;
  tieuDe: string;
  anhUrl: string | null;
  mocGio: MocGio[];
};

export type MocGio = { thuTuMoc: number; gio: string; hoatDong: string; ghiChu: string | null };

export type DiemThamQuan = { ten: string; moTa: string | null; gia: string | null; anhUrl: string | null };

export type DiemDung = { ten: string; maQuocGia: string };

// Đổi từ object 3 field cố định sang mảng mục có mô tả riêng — 2026-08-24, xem
// demotravel-api/API.md mục 4 và migration V7__qa_bug_fixes.sql.
export type MucBangGia = { tieuDe: string; noiDungTieuDe: string; noiDungDoanVan: string[] };

export type AdminTourRequest = {
  tenTuyen: string;
  hanhTrinh: string;
  soNgay: number;
  soDem: number;
  diemKhoiHanh: string;
  diemThamGia: string | null;
  tanSuatKhoiHanh: string;
  ngonNguHdv: string;
  giaCoBanPerKhach: number;
  // Vòng 11 (AC-44) — 3 mức giá. giaCoBanPerKhach = "giá người lớn"; hai giá dưới
  // nullable (chưa nhập → API công khai trả default). Cho phép 0 (trẻ ≤2t).
  giaTreEm: number | null;
  giaTreDuoi2: number | null;
  anhUrl: string | null;
  bannerUrl: string | null;
  anhHanhTrinhUrl: string | null;
  youtubeUrl: string | null;
  lichTrinh: NgayLichTrinh[];
  diemThamQuan: DiemThamQuan[];
  diemDung: DiemDung[];
  bangGia: MucBangGia[];
};

export type AdminTourDetail = AdminTourRequest & { id: string };

export type AdminTourSummary = {
  id: string;
  tenTuyen: string;
  hanhTrinh: string;
  soNgay: number;
  soDem: number;
  diemKhoiHanh: string;
  tanSuatKhoiHanh: string;
  ngonNguHdv: string;
  anhUrl: string | null;
  bannerUrl: string | null;
  youtubeUrl: string | null;
};

export function getStoredAuth(): string | null {
  return localStorage.getItem(AUTH_KEY);
}

export function clearStoredAuth(): void {
  localStorage.removeItem(AUTH_KEY);
}

// Không có endpoint "login" riêng — thử gọi thẳng danh sách tour với header Basic,
// đúng/sai biết ngay qua status (AC-12).
export async function login(username: string, password: string): Promise<boolean> {
  const header = "Basic " + btoa(`${username}:${password}`);
  const res = await fetch(`${API_URL}/api/admin/tours`, { headers: { Authorization: header } });
  if (res.ok) {
    localStorage.setItem(AUTH_KEY, header);
    return true;
  }
  return false;
}

class AdminAuthError extends Error {}

// Lỗi mạng thật (mất kết nối/CORS/server sập) ném ra TypeError "Failed to fetch" của
// trình duyệt — không phải thứ hiện thẳng cho người dùng (dogfood vai edge phát hiện,
// vòng 5). Bọc lại thành thông báo tiếng Việt đúng khuôn DESIGN-SYSTEM.md §5.
async function safeFetch(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch {
    throw new Error("Không tải được dữ liệu, vui lòng thử lại");
  }
}

async function adminFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const auth = getStoredAuth();
  if (!auth) throw new AdminAuthError("Chưa đăng nhập");
  const res = await safeFetch(`${API_URL}${path}`, {
    ...init,
    headers: { ...(init?.headers ?? {}), Authorization: auth },
  });
  if (res.status === 401) {
    clearStoredAuth();
    throw new AdminAuthError("Phiên đăng nhập hết hạn");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message ?? `Yêu cầu thất bại: ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export { AdminAuthError };

export function fetchAdminTours(): Promise<AdminTourSummary[]> {
  return adminFetch<AdminTourSummary[]>("/api/admin/tours");
}

export function fetchAdminTourDetail(id: string): Promise<AdminTourDetail> {
  return adminFetch<AdminTourDetail>(`/api/admin/tours/${id}`);
}

export function createTour(req: AdminTourRequest): Promise<AdminTourDetail> {
  return adminFetch<AdminTourDetail>("/api/admin/tours", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
}

export function updateTour(id: string, req: AdminTourRequest): Promise<AdminTourDetail> {
  return adminFetch<AdminTourDetail>(`/api/admin/tours/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
}

export function deleteTour(id: string): Promise<void> {
  return adminFetch<void>(`/api/admin/tours/${id}`, { method: "DELETE" });
}

// ---- Slide banner (vòng 5, context/PRD.md AC-18..AC-22) ----

// Vòng 28: giá là SỐ ĐỒNG (null = không có giá); chỉ anhUrl, tenAnh, ten bắt buộc; ghiChu là nội bộ. Cùng bảng với CMS v2.
export type AdminSlideRequest = {
  anhUrl: string;
  tenAnh: string;
  ten: string;
  moTa: string | null;
  lichKhoiHanh: string | null;
  giaCapDoi: number | null;
  giaCaNhan: number | null;
  giaTreEm: number | null;
  giaTreDuoi2: number | null;
  ghiChu: string | null;
  trangThai: "hoat_dong" | "an";
};

export type AdminSlideDetail = AdminSlideRequest & { id: string; thuTu: number; nguoiDang: string; version: number };

export function fetchAdminSlides(): Promise<AdminSlideDetail[]> {
  return adminFetch<AdminSlideDetail[]>("/api/admin/slides");
}

export function fetchAdminSlideDetail(id: string): Promise<AdminSlideDetail> {
  return adminFetch<AdminSlideDetail>(`/api/admin/slides/${id}`);
}

export function createSlide(req: AdminSlideRequest): Promise<AdminSlideDetail> {
  return adminFetch<AdminSlideDetail>("/api/admin/slides", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
}

export function updateSlide(id: string, req: AdminSlideRequest): Promise<AdminSlideDetail> {
  return adminFetch<AdminSlideDetail>(`/api/admin/slides/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
}

export function deleteSlide(id: string): Promise<void> {
  return adminFetch<void>(`/api/admin/slides/${id}`, { method: "DELETE" });
}

export function moveSlide(id: string, huong: "len" | "xuong"): Promise<AdminSlideDetail[]> {
  return adminFetch<AdminSlideDetail[]>(`/api/admin/slides/${id}/thu-tu`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ huong }),
  });
}

// ---- Điểm đến yêu thích (CRM trang chủ, bug fix: UI có sẵn nhưng thiếu CMS) ----

export type AdminDestinationRequest = {
  thanhPho: string;
  soTour: string;
  vung: string;
  anhUrl: string;
  slug: string;
  noiDung: string[];
};

export type AdminDestinationDetail = AdminDestinationRequest & { id: string; thuTu: number };

export function fetchAdminDestinations(): Promise<AdminDestinationDetail[]> {
  return adminFetch<AdminDestinationDetail[]>("/api/admin/destinations");
}

export function fetchAdminDestinationDetail(id: string): Promise<AdminDestinationDetail> {
  return adminFetch<AdminDestinationDetail>(`/api/admin/destinations/${id}`);
}

export function createDestination(req: AdminDestinationRequest): Promise<AdminDestinationDetail> {
  return adminFetch<AdminDestinationDetail>("/api/admin/destinations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
}

export function updateDestination(id: string, req: AdminDestinationRequest): Promise<AdminDestinationDetail> {
  return adminFetch<AdminDestinationDetail>(`/api/admin/destinations/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
}

export function deleteDestination(id: string): Promise<void> {
  return adminFetch<void>(`/api/admin/destinations/${id}`, { method: "DELETE" });
}

export function moveDestination(id: string, huong: "len" | "xuong"): Promise<AdminDestinationDetail[]> {
  return adminFetch<AdminDestinationDetail[]>(`/api/admin/destinations/${id}/thu-tu`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ huong }),
  });
}

// Trả về ĐƯỜNG DẪN TƯƠNG ĐỐI (vd "/uploads/xxx.jpg") — cùng quy ước với Tour.anhUrl đã
// có từ vòng 1, để lưu DB đúng dạng cũ. Ghép URL đầy đủ để hiển thị dùng imageUrl() ở
// services/tourApi.ts.
export async function uploadImage(file: File): Promise<string> {
  const auth = getStoredAuth();
  if (!auth) throw new AdminAuthError("Chưa đăng nhập");
  const form = new FormData();
  form.append("file", file);
  const res = await safeFetch(`${API_URL}/api/admin/uploads`, {
    method: "POST",
    headers: { Authorization: auth },
    body: form,
  });
  if (res.status === 401) {
    clearStoredAuth();
    throw new AdminAuthError("Phiên đăng nhập hết hạn");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message ?? "Upload thất bại");
  }
  const data = (await res.json()) as { url: string };
  return data.url;
}

// ---- Đơn hàng (vòng 6, context/PRD.md AC-28/AC-29) ----

export type AdminDonHangTrangThai = "CHO_XAC_NHAN" | "DA_THANH_TOAN" | "DA_HUY";

export type AdminDonHangDetail = {
  id: string;
  maDon: string;
  tenTour: string;
  hoTen: string;
  soDienThoai: string;
  email: string;
  phuongThuc: string;
  tongTien: number;
  trangThai: AdminDonHangTrangThai;
  taoLuc: string;
  // Vòng 11 (AC-45) — breakdown 3 loại khách (đơn cũ: soNguoiLon = soKhach).
  soNguoiLon: number;
  soTreEm: number;
  soTreDuoi2: number;
  // Vòng 13 (AC-53) — số ngày thực tế đi khi đơn bị rút ngắn qua /customize-tour;
  // null = đi hết tour (không rút ngắn).
  soNgayThucTe: number | null;
};

export function fetchAdminDonHang(): Promise<AdminDonHangDetail[]> {
  return adminFetch<AdminDonHangDetail[]>("/api/admin/don-hang");
}

export function updateDonHangTrangThai(id: string, trangThai: AdminDonHangTrangThai): Promise<AdminDonHangDetail> {
  return adminFetch<AdminDonHangDetail>(`/api/admin/don-hang/${id}/trang-thai`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ trangThai }),
  });
}
