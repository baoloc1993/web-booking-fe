import { describe, expect, it } from "vitest";
import { hetHan, muaNhan, ngayVN, vnd } from "./giaUi";
import { soGia } from "./DiemForm";

describe("giaUi (vòng 15)", () => {
  it("vnd: dấu chấm nghìn kiểu Việt, em bé 0đ vẫn hiện", () => {
    expect(vnd(4800000)).toBe("4.800.000 ₫");
    expect(vnd(0)).toBe("0 ₫");
    expect(vnd(999)).toBe("999 ₫");
    expect(vnd(1000000000000)).toBe("1.000.000.000.000 ₫");
  });
  it("ngayVN đổi ISO sang dd/mm/yyyy", () => {
    expect(ngayVN("2026-12-31")).toBe("31/12/2026");
  });
  it("hetHan: ngày quá khứ là hết hạn, hôm nay và tương lai thì không", () => {
    expect(hetHan("2000-01-01")).toBe(true);
    expect(hetHan("2999-12-31")).toBe(false);
    const h = new Date();
    const homNay = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}`;
    expect(hetHan(homNay)).toBe(false);
  });
  it("muaNhan", () => {
    expect(muaNhan("cao_diem")).toBe("Cao điểm");
  });
  it("soGia: dấu chấm/phẩy là dấu nghìn — '4.800.000' không thành 4.8", () => {
    expect(soGia("4.800.000")).toBe(4800000);
    expect(soGia("4,800,000")).toBe(4800000);
    expect(soGia("")).toBeNull();
    expect(Number.isNaN(soGia("1e30"))).toBe(true);
    expect(Number.isNaN(soGia("abc"))).toBe(true);
  });
});
