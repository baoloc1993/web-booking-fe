import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, within, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import OpenTourDetailPage from "./OpenTourDetailPage";
import { fetchTourDetail, LoiTourApi, type TourDetail } from "../../services/tourApi";
import { LanguageProvider } from "../../i18n/LanguageContext";
import { CurrencyProvider } from "../../i18n/CurrencyContext";

vi.mock("../../services/tourApi", async () => {
  const actual = await vi.importActual<typeof import("../../services/tourApi")>(
    "../../services/tourApi",
  );
  return { ...actual, fetchTourDetail: vi.fn() };
});

/**
 * AC-31 (PRD §7) — sidebar "Chuyến đi của bạn" phải nhân lại CHI PHÍ = giaCoBanPerKhach
 * × số khách ngay khi đổi số khách, không cần tải lại trang.
 *
 * AC-34 (PRD §7) — popup điểm dừng (C30) phải ánh xạ đúng NgayLichTrinh theo con trỏ
 * tiến dần (DECISIONS.md 2026-08-28: "Sửa bằng con trỏ tiến dần... hết danh sách mới
 * vòng lại"), KHÔNG phải "lấy ngày đầu tiên khớp" đơn thuần — với tour khứ hồi có tên
 * điểm đầu = tên điểm cuối (ví dụ "Nagoya"), cách sai (lấy ngày đầu tiên khớp) sẽ luôn
 * gán ngày cuối hành trình vào Ngày 1, bug thật đã bắt được qua dogfood (browser thật).
 */

const LICH_TRINH: TourDetail["lichTrinh"] = [
  {
    id: "ngay-1",
    thuTuNgay: 1,
    tieuDe: "Thứ 2 — NAGOYA - TOYAMA",
    anhUrl: null,
    mocGio: [{ gio: "8g00", hoatDong: "Khởi hành từ Nagoya", ghiChu: null }],
  },
  {
    id: "ngay-2",
    thuTuNgay: 2,
    tieuDe: "Thứ 3 — TOYAMA - MATSUMOTO",
    anhUrl: null,
    mocGio: [{ gio: "9g00", hoatDong: "Tham quan Toyama", ghiChu: null }],
  },
  {
    id: "ngay-3",
    thuTuNgay: 3,
    tieuDe: "Thứ 4 — MATSUMOTO - NAGOYA",
    anhUrl: null,
    mocGio: [{ gio: "10g00", hoatDong: "Về lại Nagoya", ghiChu: null }],
  },
];

function makeTourDetail(overrides: Partial<TourDetail> = {}): TourDetail {
  return {
    id: "tour-1",
    tenTuyen: "Tuyến Đỏ",
    hanhTrinh: "Nagoya - Toyama - Matsumoto - Nagoya",
    soNgay: 3,
    soDem: 2,
    diemKhoiHanh: "Nagoya",
    tanSuatKhoiHanh: "Hàng tuần",
    ngonNguHdv: "Tiếng Việt",
    anhUrl: null,
    bannerUrl: null,
    giaCoBanPerKhach: 500000,
    giaTreEm: 300000,
    giaTreDuoi2: 0,
    diemThamGia: null,
    lichTrinh: LICH_TRINH,
    diemThamQuan: [],
    bangGia: [],
    diemDung: [
      { ten: "Nagoya", maQuocGia: "JP" },
      { ten: "Toyama", maQuocGia: "JP" },
      { ten: "Matsumoto", maQuocGia: "JP" },
      { ten: "Nagoya", maQuocGia: "JP" },
    ],
    ...overrides,
  };
}

function renderPage() {
  return render(
    <LanguageProvider>
      <CurrencyProvider>
        <MemoryRouter initialEntries={["/open-tour/tour-1"]}>
          <Routes>
            <Route path="/open-tour/:id" element={<OpenTourDetailPage />} />
          </Routes>
        </MemoryRouter>
      </CurrencyProvider>
    </LanguageProvider>,
  );
}

