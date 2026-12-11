import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { fetchTyGia } from "../services/tourApi";

export const CURRENCIES = [
  { code: "VND", digits: 0 },
  { code: "JPY", digits: 0 },
  { code: "USD", digits: 2 },
  { code: "EUR", digits: 2 },
  { code: "KRW", digits: 0 },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];

const STORAGE_KEY = "demotravel-currency";

function isCurrencyCode(v: string | null): v is CurrencyCode {
  return v !== null && CURRENCIES.some((c) => c.code === v);
}

type TyGiaState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ok"; tyGia: Record<string, number> };

type CurrencyContextValue = {
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  dangTaiTyGia: boolean;
  // Đang chọn tiền tệ khác VND nhưng tỷ giá chưa từng tải được (fetch lỗi ở tầng
  // frontend) — formatGia() phải hiện tạm VND, và nơi gọi cần báo cho khách biết
  // vì sao (đừng để khách tưởng con số đang là đúng tiền tệ đã chọn).
  tyGiaLoi: boolean;
  // Nhận số tiền VND canonical (lưu/tính ở backend, ARCHITECTURE.md §6), trả về chuỗi
  // đã quy đổi + đơn vị theo tiền tệ đang chọn — KHÔNG đổi số tiền thật giao dịch.
  formatGia: (vnd: number) => string;
};

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    const saved = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY) : null;
    return isCurrencyCode(saved) ? saved : "VND";
  });
  const [tyGiaState, setTyGiaState] = useState<TyGiaState>({ status: "loading" });

  useEffect(() => {
    fetchTyGia()
      .then((res) => setTyGiaState({ status: "ok", tyGia: res.tyGia }))
      .catch(() => setTyGiaState({ status: "error" }));
  }, []);

  function setCurrency(c: CurrencyCode) {
    setCurrencyState(c);
    try {
      window.localStorage.setItem(STORAGE_KEY, c);
    } catch {
      // localStorage không khả dụng — vẫn đổi tiền tệ trong phiên
    }
  }

  // Vòng 12 (AC-52c) — đổi tiền tệ ở tab khác → đồng bộ tab này. KHÔNG gọi lại
  // /api/ty-gia: tỷ giá là VND→{JPY,USD,EUR,KRW}, không phụ thuộc tiền tệ đang xem —
  // chỉ chọn rate khác từ map cache. Guard `!== currency` chặn vòng lặp echo.
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key === STORAGE_KEY && isCurrencyCode(e.newValue) && e.newValue !== currency) {
        setCurrencyState(e.newValue);
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [currency]);

  const value = useMemo<CurrencyContextValue>(() => {
    const meta = CURRENCIES.find((c) => c.code === currency) ?? CURRENCIES[0];

    function formatGia(vnd: number): string {
      if (currency === "VND") {
        return `${vnd.toLocaleString("vi-VN")} đ`;
      }
      // Tỷ giá chưa tải xong hoặc lỗi (mất mạng tới API tỷ giá) — hiện tạm bằng VND,
      // đúng ca biên ARCHITECTURE.md §6 "không chặn hiển thị giá".
      if (tyGiaState.status !== "ok") {
        return `${vnd.toLocaleString("vi-VN")} đ`;
      }
      const rate = tyGiaState.tyGia[currency];
      if (rate === undefined) {
        return `${vnd.toLocaleString("vi-VN")} đ`;
      }
      const quyDoi = vnd * rate;
      const so = quyDoi.toLocaleString("en-US", {
        minimumFractionDigits: meta.digits,
        maximumFractionDigits: meta.digits,
      });
      return `${so} ${currency}`;
    }

    return {
      currency,
      setCurrency,
      dangTaiTyGia: tyGiaState.status === "loading",
      tyGiaLoi: tyGiaState.status === "error" && currency !== "VND",
      formatGia,
    };
  }, [currency, tyGiaState]);

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error("useCurrency phải dùng trong CurrencyProvider");
  return ctx;
}
