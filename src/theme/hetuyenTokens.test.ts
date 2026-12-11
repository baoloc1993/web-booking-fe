import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, extname, relative } from "node:path";
import { antdTheme } from "./antdTheme";

/**
 * Vòng 9 (AC-39..41) — "Hệ Tuyến" là design system MẶC ĐỊNH, bake thẳng vào
 * src/theme/tokens.css. Nguồn sự thật của 46 token semantic:
 * `intake/design-systems/hetuyen/tokens.json` (= DESIGN-SYSTEM.md §2).
 *
 * Test đắt giá nhất ở đây: chặn DRIFT giữa tokens.css và hợp đồng. Sai một mã
 * màu / một cỡ chữ ở tokens.css nghĩa là toàn bộ trang public render lệch bản
 * Authority đã duyệt — không có cách nào dogfood bắt hết từng token bằng mắt.
 *
 * Bảng EXPECTED dưới đây chép tay từ tokens.json. Đổi token là việc có chủ đích
 * (DESIGN-SYSTEM.md §6.6: cập nhật tokens.json TRƯỚC) — khi đó sửa luôn bảng này.
 *
 * Đọc file bằng node:fs (vitest chạy trên Node); tsconfig.app.json khai thêm
 * "node" trong types để `tsc -b` không báo thiếu type. Vite `?raw` bị vitest
 * (css:false) trả rỗng nên không dùng được ở đây.
 */

const THEME_DIR = dirname(fileURLToPath(import.meta.url));
const SRC_DIR = join(THEME_DIR, "..");

// ── Hợp đồng: 46 token semantic của gói `hetuyen` ────────────────────────────
// name = tên biến CSS như phải xuất hiện trong tokens.css
// value = giá trị nguyên văn tokens.json
// specOnly = 5 token "bổ khuyết" (DECISIONS.md 2026-09-01) — chỉ sống ở
//   DESIGN-SYSTEM.md + prototype, chưa có consumer trong demotravel-web. KHÔNG bắt
//   buộc bake, nhưng NẾU đã bake thì giá trị phải khớp.
type Tok = { name: string; value: string; specOnly?: boolean };

const CONTRACT: Tok[] = [
  // 2.1 màu
  { name: "--color-bg", value: "#F6F6F9" },
  { name: "--color-surface", value: "#FFFFFF" },
  { name: "--color-text", value: "#22222C" },
  { name: "--color-text-muted", value: "#65657A" },
  { name: "--color-primary", value: "#4558B6" },
  { name: "--color-primary-dark", value: "#34428A" },
  { name: "--color-on-primary", value: "#FFFFFF" },
  { name: "--color-accent", value: "#C42F2F" },
  { name: "--color-on-accent", value: "#FFFFFF" },
  { name: "--color-border", value: "#DCDCE4" },
  { name: "--color-danger", value: "#8E1B14" },
  { name: "--color-scrim", value: "rgba(16,16,24,.62)" },
  { name: "--color-success", value: "#1E7A45" },
  { name: "--color-cta-bg", value: "#4558B6" },
  { name: "--color-cta-border", value: "#E7EAF8" },
  { name: "--color-banner-tag-bg", value: "#C42F2F", specOnly: true },
  { name: "--color-banner-note-text", value: "#22222C", specOnly: true },
  { name: "--color-dot-off", value: "rgba(255,255,255,.4)", specOnly: true },
  // 9 màu tuyến
  { name: "--color-route-do", value: "#DA251D" },
  { name: "--color-route-vang", value: "#B98A00" },
  { name: "--color-route-hong", value: "#E0304A" },
  { name: "--color-route-xanh-bien", value: "#4A63D8" },
  { name: "--color-route-tim", value: "#8B3FE8" },
  { name: "--color-route-cam", value: "#C25400" },
  { name: "--color-route-xanh-la", value: "#4F7A00" },
  { name: "--color-route-bac", value: "#6E6E80" },
  { name: "--color-route-nau", value: "#762121" },
  { name: "--route-color", value: "#DCDCE4", specOnly: true },
  // 2.2 chữ
  {
    name: "--font-sans",
    value: '"Be Vietnam Pro", system-ui, -apple-system, "Segoe UI", sans-serif',
  },
  {
    name: "--font-display",
    value: '"Be Vietnam Pro", system-ui, -apple-system, "Segoe UI", sans-serif',
  },
  { name: "--text-xs", value: "12px" },
  { name: "--text-sm", value: "14px" },
  { name: "--text-base", value: "16px" },
  { name: "--text-lg", value: "20px" },
  { name: "--text-xl", value: "26px" },
  { name: "--text-2xl", value: "34px" },
  // tokens.json: text.hero — bake về --text-display (DESIGN-SYSTEM.md §2.2 + DECISIONS 2026-09-01)
  { name: "--text-display", value: "58px" },
  // 2.3 nhịp · bo góc · bóng
  { name: "--space-sm", value: "8px" },
  { name: "--space-md", value: "16px" },
  { name: "--space-lg", value: "24px" },
  { name: "--space-xl", value: "32px" },
  { name: "--radius-pill", value: "999px" },
  { name: "--radius-card", value: "12px" },
  { name: "--radius-chip", value: "6px" },
  {
    name: "--shadow-card",
    value: "0 1px 2px rgba(24,24,40,.06), 0 4px 10px -6px rgba(24,24,40,.14)",
  },
  {
    name: "--shadow-hero-text",
    value: "0 2px 8px rgba(16,16,24,.45)",
    specOnly: true,
  },
];

