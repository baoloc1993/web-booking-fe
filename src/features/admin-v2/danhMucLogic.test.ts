import { describe, expect, it } from "vitest";
import { sacDichVu } from "./danhMucLogic";

describe("sacDichVu — chip loại dịch vụ (AC-97)", () => {
  it("Đưa đón sân bay xanh trời, Xe tour tím", () => {
    expect(sacDichVu("Đưa đón sân bay")).toBe("sky");
    expect(sacDichVu("  xe tour ")).toBe("violet");
  });
  it("tên khác → trung tính", () => {
    expect(sacDichVu("Thuê xe theo ngày")).toBe("neutral");
  });
});
