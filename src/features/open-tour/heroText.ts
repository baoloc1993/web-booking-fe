// Chữ banner gọn (vòng 26, AC-119): chỉ đổi cách HIỂN THỊ dữ liệu slide, không đổi API (DECISIONS.md vòng 26).

const NGAY = /\b(\d{1,2})\/(\d{1,2})\/\d{4}\b/g;

/**
 * "Ngày khởi hành cố định: 12/07/2026, 26/07/2026, …" (8 ngày) → "Khởi hành 12/07, 26/07 +6 ngày".
 * 1–2 ngày → liệt kê hết; chuỗi không có ngày dạng dd/mm/yyyy ("Thứ 2 hàng tuần") → giữ nguyên.
 */
export function lichGon(lich: string | number | null | undefined): string {
  // API có thể trả số (dữ liệu admin) — ép chuỗi để không ném lỗi làm mất cả banner (dogfood vòng 26, breaker)
  const goc = String(lich ?? "").trim();
  const ngay = [...goc.matchAll(NGAY)].map((m) => `${m[1].padStart(2, "0")}/${m[2].padStart(2, "0")}`);
  if (ngay.length === 0) return goc;
  if (ngay.length <= 2) return `Khởi hành ${ngay.join(", ")}`;
  return `Khởi hành ${ngay[0]}, ${ngay[1]} +${ngay.length - 2} ngày`;
}

export interface PhanGia {
  nhan: string;
  gia: string;
  sau?: string;
}

/**
 * Giá người lớn = trẻ em → [{ "Từ", X, "/khách" }]; khác nhau → người lớn + trẻ em riêng; có giá trẻ ≤2t → thêm phần đó.
 * Giá rỗng thì bỏ phần đó; rỗng hết → mảng rỗng (không vẽ dòng giá).
 */
type Gia = string | number | null | undefined;

export function giaGon(s: { giaCapDoi?: Gia; giaTreEm?: Gia; giaTreDuoi2?: Gia }): PhanGia[] {
  const nl = String(s.giaCapDoi ?? "").trim();
  const te = String(s.giaTreEm ?? "").trim();
  const eb = String(s.giaTreDuoi2 ?? "").trim();
  const out: PhanGia[] = [];
  const mienPhi = (v: string) => v.toLocaleLowerCase("vi") === "miễn phí";
  if (nl && nl === te && mienPhi(nl)) {
    // V27 đổi chữ "Miễn phí" cũ thành 0 → API trả "Miễn phí": đừng ghép thành "Từ Miễn phí/khách"
    out.push({ nhan: "Người lớn & trẻ em", gia: "miễn phí" });
  } else if (nl && nl === te) {
    out.push({ nhan: "Từ", gia: nl, sau: "/khách" });
  } else {
    if (nl) out.push({ nhan: "Người lớn", gia: nl });
    if (te) out.push({ nhan: "Trẻ em", gia: te });
  }
  if (eb) out.push({ nhan: "Trẻ ≤2t", gia: eb.toLocaleLowerCase("vi") === "miễn phí" ? "miễn phí" : eb });
  return out;
}
