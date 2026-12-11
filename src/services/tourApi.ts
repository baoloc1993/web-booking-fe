const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

export type TourSummary = {
  id: string;
  tenTuyen: string;
  hanhTrinh: string;
  soNgay: number;
  soDem: number;
  diemKhoiHanh: string;
  tanSuatKhoiHanh: string;
  // Vòng 23: web khách đọc CMS v2 — v2 không có ngôn ngữ HDV, API trả null (dòng này ẩn trên thẻ)
  ngonNguHdv: string | null;
  anhUrl: string | null;
  bannerUrl?: string | null;
  youtubeUrl?: string | null;
  videoUrl?: string | null;
};

export type MocGio = { gio: string; hoatDong: string; ghiChu: string | null };
export type NgayLichTrinh = {
  id: string;
  thuTuNgay: number;
  tieuDe: string;
  anhUrl?: string | null;
  mocGio: MocGio[];
};
export type DiemThamQuan = {
  ten: string;
  moTa: string | null;
  gia: string | null;
  anhUrl: string | null;
  thongTin?: string | null;
};
export type BangGiaMuc = { tieuDe: string; noiDungTieuDe: string; noiDungDoanVan: string[] };
export type DiemDung = { ten: string; maQuocGia: string };

export type TourDetail = TourSummary & {
  anhHanhTrinhUrl?: string | null;
  giaCoBanPerKhach: number;
  // Vòng 11 (AC-44) — API luôn trả giá hiệu lực (tour cũ NULL → giaTreEm = giá người lớn,
  // giaTreDuoi2 = 0). giaCoBanPerKhach = "giá người lớn".
  giaTreEm: number;
  giaTreDuoi2: number;
  diemThamGia?: string | null;
  lichTrinh: NgayLichTrinh[];
  diemThamQuan: DiemThamQuan[];
  bangGia: BangGiaMuc[];
  diemDung: DiemDung[];
};

// Vòng 12 (AC-48) — lỗi mang `status` để FE rẽ nhánh khuôn "Không tìm thấy tour" (404)
// khỏi khuôn "Không tải được dữ liệu" (mất mạng/500). Mất mạng → `fetch` reject
// `TypeError` TRƯỚC khi vào đây (không có `.status`).
export class LoiTourApi extends Error {
  status: number;
  constructor(status: number) {
    super(`Yêu cầu thất bại: ${status}`);
    this.status = status;
  }
}

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    throw new LoiTourApi(res.status);
  }
  return res.json() as Promise<T>;
}

// Vòng 23 (AC-104): web khách đọc CMS v2 qua /api/v2/public/** — response cùng hình dạng DTO v1
// (server quy đổi), nên chỉ đổi đường dẫn; API v1 /api/tours, /api/open-tour/** vẫn chạy cho admin v1.
export function fetchTours(): Promise<TourSummary[]> {
  return fetch(`${API_URL}/api/v2/public/tours`).then((res) => handle<TourSummary[]>(res));
}

// AC-37 (vòng 8) — tỷ giá quy đổi 1 VND sang từng tiền tệ đích.
export type TyGiaResponse = {
  tyGia: Record<string, number>;
  capNhatLuc: string | null;
  macDinh: boolean;
};

export function fetchTyGia(): Promise<TyGiaResponse> {
  return fetch(`${API_URL}/api/ty-gia`).then((res) => handle<TyGiaResponse>(res));
}

export type OpenTourBanner = {
  id: string;
  ten: string;
  moTa: string;
  lichKhoiHanh: string;
  // Vòng 28: banner đọc màn Slide banner — giá trống = null (banner bỏ dòng đó), ghi chú là nội bộ nên luôn null
  giaCapDoi: string | null;
  giaCaNhan: string | null;
  giaTreEm: string | null;
  giaTreDuoi2: string | null;
  ghiChu: string | null;
  anhUrl: string;
};

export function fetchTourDetail(id: string): Promise<TourDetail> {
  return fetch(`${API_URL}/api/v2/public/tours/${id}`).then((res) => handle<TourDetail>(res));
}

export function fetchBanners(): Promise<OpenTourBanner[]> {
  // Path "hero-slides", KHÔNG "banners" — ad-blocker chặn cứng ở tầng network cho path
  // chứa "banners" (`DECISIONS.md` 2026-08-25).
  return fetch(`${API_URL}/api/v2/public/hero-slides`).then((res) => handle<OpenTourBanner[]>(res));
}

export type OpenTourDestination = {
  id: string;
  thanhPho: string;
  soTour: string;
  vung: string;
  anhUrl: string;
  slug: string;
};

// Vòng 23: v2 không có bài viết — noiDung rỗng, thay bằng danh sách tour đi qua thành phố
export type OpenTourDestinationDetail = OpenTourDestination & { noiDung: string[]; tours?: TourSummary[] };

export function fetchDestinations(): Promise<OpenTourDestination[]> {
  return fetch(`${API_URL}/api/v2/public/destinations`).then((res) => handle<OpenTourDestination[]>(res));
}

export function fetchDestinationDetail(slug: string): Promise<OpenTourDestinationDetail> {
  return fetch(`${API_URL}/api/v2/public/destinations/${slug}`).then((res) => handle<OpenTourDestinationDetail>(res));
}

export function imageUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("/images/") || path.startsWith("/tours/")) {
    return path;
  }
  return `${API_URL}${path}`;
}
