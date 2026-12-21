# ECHO DRIFT — Ashen Ruins

Game hành động sinh tồn **2D Top-Down Action Roguelite (Survivors-like)** xây dựng bằng **TypeScript + Vite + React + HTML5 Canvas 2D + Web Audio API**.

Hóa thân thành **Chrono Ranger** giữa sân đá tàn tích cổ — lướt để để lại **Bóng Echo**, nhại lại loạt đạn và phát nổ dư chấn thời gian quét sạch bầy quái.

## Cách chơi
- `WASD` hoặc phím mũi tên: Di chuyển 8 hướng
- `Space` / `Shift`: **Echo Dash** (lướt nhanh miễn sát thương và để lại một **Bóng Echo** — nhại lại loạt đạn giữa chừng và phát nổ sóng xung kích xóa đạn địch sau `1.2s`)
- `1` / `2` / `3` hoặc click chuột: Chọn thẻ nâng cấp khi lên cấp
- `P` / `Esc`: Tạm dừng
- `Enter`: Bắt đầu / Chơi lại nhanh

## Mục tiêu
- Sống sót và vượt qua 6 đợt quái (Chaser, Swarm, Bruiser, Shooter).
- Đánh bại **Mini-Boss *WARDEN ALPHA*** ở mốc `03:00` và **Final Boss *CHRONO SOVEREIGN*** ở mốc `05:00` để chiến thắng (hoặc tiếp tục chế độ **Endless**).

## Chạy dự án ở local
```bash
npm install
npm run dev
```

## Build production
```bash
npm run build
npm run preview
```

## Cấu trúc mã nguồn
- `src/game/` — Toàn bộ logic engine thuần TypeScript (tách biệt khỏi React):
  - `engine.ts`: Game loop, state machine, spawning, wave director, combat, Echo Dash
  - `renderer.ts`: Canvas 2D renderer (Y-sort 2.5D, sprites, contact shadows, particles, shockwaves)
  - `assets.ts`: Nạp sprites & tạo offscreen silhouette cho hiệu ứng hit-flash
  - `upgrades.ts`: 9 thẻ nâng cấp cộng dồn
  - `audio.ts`: Hiệu ứng âm thanh tổng hợp bằng Web Audio API
  - `input.ts`: Xử lý bàn phím / chuột
  - `storage.ts`: Lưu kỷ lục và cài đặt vào `localStorage`
- `src/components/` — Giao diện React mỏng (StartScreen, Hud, UpgradeModal, PauseModal, EndScreen).
- `public/assets/` — Bộ sprite 2D nhân vật, quái, boss, cột đá và texture nền gạch đá liền mạch.
- `PLAN.md` — Kế hoạch, trạng thái hiện tại và backlog mở rộng (V1.5 / V2).
