import { describe, it, expect, vi, afterEach } from "vitest";
import { fetchTours, fetchTourDetail } from "./tourApi";

/**
 * Luồng lõi AC-5 (ARCHITECTURE §7 bước 4): API lỗi phải khiến service ném Error rõ ràng
 * để UI hiện "Không tải được dữ liệu, vui lòng thử lại" — không được nuốt lỗi và trả về
 * dữ liệu rỗng/giả, vì đó là chỗ dễ khiến người dùng tưởng "chưa có tour nào" trong khi
 * thực ra API đang lỗi (hai trạng thái khác nhau, xử lý khác nhau ở AC-5).
 */
describe("tourApi", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fetchTours trả về danh sách khi API 200", async () => {
    const mockTours = [{ id: "1", tenTuyen: "Tuyến Đỏ" }];
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockTours),
      }),
    );

    const result = await fetchTours();

    expect(result).toEqual(mockTours);
  });

  it("fetchTours ném Error khi API trả lỗi (không nuốt lỗi thành danh sách rỗng)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.resolve({}),
      }),
    );

    await expect(fetchTours()).rejects.toThrow(/500/);
  });

  it("fetchTourDetail ném Error khi tour không tồn tại (404)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: () => Promise.resolve({}),
      }),
    );

    await expect(fetchTourDetail("khong-ton-tai")).rejects.toThrow(/404/);
  });
});
