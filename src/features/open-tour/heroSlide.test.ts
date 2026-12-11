import { describe, expect, it } from "vitest";
import { isValidSlide } from "./heroSlide";

describe("isValidSlide — slide hỏng không được làm sập trang chủ", () => {
  const ok = { id: "1", ten: "Tour A", moTa: "mô tả", lichKhoiHanh: "Thứ 2", giaCapDoi: "1.500.000đ", giaTreEm: "1.000.000đ", giaTreDuoi2: null, ghiChu: null };

  it("nhận slide đúng kiểu (kể cả trường null)", () => {
    expect(isValidSlide(ok)).toBe(true);
    expect(isValidSlide({ ten: "x" })).toBe(true);
  });

  it("loại phần tử không phải object", () => {
    [null, undefined, 1, "str", true, [], 0].forEach((v) => expect(isValidSlide(v)).toBe(false));
  });

  it("loại slide thiếu tên hoặc tên sai kiểu", () => {
    expect(isValidSlide({})).toBe(false);
    expect(isValidSlide({ ten: ["a"] })).toBe(false);
    expect(isValidSlide({ ten: 5 })).toBe(false);
  });

  it("loại slide có trường chữ là object/mảng (React không render được object)", () => {
    expect(isValidSlide({ ...ok, moTa: { x: 1 } })).toBe(false);
    expect(isValidSlide({ ...ok, giaCapDoi: ["1"] })).toBe(false);
    expect(isValidSlide({ ...ok, ghiChu: { a: 1 } })).toBe(false);
  });

  it("loại slide có anhUrl không phải chuỗi (ảnh nền vòng 26)", () => {
    expect(isValidSlide({ ...ok, anhUrl: 12345 })).toBe(false);
    expect(isValidSlide({ ...ok, anhUrl: ["/a.png"] })).toBe(false);
    expect(isValidSlide({ ...ok, anhUrl: "/uploads/a.png" })).toBe(true);
    expect(isValidSlide({ ...ok, anhUrl: null })).toBe(true);
  });

  it("lọc mảng trộn chỉ giữ slide hợp lệ", () => {
    const mixed = [null, 1, "s", ok, { ...ok, moTa: {} }, [], { ten: "B" }];
    expect(mixed.filter(isValidSlide).map((s) => s.ten)).toEqual(["Tour A", "B"]);
  });
});
