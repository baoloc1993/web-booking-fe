import type { MauTuyen, Thu, Tuyen, TuyenChang } from "../../services/adminV2Api";

// Logic thuần của Tuyến & Nốt (vòng 16) — tách khỏi giao diện để test được.

// 9 màu tuyến = đúng 9 token --color-route-* của Hệ Tuyến; DB lưu KHOÁ, không lưu hex (DECISIONS.md vòng 16).
export const MAU_TUYEN: { v: MauTuyen; nhan: string; tok: string }[] = [
  { v: "do", nhan: "Đỏ", tok: "--color-route-do" },
  { v: "vang", nhan: "Vàng", tok: "--color-route-vang" },
  { v: "hong", nhan: "Hồng", tok: "--color-route-hong" },
  { v: "xanh_bien", nhan: "Xanh biển", tok: "--color-route-xanh-bien" },
  { v: "tim", nhan: "Tím", tok: "--color-route-tim" },
  { v: "cam", nhan: "Cam", tok: "--color-route-cam" },
  { v: "xanh_la", nhan: "Xanh lá", tok: "--color-route-xanh-la" },
  { v: "bac", nhan: "Bạc", tok: "--color-route-bac" },
  { v: "nau", nhan: "Nâu", tok: "--color-route-nau" },
];
export const mauVar = (v: string) => `var(${(MAU_TUYEN.find((m) => m.v === v) ?? MAU_TUYEN[0]).tok})`;

export const THU: { v: Thu; nhan: string }[] = [
  { v: "t2", nhan: "T2" }, { v: "t3", nhan: "T3" }, { v: "t4", nhan: "T4" }, { v: "t5", nhan: "T5" },
  { v: "t6", nhan: "T6" }, { v: "t7", nhan: "T7" }, { v: "cn", nhan: "CN" },
];
export const thuNhan = (v: string) => THU.find((t) => t.v === v)?.nhan ?? v;

// Tổng giá tuyến = Σ giá bảng giá từng chặng + Điều chỉnh (±) — cộng vào cả 3 mức. Server cũng tính lại khi đọc.
export function tongGia(changs: Pick<TuyenChang, "giaNl" | "giaTe" | "giaEb">[], dieuChinh: number) {
  return changs.reduce(
    (s, c) => ({ nl: s.nl + c.giaNl, te: s.te + c.giaTe, eb: s.eb + c.giaEb }),
    { nl: dieuChinh, te: dieuChinh, eb: dieuChinh },
  );
}

// Chặng hở: điểm đến chặng n ≠ điểm đi chặng n+1 → CẢNH BÁO, không chặn (Authority chốt). Trả từng cặp hở.
export function changHo(changs: Pick<TuyenChang, "diemDenId" | "diemDenTen" | "diemDiId" | "diemDiTen">[]): string[] {
  const ho: string[] = [];
  for (let i = 0; i + 1 < changs.length; i++) {
    if (changs[i].diemDenId !== changs[i + 1].diemDiId) ho.push(`chặng ${i + 1} kết thúc ở ${changs[i].diemDenTen} nhưng chặng ${i + 2} bắt đầu ở ${changs[i + 1].diemDiTen}`);
  }
  return ho;
}

// ↑/↓: đổi chỗ hai chặng liền kề. Ngoài biên thì giữ nguyên.
export function doiCho<T>(ds: T[], i: number, huong: -1 | 1): T[] {
  const j = i + huong;
  if (i < 0 || i >= ds.length || j < 0 || j >= ds.length) return ds;
  const kq = ds.slice();
  [kq[i], kq[j]] = [kq[j], kq[i]];
  return kq;
}

// "-500.000" / "1,000" → số nguyên; rỗng → 0; sai → NaN. Dấu chấm/phẩy là dấu nghìn (bài học "300.000" thành 300 ở vòng 14).
export function soNguyenAm(s: string): number {
  const t = s.trim().replace(/[.,\s]/g, "");
  if (t === "" || t === "-") return t === "" ? 0 : NaN;
  return /^-?\d+$/.test(t) ? Number(t) : NaN;
}

export const GIO_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

// Tên nốt gợi ý = "Nốt <số nốt hiện có + 1>"
export const tenNotGoiY = (soNot: number) => `Nốt ${soNot + 1}`;

// Hai bản của cùng một Tuyến có giống nhau NGOÀI phần Nốt không (tên, màu, điều chỉnh, trạng thái, danh sách chặng theo thứ tự)?
// Dùng để biết version của server tăng chỉ vì Nốt đổi (an toàn nhận) hay vì người khác sửa Tuyến (phải để 409 báo).
export function giongNgoaiNot(a: Tuyen, b: Tuyen): boolean {
  return a.ten === b.ten && a.mau === b.mau && a.dieuChinhGia === b.dieuChinhGia && a.trangThai === b.trangThai &&
    a.changs.length === b.changs.length && a.changs.every((c, i) => c.id === b.changs[i].id);
}
