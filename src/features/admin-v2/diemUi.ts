import type { LoaiDiem } from "../../services/adminV2Api";
import type { SacChip } from "./cmsUi";

// Hàm thuần của Điểm / Khách sạn / Nhà hàng (vòng 22, AC-96..AC-102): danh sách chọn, bản đồ nhúng, chip loại.

// 6 quốc gia của bản thiết kế (ô chọn "Quốc gia *").
export const QUOC_GIA_THIET_KE = ["Nhật Bản", "Hàn Quốc", "Đài Loan", "Thái Lan", "Việt Nam", "Pháp"];
// 7 thành phố của bản thiết kế (ô chọn "Thành phố / Địa danh *").
export const THANH_PHO_THIET_KE = ["Osaka", "Kyoto", "Tokyo", "Nara", "Hiroshima", "Kobe", "Nagoya"];

/** Gộp danh sách mẫu (giữ thứ tự) với các giá trị có trong dữ liệu (xếp theo bảng chữ cái, bỏ trùng và trống). */
export function gopDanhSach(mau: string[], ...them: (string | null | undefined)[][]): string[] {
  const kq = [...mau];
  const co = new Set(mau);
  const moi: string[] = [];
  for (const ds of them) {
    for (const v of ds) {
      const t = (v ?? "").trim();
      if (t && !co.has(t)) { co.add(t); moi.push(t); }
    }
  }
  moi.sort((a, b) => a.localeCompare(b, "vi"));
  return [...kq, ...moi];
}

function soToaDo(v: number | string | null | undefined): number | null {
  if (v == null) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const t = v.trim().replace(",", ".");
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}

/** Cả hai toạ độ hợp lệ (vĩ độ -90..90, kinh độ -180..180) thì trả cặp số, ngược lại null. */
export function toaDoHopLe(vi: number | string | null | undefined, kinh: number | string | null | undefined): { viDo: number; kinhDo: number } | null {
  const a = soToaDo(vi), b = soToaDo(kinh);
  if (a == null || b == null || a < -90 || a > 90 || b < -180 || b > 180) return null;
  return { viDo: a, kinhDo: b };
}

/**
 * URL bản đồ Google nhúng miễn phí (không API key). Có toạ độ hợp lệ → dùng toạ độ; không có → dùng
 * "địa chỉ, thành phố, quốc gia" (cần có địa chỉ); không có gì → null (khung giữ chỗ).
 */
export function urlBanDo(p: { viDo?: number | string | null; kinhDo?: number | string | null; diaChi?: string | null; thanhPho?: string | null; quocGia?: string | null }): string | null {
  const td = toaDoHopLe(p.viDo, p.kinhDo);
  let q: string;
  if (td) q = `${td.viDo},${td.kinhDo}`;
  else if ((p.diaChi ?? "").trim()) q = [p.diaChi, p.thanhPho, p.quocGia].map((s) => (s ?? "").trim()).filter(Boolean).join(", ");
  else return null;
  return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&output=embed`;
}

// Chip loại điểm (bản thiết kế): Thăm quan tím, Nghỉ cam, Ăn uống hổ phách, Trung chuyển / Đón trả / Chung xám.
export const SAC_LOAI_DIEM: Record<LoaiDiem, SacChip> = {
  tham_quan: "purple", nghi: "orange", an_uong: "amber", trung_chuyen: "gray", don_tra: "gray", chung: "gray",
};
export const NHAN_CHIP_LOAI_DIEM: Record<LoaiDiem, string> = {
  tham_quan: "Thăm quan", nghi: "Nghỉ", an_uong: "Ăn uống", trung_chuyen: "Trung chuyển", don_tra: "Đón/Trả", chung: "Chung",
};

// Chip đồng bộ OTA (Khách sạn): "Đã đồng bộ" xanh lá, "Lỗi đồng bộ" đỏ, còn lại xám.
export function sacDongBoOta(v: string): SacChip {
  const t = v.trim().toLowerCase();
  if (t === "đã đồng bộ") return "success";
  if (t.startsWith("lỗi")) return "danger";
  return "gray";
}

// Chip loại hình (Nhà hàng): Nhà hàng cam, Quán cà phê xanh ngọc, lạ → trung tính.
export function sacLoaiHinh(v: string): SacChip {
  if (v === "nha_hang") return "orange";
  if (v === "quan_ca_phe") return "teal";
  return "neutral";
}
