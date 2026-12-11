// Vòng 30 (AC-132): khoá chống gửi hai lần của "Tạo booking" từng gọi `crypto.randomUUID()` trực tiếp — hàm này chỉ có trong
// "secure context" (HTTPS hoặc localhost). Chạy qua HTTP thường thì hàm này không có và form vỡ; dogfood ở localhost không bắt được.
// Giữ đúng dạng UUID v4 vì server nhận kiểu UUID (`BookingDto.khoaChongTrung`).
export function taoKhoaUuid(): string {
  const c: Crypto | undefined = globalThis.crypto;
  if (c && typeof c.randomUUID === "function") return c.randomUUID();
  const b = new Uint8Array(16);
  if (c && typeof c.getRandomValues === "function") c.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40; // version 4
  b[8] = (b[8] & 0x3f) | 0x80; // variant 10xx
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0"));
  return `${h.slice(0, 4).join("")}-${h.slice(4, 6).join("")}-${h.slice(6, 8).join("")}-${h.slice(8, 10).join("")}-${h.slice(10).join("")}`;
}
