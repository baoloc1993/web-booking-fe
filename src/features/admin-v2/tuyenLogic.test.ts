import { describe, expect, it } from "vitest";
import { changHo, doiCho, mauVar, MAU_TUYEN, soNguyenAm, tenNotGoiY, tongGia, GIO_RE } from "./tuyenLogic";

const c = (di: string, den: string, nl = 0) => ({ diemDiId: di, diemDiTen: di.toUpperCase(), diemDenId: den, diemDenTen: den.toUpperCase(), giaNl: nl, giaTe: nl / 2, giaEb: 0 });

describe("tuyenLogic (vòng 16)", () => {
  it("tongGia: cộng 3 mức + điều chỉnh vào cả ba (khớp bản thiết kế: 1.5tr + 4.8tr + 3.8tr = 10.1tr)", () => {
    const t = tongGia([c("a", "b", 1_500_000), c("b", "c", 4_800_000), c("c", "d", 3_800_000)], 0);
    expect(t.nl).toBe(10_100_000);
    expect(t.te).toBe(5_050_000);
    expect(t.eb).toBe(0);
  });
  it("tongGia: tuyến rỗng = điều chỉnh; điều chỉnh âm trừ đúng", () => {
    expect(tongGia([], 250_000)).toEqual({ nl: 250_000, te: 250_000, eb: 250_000 });
    expect(tongGia([c("a", "b", 1_000_000)], -100_000).nl).toBe(900_000);
  });
  it("changHo: chỉ báo cặp hở, không báo tuyến liền mạch, không báo tuyến 0–1 chặng", () => {
    expect(changHo([c("a", "b"), c("b", "c"), c("c", "d")])).toEqual([]);
    expect(changHo([c("a", "b"), c("x", "c")])).toEqual(["chặng 1 kết thúc ở B nhưng chặng 2 bắt đầu ở X"]);
    expect(changHo([c("a", "b")])).toEqual([]);
    expect(changHo([])).toEqual([]);
  });
  it("doiCho: đổi chỗ hai chặng liền kề, ngoài biên giữ nguyên, không đổi mảng gốc", () => {
    const g = [1, 2, 3];
    expect(doiCho(g, 1, -1)).toEqual([2, 1, 3]);
    expect(doiCho(g, 1, 1)).toEqual([1, 3, 2]);
    expect(doiCho(g, 0, -1)).toBe(g);
    expect(doiCho(g, 2, 1)).toBe(g);
    expect(g).toEqual([1, 2, 3]);
  });
  it("soNguyenAm: âm/dương/0, dấu chấm phẩy là dấu nghìn, rác → NaN", () => {
    expect(soNguyenAm("-500.000")).toBe(-500000);
    expect(soNguyenAm("200,000")).toBe(200000);
    expect(soNguyenAm("")).toBe(0);
    expect(soNguyenAm("0")).toBe(0);
    expect(Number.isNaN(soNguyenAm("1e30"))).toBe(true);
    expect(Number.isNaN(soNguyenAm("abc"))).toBe(true);
    expect(Number.isNaN(soNguyenAm("-"))).toBe(true);
    expect(Number.isNaN(soNguyenAm("--5"))).toBe(true);
  });
  it("GIO_RE: HH:MM hợp lệ, 25:99 và 7:30 thì không", () => {
    expect(GIO_RE.test("07:30")).toBe(true);
    expect(GIO_RE.test("23:59")).toBe(true);
    expect(GIO_RE.test("25:99")).toBe(false);
    expect(GIO_RE.test("7:30")).toBe(false);
  });
  it("9 màu tuyến khớp đúng 9 token --color-route-* và tên nốt gợi ý = số nốt + 1", () => {
    expect(MAU_TUYEN).toHaveLength(9);
    expect(mauVar("xanh_bien")).toBe("var(--color-route-xanh-bien)");
    expect(mauVar("khong-co")).toBe("var(--color-route-do)");
    expect(tenNotGoiY(0)).toBe("Nốt 1");
    expect(tenNotGoiY(4)).toBe("Nốt 5");
  });
});
