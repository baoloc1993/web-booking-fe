import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import HopOnMap, { SectionBoundary } from "./HopOnMap";
import { ROUTES, STATIONS, closedPath, dayPath, dayRanges, dayText, project, routeStops, stopsOf } from "./transitMapData";

afterEach(cleanup);

const heroCss = readFileSync("src/features/open-tour/open-tour.css", "utf-8");

describe("transitMapData — dữ liệu cố định (AC-115/120)", () => {
  it("17 điểm dừng, 3 tuyến dùng token --color-map-* (không mã màu thô), tên + mô tả như file mẫu", () => {
    expect(Object.keys(STATIONS)).toHaveLength(17);
    expect(ROUTES.map((r) => r.id)).toEqual(["cam", "do", "xanh"]);
    ROUTES.forEach((r) => expect(r.token).toMatch(/^--color-map-(cam|do|xanh)$/));
    expect(ROUTES[0].title).toBe("Tuyến Cam – vòng Kansai 3 ngày");
    expect(ROUTES[1].sub).toBe("Chủ nhật đến Thứ 3, Nagoya, Phú Sĩ, Matsumoto, Shirakawago");
  });

  it("mọi điểm dừng của mọi ngày đều có trong danh sách điểm", () => {
    ROUTES.forEach((r) => r.days.forEach((d) => d.s.forEach((s) => expect(STATIONS[s]).toBeDefined())));
  });

  it("routeStops bỏ điểm lặp ở chỗ nối ngày và điểm cuối trùng điểm đầu", () => {
    expect(routeStops(ROUTES[0])).toEqual(["osaka", "ine", "kyoto", "nagoya", "ise", "nara"]);
  });

  it("dayRanges khớp file mẫu: ngày cuối của Tuyến Cam chạy về lại Osaka (điểm 0)", () => {
    expect(dayRanges(ROUTES[0])).toEqual([[0, 2], [2, 3], [3, 6]]);
    expect(dayRanges(ROUTES[2])).toEqual([[0, 2], [2, 5], [5, 6]]);
  });

  it("dayPath vẽ đúng số đoạn cong của chặng; dayText dùng nhãn riêng khi có", () => {
    expect((dayPath(ROUTES[0], 0).match(/C/g) ?? []).length).toBe(2);
    expect((dayPath(ROUTES[0], 2).match(/C/g) ?? []).length).toBe(3);
    expect(dayText(ROUTES[0].days[0])).toBe("Osaka – Ine – Kyoto");
    expect(dayText(ROUTES[2].days[2])).toBe("Núi Phú Sĩ – Tokyo");
  });

  it("Nagoya và Fuji là điểm chuyển tuyến; project/closedPath hợp lệ", () => {
    expect(stopsOf("nagoya").map((r) => r.id)).toEqual(["cam", "do"]);
    expect(stopsOf("fuji").map((r) => r.id)).toEqual(["do", "xanh"]);
    const d = closedPath(routeStops(ROUTES[1]).map((s) => project(...STATIONS[s].ll)));
    expect(d.startsWith("M") && d.endsWith("Z")).toBe(true);
  });
});

