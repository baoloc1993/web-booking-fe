import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, waitFor, fireEvent } from "@testing-library/react";
import { CurrencyProvider, useCurrency } from "./CurrencyContext";
import { fetchTyGia } from "../services/tourApi";

vi.mock("../services/tourApi", async () => {
  const actual = await vi.importActual<typeof import("../services/tourApi")>(
    "../services/tourApi",
  );
  return { ...actual, fetchTyGia: vi.fn() };
});

/**
 * AC-37 (vòng 8) — formatGia() hiển thị giá quy đổi cho khách xem, sai ở đây là hiện
 * sai số tiền hoặc sai số chữ số thập phân theo tiền tệ (không phải lỗi tính toán ở
 * backend — VND canonical không đổi, chỉ đổi cách trình bày). tyGiaLoi là cờ vừa sửa
 * trong dogfood để cảnh báo khách khi tỷ giá lỗi mà đang chọn tiền tệ khác VND.
 */

function Probe({ vnd, onCurrency }: { vnd: number; onCurrency?: (c: string) => void }) {
  const { formatGia, dangTaiTyGia, tyGiaLoi, setCurrency, currency } = useCurrency();
  return (
    <div>
      <span data-testid="gia">{formatGia(vnd)}</span>
      <span data-testid="dang-tai">{String(dangTaiTyGia)}</span>
      <span data-testid="ty-gia-loi">{String(tyGiaLoi)}</span>
      <span data-testid="currency">{currency}</span>
      <button onClick={() => onCurrency?.(currency)}>noop</button>
      <button data-testid="set-usd" onClick={() => setCurrency("USD")}>USD</button>
      <button data-testid="set-jpy" onClick={() => setCurrency("JPY")}>JPY</button>
    </div>
  );
}

describe("CurrencyContext", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("USD/EUR hiện 2 chữ số thập phân, VND/JPY/KRW hiện 0 chữ số", async () => {
    vi.mocked(fetchTyGia).mockResolvedValue({
      tyGia: { USD: 0.00004, JPY: 0.0057, KRW: 0.0525, EUR: 0.000037 },
      capNhatLuc: new Date().toISOString(),
      macDinh: false,
    });

    render(
      <CurrencyProvider>
        <Probe vnd={1000000} />
      </CurrencyProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("dang-tai").textContent).toBe("false"));

    const usdBtn = screen.getByTestId("set-usd");
    fireEvent.click(usdBtn);
    await waitFor(() => expect(screen.getByTestId("gia").textContent).toMatch(/^\d+\.\d{2} USD$/));

    fireEvent.click(screen.getByTestId("set-jpy"));
    await waitFor(() => expect(screen.getByTestId("gia").textContent).toMatch(/^[\d,]+ JPY$/));
    expect(screen.getByTestId("gia").textContent).not.toContain(".");
  });

  it("tỷ giá đang tải (chưa resolve) thì formatGia hiện tạm VND, không chờ vô thời hạn", async () => {
    vi.mocked(fetchTyGia).mockReturnValue(new Promise(() => {}));

    render(
      <CurrencyProvider>
        <Probe vnd={500000} />
      </CurrencyProvider>,
    );

    expect(screen.getByTestId("dang-tai").textContent).toBe("true");
    fireEvent.click(screen.getByTestId("set-usd"));
    expect(screen.getByTestId("gia").textContent).toBe("500.000 đ");
  });

  it("tỷ giá lỗi (fetch reject): formatGia fallback VND và tyGiaLoi bật đúng khi đang chọn tiền tệ khác VND", async () => {
    vi.mocked(fetchTyGia).mockRejectedValue(new Error("mất mạng"));

    render(
      <CurrencyProvider>
        <Probe vnd={200000} />
      </CurrencyProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("dang-tai").textContent).toBe("false"));

    // Vẫn ở VND: chưa cần cảnh báo lỗi tỷ giá.
    expect(screen.getByTestId("ty-gia-loi").textContent).toBe("false");

    fireEvent.click(screen.getByTestId("set-usd"));
    await waitFor(() => expect(screen.getByTestId("ty-gia-loi").textContent).toBe("true"));
    expect(screen.getByTestId("gia").textContent).toBe("200.000 đ");
  });
});
