import type { ThemeConfig } from "antd";

// Hệ Tuyến (vòng 9) — đồng bộ với DESIGN-SYSTEM.md §2 / src/theme/tokens.css:
// colorText #22222C, colorBorder #DCDCE4, họ chữ Be Vietnam Pro, bo góc theo
// --radius-chip (6px) / --radius-card (12px).
export const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: "#4558B6",
    colorInfo: "#4558B6",
    colorError: "#C42F2F",
    colorText: "#22222C",
    colorBorder: "#DCDCE4",
    fontFamily: '"Be Vietnam Pro", system-ui, -apple-system, "Segoe UI", sans-serif',
    fontSize: 16,
    borderRadius: 6,
    borderRadiusLG: 12,
  },
  components: {
    Button: { controlHeight: 40, borderRadiusLG: 12, fontWeight: 600 },
    Segmented: { itemSelectedBg: "#4558B6", itemSelectedColor: "#FFFFFF", borderRadius: 10 },
    Modal: { borderRadiusLG: 12 },
    Carousel: { dotWidth: 11, dotHeight: 11, dotActiveWidth: 11 },
  },
};
