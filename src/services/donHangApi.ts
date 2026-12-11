// Vòng 6 — thanh toán khi đặt tour (context/PRD.md AC-27). Public, không cần đăng nhập —
// cùng mức truy cập với dattourtuychinhApi.ts (đặt tour tùy chỉnh, vòng 2).
const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

export type PhuongThucThanhToan = "CHUYEN_KHOAN" | "VAN_PHONG" | "THE_QUOC_TE" | "QR_MB";

export type DonHangRequest = {
  tourId: string;
  ngayLichTrinhId: string;
  // Vòng 13 (AC-53, "Tùy chỉnh tour") — điểm kết thúc tuỳ chọn; thiếu = đi hết tour.
  ngayLichTrinhKetThucId?: string;
  ngayThamGia: string;
  // Vòng 11 (AC-45) — breakdown 3 loại khách.
  soNguoiLon: number;
  soTreEm: number;
  soTreDuoi2: number;
  phuongThuc: PhuongThucThanhToan;
  loaiThe?: "VISA_MC_JCB_UNIONPAY" | "AMEX" | null;
  noiPhatHanh?: "VIET_NAM" | "QUOC_TE" | null;
  hoTen: string;
  soDienThoai: string;
  email: string;
};

export type DonHangResponse = {
  maDon: string;
  tongTien: number;
  trangThai: string;
  soNguoiLon: number;
  soTreEm: number;
  soTreDuoi2: number;
};

// Lỗi 400 (validate) có message rõ ràng từ backend — hiển thị nguyên message đó thay vì
// "Yêu cầu thất bại" chung chung, cùng nguyên tắc LoiDatTourTuyChinh (dattourtuychinhApi.ts).
export class LoiDonHang extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Yêu cầu thất bại: ${res.status}`;
    try {
      const body = (await res.json()) as { message?: string };
      if (body?.message) message = body.message;
    } catch {
      // body không phải JSON hợp lệ (vd lỗi mạng/proxy) — giữ message mặc định
    }
    throw new LoiDonHang(res.status, message);
  }
  return res.json() as Promise<T>;
}

export function taoDonHang(req: DonHangRequest): Promise<DonHangResponse> {
  // Vòng 23 (AC-105): đặt tour trên Tour v2 — cùng payload v1, ngayLichTrinhId = id "ngày" mà /api/v2/public/tours/{id} trả về
  return fetch(`${API_URL}/api/v2/public/don-hang`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  }).then((res) => handle<DonHangResponse>(res));
}
