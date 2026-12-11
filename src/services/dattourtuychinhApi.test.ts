import { describe, it, expect, vi, afterEach } from "vitest";
import { guiYeuCauDatTourTuyChinh } from "./dattourtuychinhApi";

/**
 * Luồng lõi MỚI của vòng 2 (ARCHITECTURE.md §6, §7): gửi yêu cầu đặt tour tùy chỉnh — lần
 * đầu tiên frontend ghi dữ liệu thật xuống server (không chỉ đọc). Kiểm hai điều: request
 * gửi đúng endpoint/method/body (client không được tự đổi hình dạng payload), và lỗi HTTP
 * phải ném ra thành Error để component xử lý — không được nuốt lỗi và coi như thành công.
 */
describe("dattourtuychinhApi", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("guiYeuCauDatTourTuyChinh gọi đúng endpoint POST /api/dat-tour-tuy-chinh với đúng body", async () => {
    const req = {
      tourId: "tour-1",
      ngayLichTrinhId: "ngay-1",
      ngayKhoiHanh: "2026-09-01",
      soKhach: 3,
    };
    const mockResponse = {
      id: "yc-1",
      tourId: "tour-1",
      ngayLichTrinhId: "ngay-1",
      ngayKhoiHanh: "2026-09-01",
      soKhach: 3,
      tongGia: 135000,
    };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: () => Promise.resolve(mockResponse),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await guiYeuCauDatTourTuyChinh(req);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/api/dat-tour-tuy-chinh");
    expect(options.method).toBe("POST");
    expect(options.headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(options.body)).toEqual(req);
    expect(result).toEqual(mockResponse);
  });

  it("guiYeuCauDatTourTuyChinh ném Error khi API trả lỗi (không nuốt lỗi thành thành công giả)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: () => Promise.resolve({ message: "Điểm tham gia không thuộc tour này" }),
      }),
    );

    await expect(
      guiYeuCauDatTourTuyChinh({
        tourId: "tour-1",
        ngayLichTrinhId: "ngay-khac-tour",
        ngayKhoiHanh: "2026-09-01",
        soKhach: 2,
      }),
    ).rejects.toThrow(/Điểm tham gia không thuộc tour này/);
  });

  it("guiYeuCauDatTourTuyChinh ném Error khi server lỗi 500", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.resolve({}),
      }),
    );

    await expect(
      guiYeuCauDatTourTuyChinh({
        tourId: "tour-1",
        ngayLichTrinhId: "ngay-1",
        ngayKhoiHanh: "2026-09-01",
        soKhach: 2,
      }),
    ).rejects.toThrow(/500/);
  });
});
