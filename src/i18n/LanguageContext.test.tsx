import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { LanguageProvider, useTranslate } from "./LanguageContext";

function Probe() {
  const { t, language, setLanguage } = useTranslate();
  return (
    <div>
      <span data-testid="ngon-ngu">{language}</span>
      <span data-testid="chuoi">{t("nav_tour")}</span>
      <button data-testid="set-en" onClick={() => setLanguage("en")}>en</button>
    </div>
  );
}

describe("LanguageContext", () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it("mặc định là vi khi chưa từng chọn ngôn ngữ (localStorage rỗng)", () => {
    render(
      <LanguageProvider>
        <Probe />
      </LanguageProvider>,
    );

    expect(screen.getByTestId("ngon-ngu").textContent).toBe("vi");
    expect(screen.getByTestId("chuoi").textContent).toBe("Tour");
  });

  it("đổi ngôn ngữ trả đúng chuỗi từ điển tương ứng", () => {
    render(
      <LanguageProvider>
        <Probe />
      </LanguageProvider>,
    );

    fireEvent.click(screen.getByTestId("set-en"));

    expect(screen.getByTestId("ngon-ngu").textContent).toBe("en");
    expect(screen.getByTestId("chuoi").textContent).toBe("Tours");
  });
});
