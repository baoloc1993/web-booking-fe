export type CountryCode = string;

const PLACEHOLDER = "/images/flags/flag.png";

/** Mã ISO-2 hợp lệ (2 chữ cái). Dữ liệu `maQuocGia` từ API, hoặc mock `co`/`coDau`. */
function isIso2(code: CountryCode | null | undefined): code is string {
  return typeof code === "string" && /^[A-Za-z]{2}$/.test(code.trim());
}

/**
 * Cờ quốc gia theo mã ISO-2. Ảnh từ flagcdn.com (miễn phí, ảnh tĩnh — không phải
 * dịch vụ backend theo nghĩa DEPLOY.md §1). `onError` rơi về ảnh placeholder cục bộ
 * nếu CDN không truy cập được → offline vẫn không vỡ. Mã trống/không hợp lệ → dùng
 * thẳng placeholder (giữ hành vi cũ). `object-fit: cover` để khung vuông 18×18 ở
 * open-tour/booking không bóp méo tỉ lệ cờ.
 */
export default function FlagIcon({ code, className }: { code: CountryCode | null | undefined; className?: string }) {
  const cls = className ?? "flag-icon";
  const src = isIso2(code) ? `https://flagcdn.com/w40/${code.trim().toLowerCase()}.png` : PLACEHOLDER;
  return (
    <img
      className={cls}
      src={src}
      alt=""
      aria-hidden="true"
      style={{ objectFit: "cover" }}
      onError={(e) => {
        const img = e.currentTarget;
        if (!img.src.endsWith(PLACEHOLDER)) img.src = PLACEHOLDER;
      }}
    />
  );
}
