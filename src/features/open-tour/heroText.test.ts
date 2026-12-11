import { describe, expect, it } from "vitest";
import { giaGon, lichGon } from "./heroText";

describe("lichGon — nhãn ngày khởi hành gọn (AC-119)", () => {
  it("8 ngày như production → 2 ngày đầu + số ngày còn lại", () => {
    expect(lichGon("Ngày khởi hành cố định: 12/07/2026, 26/07/2026, 09/08/2026, 14/08/2026, 23/08/2026, 13/09/2026, 21/09/2026, 27/09/2026"))
      .toBe("Khởi hành 12/07, 26/07 +6 ngày");
  });
  it("1–2 ngày → liệt kê hết", () => {
    expect(lichGon("Ngày khởi hành cố định: 17/12/2026, 24/12/2026")).toBe("Khởi hành 17/12, 24/12");
    expect(lichGon("Ngày khởi hành cố định: 18/09/2026")).toBe("Khởi hành 18/09");
  });
  it("3 ngày → +1 ngày; ngày một chữ số được đệm 0", () => {
    expect(lichGon("1/7/2026, 5/7/2026, 9/7/2026")).toBe("Khởi hành 01/07, 05/07 +1 ngày");
  });
  it("không có ngày dd/mm/yyyy → giữ nguyên chữ gốc; rỗng → rỗng", () => {
    expect(lichGon("Thứ 2 hàng tuần")).toBe("Thứ 2 hàng tuần");
    expect(lichGon("")).toBe("");
    expect(lichGon(null)).toBe("");
  });
});

describe("giaGon — dòng giá gọn (AC-119)", () => {
  it("người lớn = trẻ em đều Miễn phí (V27 đổi chữ cũ thành 0) → không ghép 'Từ Miễn phí/khách'", () => {
    expect(giaGon({ giaCapDoi: "Miễn phí", giaTreEm: "Miễn phí" })).toEqual([{ nhan: "Người lớn & trẻ em", gia: "miễn phí" }]);
    expect(giaGon({ giaCapDoi: "1.000.000đ", giaTreEm: "Miễn phí" })).toEqual([
      { nhan: "Người lớn", gia: "1.000.000đ" }, { nhan: "Trẻ em", gia: "Miễn phí" },
    ]);
  });

  it("người lớn = trẻ em → 'Từ X/khách' + trẻ ≤2t miễn phí", () => {
    expect(giaGon({ giaCapDoi: "1.246.000đ", giaTreEm: "1.246.000đ", giaTreDuoi2: "Miễn phí" })).toEqual([
      { nhan: "Từ", gia: "1.246.000đ", sau: "/khách" },
      { nhan: "Trẻ ≤2t", gia: "miễn phí" },
    ]);
  });
  it("khác nhau → hai giá riêng; trẻ ≤2t có giá thì giữ giá", () => {
    expect(giaGon({ giaCapDoi: "1.500.000đ", giaTreEm: "1.000.000đ", giaTreDuoi2: "200.000đ" })).toEqual([
      { nhan: "Người lớn", gia: "1.500.000đ" },
      { nhan: "Trẻ em", gia: "1.000.000đ" },
      { nhan: "Trẻ ≤2t", gia: "200.000đ" },
    ]);
  });
  it("giá/lịch là SỐ (dữ liệu admin) không ném lỗi", () => {
    expect(giaGon({ giaCapDoi: 1500000, giaTreEm: 1500000, giaTreDuoi2: null })).toEqual([{ nhan: "Từ", gia: "1500000", sau: "/khách" }]);
    expect(lichGon(20260712)).toBe("20260712");
  });
  it("giá rỗng thì bỏ phần đó; rỗng hết → mảng rỗng", () => {
    expect(giaGon({ giaCapDoi: "1.500.000đ", giaTreEm: "", giaTreDuoi2: null })).toEqual([{ nhan: "Người lớn", gia: "1.500.000đ" }]);
    expect(giaGon({ giaCapDoi: null, giaTreEm: null, giaTreDuoi2: null })).toEqual([]);
  });
});