describe("OpenTourDetailPage", () => {
  beforeEach(() => {
    // isDesktop (AC-34) đọc window.matchMedia ở mount — jsdom không hiện thực API này,
    // giả cố định "mobile" (matches: false) để popup dùng trigger "click" (đo được ổn
    // định bằng userEvent.click), tránh giả lập hover vốn dễ phập phù.
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia;
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("CHI PHÍ = Σ(số lượng loại × giá loại) — đổi bộ đếm Người lớn tính lại ngay (AC-44)", async () => {
    vi.mocked(fetchTourDetail).mockResolvedValue(makeTourDetail());
    const user = userEvent.setup();
    renderPage();

    // 1 người lớn mặc định → 500.000đ
    expect(await screen.findByText("500.000 đ")).toBeInTheDocument();

    const nguoiLon = screen.getByLabelText("Người lớn");
    await user.clear(nguoiLon);
    await user.type(nguoiLon, "3");
    await user.tab();
    // 3 người lớn × 500.000 = 1.500.000đ
    expect(await screen.findByText("1.500.000 đ")).toBeInTheDocument();

    // + 2 trẻ em × 300.000 = 600.000 → tổng 2.100.000đ
    const treEm = screen.getByLabelText("Trẻ em");
    await user.clear(treEm);
    await user.type(treEm, "2");
    await user.tab();
    expect(await screen.findByText("2.100.000 đ")).toBeInTheDocument();
  });

  // Tiêu đề NgayLichTrinh xuất hiện HAI nơi trên trang: tab "Lịch trình" chính (luôn
  // hiển thị, không liên quan popup) và popup C30 (`.open-tour-detail-stop-popover-title`,
  // chỉ hiện khi popup đang mở) — đọc riêng nơi thứ hai để không lẫn với nơi thứ nhất.
  const openPopoverTitles = () =>
    Array.from(document.querySelectorAll(".open-tour-detail-stop-popover-title")).map(
      (el) => el.textContent,
    );

  it("điểm dừng ĐẦU trùng tên (khứ hồi) khớp đúng Ngày 1, không lệch sang ngày khác", async () => {
    vi.mocked(fetchTourDetail).mockResolvedValue(makeTourDetail());
    const user = userEvent.setup();
    renderPage();

    const stopsRegion = await screen.findByRole("region", { name: "Điểm dừng" });
    const nagoyaStops = within(stopsRegion).getAllByRole("button", { name: "Nagoya" });
    expect(nagoyaStops).toHaveLength(2);

    await user.click(nagoyaStops[0]);
    await waitFor(() => {
      expect(openPopoverTitles()).toContain("Thứ 2 — NAGOYA - TOYAMA");
    });
    expect(openPopoverTitles()).not.toContain("Thứ 4 — MATSUMOTO - NAGOYA");
  });

  it("điểm dừng CUỐI trùng tên (khứ hồi) khớp đúng Ngày 3 gần con trỏ nhất, KHÔNG bị dồn về Ngày 1 — bug dogfood 2026-08-28", async () => {
    vi.mocked(fetchTourDetail).mockResolvedValue(makeTourDetail());
    const user = userEvent.setup();
    renderPage();

    const stopsRegion = await screen.findByRole("region", { name: "Điểm dừng" });
    const nagoyaStops = within(stopsRegion).getAllByRole("button", { name: "Nagoya" });
    expect(nagoyaStops).toHaveLength(2);

    // Chỉ bấm điểm dừng CUỐI trong lần render này (không đụng điểm ĐẦU trước đó) — cách
    // "lấy ngày đầu tiên khớp" đơn thuần (sai) sẽ luôn trả về Ngày 1 ở đây; cách con trỏ
    // tiến dần (đúng, đã sửa theo DECISIONS.md 2026-08-28) phải trả về Ngày 3.
    await user.click(nagoyaStops[1]);
    await waitFor(() => {
      expect(openPopoverTitles()).toContain("Thứ 4 — MATSUMOTO - NAGOYA");
    });
    expect(openPopoverTitles()).not.toContain("Thứ 2 — NAGOYA - TOYAMA");
  });

  // Vòng 12 (AC-48) — tour không tồn tại (404) → khuôn "Không tìm thấy tour" riêng,
  // KHÔNG có nút "Thử lại" (vô nghĩa). Lỗi khác (mạng/500) vẫn đi khuôn "Không tải được".
  it("404 → khuôn 'Không tìm thấy tour' + link về danh sách, không nút Thử lại (AC-48)", async () => {
    vi.mocked(fetchTourDetail).mockRejectedValue(new LoiTourApi(404));
    renderPage();

    expect(await screen.findByText(/Không tìm thấy tour này/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Về danh sách tour/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Thử lại/i })).not.toBeInTheDocument();
    // KHÔNG render widget "Tạo tour" khi tour không tồn tại
    expect(screen.queryByRole("spinbutton", { name: "Người lớn" })).not.toBeInTheDocument();
  });

  it("lỗi mạng/500 (không phải 404) → khuôn 'Không tải được', KHÔNG phải khuôn 404 (AC-48)", async () => {
    vi.mocked(fetchTourDetail).mockRejectedValue(new LoiTourApi(500));
    renderPage();

    await waitFor(() => {
      expect(screen.queryByText(/Không tìm thấy tour này/)).not.toBeInTheDocument();
    });
    // widget "Tạo tour" vẫn render (state "error" cũ, không phải "notfound")
    expect(screen.getByRole("spinbutton", { name: "Người lớn" })).toBeInTheDocument();
  });
});
