// Chip loại dịch vụ ở danh sách Loại xe (vòng 22, AC-97): Đưa đón sân bay = xanh trời, Xe tour = tím; tên khác → trung tính.
export function sacDichVu(ten: string): "sky" | "violet" | "neutral" {
  const t = ten.trim().toLowerCase();
  if (t === "đưa đón sân bay") return "sky";
  if (t === "xe tour") return "violet";
  return "neutral";
}