/** So sánh giá trị CSS bỏ qua khác biệt vô nghĩa: hoa/thường, kiểu nháy, khoảng trắng quanh dấu phẩy. */
function norm(v: string): string {
  return v
    .trim()
    .toLowerCase()
    .replace(/["']/g, "")
    .replace(/\s*,\s*/g, ",")
    .replace(/\s+/g, " ");
}

function parseCssVars(css: string): Map<string, string> {
  const map = new Map<string, string>();
  const re = /(--[\w-]+)\s*:\s*([^;]+);/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(css)) !== null) {
    map.set(m[1], m[2].trim());
  }
  return map;
}

function walkFiles(dir: string, exts: string[]): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) {
      out.push(...walkFiles(p, exts));
    } else if (exts.includes(extname(p))) {
      out.push(p);
    }
  }
  return out;
}

const tokensCss = readFileSync(join(THEME_DIR, "tokens.css"), "utf8");
const cssVars = parseCssVars(tokensCss);

describe("Hệ Tuyến — tokens.css khớp hợp đồng 46 token semantic (AC-39)", () => {
  const mustBake = CONTRACT.filter((t) => !t.specOnly);

  it.each(mustBake.map((t) => [t.name, t.value] as const))(
    "%s bake đúng giá trị %s",
    (name, value) => {
      const actual = cssVars.get(name);
      expect(actual, `${name} phải được khai trong src/theme/tokens.css`).toBeDefined();
      expect(norm(actual!), `${name} lệch giá trị so với tokens.json`).toBe(norm(value));
    },
  );

  it("token spec-only nếu đã bake thì giá trị phải khớp hợp đồng (không được drift)", () => {
    for (const t of CONTRACT.filter((x) => x.specOnly)) {
      const actual = cssVars.get(t.name);
      if (actual !== undefined) {
        expect(norm(actual), `${t.name} bake sai giá trị`).toBe(norm(t.value));
      }
    }
  });

  it("không còn token cỡ chữ hero cũ 96px ở bất kỳ đâu trong tokens.css", () => {
    expect(tokensCss).not.toMatch(/96px/);
    // --text-hero (tên cũ) đã đổi sang --text-display
    expect(cssVars.has("--text-hero")).toBe(false);
  });
});

describe("antdTheme.ts đồng bộ token Hệ Tuyến (AC-39)", () => {
  it("token màu chữ / viền / primary khớp tokens.css", () => {
    expect(antdTheme.token?.colorText).toBe("#22222C");
    expect(antdTheme.token?.colorBorder).toBe("#DCDCE4");
    expect(antdTheme.token?.colorPrimary).toBe("#4558B6");
  });

  it("fontFamily là Be Vietnam Pro (không còn Inter / Abhaya Libre)", () => {
    const ff = String(antdTheme.token?.fontFamily ?? "");
    expect(ff).toContain("Be Vietnam Pro");
    expect(ff).not.toMatch(/Inter|Abhaya/i);
  });

  it("bo góc khớp --radius-card (12px) / --radius-chip (6px)", () => {
    expect(antdTheme.token?.borderRadiusLG).toBe(12);
    expect(antdTheme.token?.borderRadius).toBe(6);
  });
});

describe("Khoá light mode — không còn dark theme (AC-40)", () => {
  const cssFiles = walkFiles(SRC_DIR, [".css"]);

  it("quét được file .css trong src/", () => {
    expect(cssFiles.length).toBeGreaterThan(5);
  });

  it.each(cssFiles.map((f) => [relative(SRC_DIR, f), f] as const))(
    "%s không có block dark mode",
    (_label, file) => {
      const content = readFileSync(file, "utf8");
      expect(content).not.toMatch(/prefers-color-scheme/);
      expect(content).not.toMatch(/\[data-theme/);
    },
  );
});

describe("Gỡ hẳn cơ chế chọn design system ?ds= (AC-41)", () => {
  const codeFiles = walkFiles(SRC_DIR, [".ts", ".tsx", ".css"]);

  it("không còn file src/theme/designVersion.ts / .test.ts", () => {
    const names = readdirSync(THEME_DIR);
    expect(names).not.toContain("designVersion.ts");
    expect(names).not.toContain("designVersion.test.ts");
  });

  it("không còn tham chiếu DesignVersionBadge / designVersion / ?ds= trong code", () => {
    const offenders: string[] = [];
    for (const file of codeFiles) {
      if (file.endsWith("hetuyenTokens.test.ts")) continue;
      const content = readFileSync(file, "utf8");
      if (/DesignVersionBadge|\bdesignVersion\b|[?&]ds=/.test(content)) {
        offenders.push(relative(SRC_DIR, file));
      }
    }
    expect(offenders).toEqual([]);
  });

  it("index.css không @import tokens-hetuyen.css", () => {
    const indexCss = readFileSync(join(SRC_DIR, "index.css"), "utf8");
    expect(indexCss).not.toMatch(/@import\s+["'][^"']*tokens-hetuyen/);
  });
});
