import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { describe, expect, it } from "vitest";

// Ba phép kiểm "không rò" của DESIGN-SYSTEM §6b: token/selector của CMS v2 (gói otm)
// không được lọt ra v1 hay web khách.
const SRC = resolve(__dirname, "..", "..");
const V2_DIR = resolve(SRC, "features", "admin-v2");
const V2_CSS = join(V2_DIR, "cms-v2.css");

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

// Trả về mọi selector (prelude của rule), đi sâu vào @media/@supports, bỏ khối :root khai token
// và thân @keyframes/@font-face (chỉ ghi lại tên keyframes để kiểm tiền tố).
function docSelector(css: string): { selectors: string[]; keyframes: string[]; rootBlocks: number } {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const selectors: string[] = [];
  const keyframes: string[] = [];
  let rootBlocks = 0;
  function parse(i: number, top: boolean): number {
    let start = i;
    while (i < src.length) {
      const c = src[i];
      if (c === "}") return i + 1;
      if (c === ";") { start = ++i; continue; }
      if (c === "{") {
        const prelude = src.slice(start, i).trim();
        if (/^@(media|supports|layer|container)\b/.test(prelude)) {
          i = parse(i + 1, false);
        } else {
          let depth = 1; i++;
          while (i < src.length && depth > 0) { if (src[i] === "{") depth++; else if (src[i] === "}") depth--; i++; }
          const kf = /^@(?:-\w+-)?keyframes\s+(\S+)/.exec(prelude);
          if (kf) keyframes.push(kf[1]);
          else if (prelude === ":root" && top) rootBlocks++;
          else if (!prelude.startsWith("@")) selectors.push(...prelude.split(",").map((s) => s.trim()));
          else selectors.push(prelude); // at-rule lạ: để test đỏ cho người xem
        }
        start = i;
        continue;
      }
      i++;
    }
    return i;
  }
  parse(0, true);
  return { selectors, keyframes, rootBlocks };
}

// Selector an toàn = bị giới hạn vào v2: có class .cms-* (tổ tiên hoặc chính nó, vd `.cms-app .admin-table`,
// `a.cms-linkish`, `.admin-field .cms-label`) ngoài mệnh đề :not(), hoặc html/body neo bằng :has(.cms-*).
function biCanhTrongV2(sel: string): boolean {
  if (/^(html|body):has\(\.cms-[\w-]+\)/.test(sel)) return true;
  return /\.cms-[\w-]+/.test(sel.replace(/:not\([^)]*\)/g, ""));
}

describe("CMS v2 không rò ra ngoài khu admin-v2", () => {
  it("không file nào ngoài src/features/admin-v2 chứa token --otm-", () => {
    const ro = walk(SRC)
      .filter((f) => !f.startsWith(V2_DIR + sep) && /\.(css|tsx?|jsx?|html|json)$/.test(f))
      .filter((f) => !f.endsWith("khongRo.test.ts"))
      .filter((f) => readFileSync(f, "utf8").includes("--otm-"))
      .map((f) => relative(SRC, f));
    expect(ro).toEqual([]);
  });

  it("src/theme/tokens.css không khai --otm-", () => {
    expect(readFileSync(join(SRC, "theme", "tokens.css"), "utf8")).not.toContain("--otm-");
  });

  it("mọi selector trong cms-v2.css đều nằm dưới .cms-app / .cms-* (không selector trần rò sang v1/web khách)", () => {
    const { selectors, keyframes, rootBlocks } = docSelector(readFileSync(V2_CSS, "utf8"));
    expect(selectors.length).toBeGreaterThan(50); // parser phải thực sự đọc được file
    expect(rootBlocks).toBe(1); // đúng một khối :root khai token
    const tran = selectors.filter((s) => !biCanhTrongV2(s));
    expect(tran).toEqual([]);
    expect(keyframes.filter((k) => !k.startsWith("cms-"))).toEqual([]);
  });
});
