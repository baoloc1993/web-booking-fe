import type { OpenTourBanner } from "../../services/tourApi";

const isText = (v: unknown) => v == null || typeof v === "string" || typeof v === "number";

/**
 * Slide do admin nhập, API có thể trả phần tử hỏng ([null], trường là object/mảng). Chỉ nhận slide có chữ
 * hợp lệ — phần còn lại bỏ qua để không sập cả trang chủ (dogfood vòng 25, breaker).
 */
export function isValidSlide(s: unknown): s is OpenTourBanner {
  if (!s || typeof s !== "object") return false;
  const b = s as Record<string, unknown>;
  return (
    typeof b.ten === "string" &&
    ["moTa", "lichKhoiHanh", "giaCapDoi", "giaTreEm", "giaTreDuoi2", "ghiChu"].every((k) => isText(b[k])) &&
    // vòng 26: anhUrl làm ảnh nền — không phải chuỗi thì imageUrl() ném lỗi, mất cả banner (dogfood breaker)
    (b.anhUrl == null || typeof b.anhUrl === "string")
  );
}