describe("HopOnMap — khối bản đồ dưới banner (AC-120)", () => {
  it("tiêu đề + 3 ý, 4 nút chọn tuyến, mặc định Tuyến Cam với lịch 3 ngày", () => {
    render(<HopOnMap />);
    expect(screen.getByRole("heading", { level: 2, name: "Xe khách Hop-on Hop-off Nhật Bản" })).toBeTruthy();
    expect(screen.getByText("Chuyển tuyến tại Nagoya và Fuji")).toBeTruthy();
    const nhom = screen.getByRole("group", { name: "Chọn tuyến" });
    const nut = within(nhom).getAllByRole("button");
    expect(nut).toHaveLength(4);
    expect(nut[1].getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("heading", { level: 3, name: "Lịch trình tuyến cam" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Thứ 6\s*Osaka – Ine – Kyoto/ })).toBeTruthy();
  });

  it("tuyến không chọn mờ đi, điểm không thuộc tuyến mờ đi; chỉ 1 xe", () => {
    const { container } = render(<HopOnMap />);
    expect(container.querySelector('[data-route="do"]')!.classList.contains("transit-dim")).toBe(true);
    expect(container.querySelector('[data-route="cam"]')!.classList.contains("transit-dim")).toBe(false);
    expect(container.querySelector('.transit-stn[data-id="tokyo"]')!.classList.contains("transit-dim")).toBe(true);
    expect(container.querySelector('.transit-stn[data-id="kyoto"]')!.classList.contains("transit-dim")).toBe(false);
    expect(container.querySelectorAll("[data-bus]")).toHaveLength(1);
  });

  it("chọn Tất cả tuyến → không mờ, 3 xe, thay lịch bằng gợi ý", () => {
    const { container } = render(<HopOnMap />);
    fireEvent.click(screen.getByRole("button", { name: /Tất cả tuyến/ }));
    expect(container.querySelectorAll(".transit-dim")).toHaveLength(0);
    expect(container.querySelectorAll("[data-bus]")).toHaveLength(3);
    expect(screen.queryByRole("heading", { level: 3 })).toBeNull();
    expect(screen.getByText(/Chọn một tuyến để xem lịch trình từng ngày/)).toBeTruthy();
  });

  it("bấm một ngày → tô chặng ngày đó; bấm lại → bỏ chọn; đổi tuyến → xoá ngày", () => {
    const { container } = render(<HopOnMap />);
    const cn = screen.getByRole("button", { name: /Chủ nhật\s*Nagoya – Ise – Nara – Osaka/ });
    fireEvent.click(cn);
    expect(cn.getAttribute("aria-pressed")).toBe("true");
    expect(container.querySelector(".transit-dayhl")!.getAttribute("data-day")).toBe("2");
    expect(screen.getByText("Đang xem chủ nhật · bấm lại để xem cả tuyến.")).toBeTruthy();
    fireEvent.click(cn);
    expect(cn.getAttribute("aria-pressed")).toBe("false");
    expect(container.querySelector(".transit-dayhl")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Thứ 7\s*Kyoto – Nagoya/ }));
    fireEvent.click(screen.getByRole("button", { name: /Tuyến Đỏ – vòng Alps/ }));
    expect(container.querySelector(".transit-dayhl")).toBeNull();
    expect(screen.getByRole("heading", { level: 3, name: "Lịch trình tuyến đỏ" })).toBeTruthy();
  });

  it("17 điểm dừng bấm được, có vùng chạm + vòng focus; 5 biểu tượng địa danh + la bàn", () => {
    const { container } = render(<HopOnMap />);
    const map = container.querySelector(".hopon-map")!;
    expect(map.querySelectorAll(".transit-stn")).toHaveLength(17);
    expect(map.querySelectorAll(".transit-hit")).toHaveLength(17);
    expect(map.querySelectorAll(".transit-ring")).toHaveLength(17);
    expect(map.querySelectorAll(".transit-landmark")).toHaveLength(5);
    expect(map.querySelector(".transit-compass")).toBeTruthy();
  });

  it("không có mã màu thô trong khối — chỉ var(--…)", () => {
    const { container } = render(<HopOnMap />);
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(container.innerHTML).not.toMatch(/rgba?\(/);
  });

  it("hover điểm chuyển tuyến → tooltip 'Điểm chuyển tuyến' + hai tuyến + ngày; blur thì ẩn", () => {
    render(<HopOnMap />);
    const nagoya = screen.getByRole("button", { name: "Nagoya" });
    fireEvent.mouseEnter(nagoya);
    const tip = screen.getByRole("status");
    expect(tip.className).toContain("show");
    expect(tip.textContent).toContain("Điểm chuyển tuyến");
    expect(tip.textContent).toContain("Tuyến Cam: Thứ 7, Chủ nhật");
    expect(tip.textContent).toContain("Tuyến Đỏ: Chủ nhật, Thứ 3");
    fireEvent.mouseLeave(nagoya);
    expect(screen.getByRole("status").className).not.toContain("show");
  });
});

describe("CSS trang chủ (vòng 26)", () => {
  it("banner có lại ảnh nền + lớp phủ mép trên; khối bản đồ dùng token --color-map-*", () => {
    expect(heroCss).toMatch(/\.open-hero-slide\s*\{[^}]*background-size:\s*cover/s);
    expect(heroCss).toContain(".open-hero-scrim");
    expect(heroCss).toMatch(/\.hopon-in\s*\{[^}]*background:\s*var\(--color-map-sea\)/s);
    expect(heroCss).not.toMatch(/\.ant-carousel \.slick-slide/);
  });
});

describe("SectionBoundary — khối lỗi dựng không làm trắng trang chủ", () => {
  it("con ném lỗi → boundary trả null, không ném tiếp", () => {
    const Boom = () => {
      throw new Error("lỗi dựng giả lập");
    };
    const err = console.error;
    const warn = console.warn;
    console.error = () => {};
    console.warn = () => {};
    try {
      const { container } = render(
        <SectionBoundary>
          <Boom />
        </SectionBoundary>,
      );
      expect(container.innerHTML).toBe("");
    } finally {
      console.error = err;
      console.warn = warn;
    }
  });
});
