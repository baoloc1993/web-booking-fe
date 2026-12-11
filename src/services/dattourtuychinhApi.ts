const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

export type DatTourTuyChinhRequest = {
  tourId: string;
  ngayLichTrinhId: string;
  ngayKhoiHanh: string;
  // Vòng 11 (AC-44) — breakdown 3 loại khách. `soKhach` cũ vẫn nhận được (backend coi
  // = người lớn) cho màn legacy `tour-detail` (route đã comment out).
  soKhach?: number;
  soNguoiLon?: number;
  soTreEm?: number;
  soTreDuoi2?: number;
};

export type DatTourTuyChinhResponse = {
  id: string;
  tourId: string;
  ngayLichTrinhId: string;
  ngayKhoiHanh: string;
  soKhach: number;
  soNguoiLon: number;
  soTreEm: number;
  soTreDuoi2: number;
  tongGia: number;
};

// Lỗi 400 (validate) có message rõ ràng từ backend (vd "Điểm tham gia không thuộc tour
// này") — hiển thị nguyên message đó thay vì "Yêu cầu thất bại" chung chung, để khách biết
// cần đổi lựa chọn chứ không phải bấm "Thử lại" vô ích (phát hiện bug-hunter pha P).
export class LoiDatTourTuyChinh extends Error {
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
    throw new LoiDatTourTuyChinh(res.status, message);
  }
  return res.json() as Promise<T>;
}

export function guiYeuCauDatTourTuyChinh(req: DatTourTuyChinhRequest): Promise<DatTourTuyChinhResponse> {
  return fetch(`${API_URL}/api/dat-tour-tuy-chinh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  }).then((res) => handle<DatTourTuyChinhResponse>(res));
}
