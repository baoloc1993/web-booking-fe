import { useEffect, useState } from "react";
import { urlBanDo } from "./diemUi";

// Thành phần cục bộ của Điểm (vòng 22): khung bản đồ nhúng + ô chọn có dòng "Khác…".

/** Giá trị chỉ cập nhật sau `ms` mili giây yên tĩnh — để iframe bản đồ không nạp lại mỗi phím gõ. */
export function useTreHoan<T>(v: T, ms = 600): T {
  const [x, setX] = useState(v);
  useEffect(() => { const t = setTimeout(() => setX(v), ms); return () => clearTimeout(t); }, [v, ms]);
  return x;
}

export function BanDo({ viDo, kinhDo, diaChi, thanhPho, quocGia, tieuDe = "Bản đồ" }: {
  viDo?: number | string | null; kinhDo?: number | string | null; diaChi?: string | null; thanhPho?: string | null; quocGia?: string | null; tieuDe?: string;
}) {
  const url = urlBanDo({ viDo, kinhDo, diaChi, thanhPho, quocGia });
  if (!url) return <div className="cms-map-rong">Nhập địa chỉ hoặc toạ độ để xem bản đồ</div>;
  return <iframe className="cms-map" title={tieuDe} src={url} loading="lazy" referrerPolicy="no-referrer" />;
}

const KHAC = "__khac__";

/** Ô chọn từ danh sách + dòng cuối "Khác…" mở ô gõ. Giá trị đang có mà chưa nằm trong danh sách được thêm vào (không mất dữ liệu). */
export function ChonCoKhac({ id, value, options, onChange, chonNhan, khacPlaceholder, maxLength = 100 }: {
  id: string; value: string; options: string[]; onChange: (v: string) => void; chonNhan: string; khacPlaceholder: string; maxLength?: number;
}) {
  const [khac, setKhac] = useState(false);
  const ds = value && !options.includes(value) && !khac ? [...options, value] : options;
  return (
    <>
      <select
        id={id} value={khac ? KHAC : value}
        onChange={(e) => {
          if (e.target.value === KHAC) { setKhac(true); onChange(""); } else { setKhac(false); onChange(e.target.value); }
        }}
      >
        <option value="">{chonNhan}</option>
        {ds.map((o) => <option key={o} value={o}>{o}</option>)}
        <option value={KHAC}>Khác…</option>
      </select>
      {khac && (
        <input
          aria-label={`${khacPlaceholder} (nhập tay)`} placeholder={khacPlaceholder} value={value} maxLength={maxLength} style={{ marginTop: "var(--otm-space-sm)" }}
          onChange={(e) => onChange(e.target.value)} autoFocus
        />
      )}
    </>
  );
}

/** Ảnh có xử lý URL chết: tải lỗi thì hiện khung "Không tải được ảnh" thay vì ô vỡ. */
export function AnhCoLoi({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [hong, setHong] = useState(false);
  if (hong) return <div className="cms-anh-rong" role="img" aria-label={alt}>Không tải được ảnh</div>;
  return <img className={className} src={src} alt={alt} onError={() => setHong(true)} />;
}
