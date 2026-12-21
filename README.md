# ECHO DRIFT — Ashen Ruins

Game hành động sinh tồn **2D Top-Down Action Roguelite (Survivors-like)** xây dựng bằng **TypeScript + Vite + React + HTML5 Canvas 2D + Web Audio API**.

Hóa thân thành **Chrono Ranger** giữa sân đá tàn tích cổ — lướt để để lại **Bóng Echo**, nhại lại loạt đạn và phát nổ dư chấn thời gian quét sạch bầy quái.

## Cách chơi
- `WASD` hoặc phím mũi tên: Di chuyển 8 hướng (tận dụng cột đá để chắn đạn địch)
- `Space` / `Shift`: **Echo Dash** (lướt nhanh miễn sát thương và để lại một **Bóng Echo** — nhại lại loạt đạn giữa chừng và phát nổ sóng xung kích xóa đạn địch sau `1.2s`)
- `E` / `Q`: Kích hoạt **Chrono Overdrive** khi đầy năng lượng (tăng tốc bắn, tốc chạy, sát thương & hồi đầy lượt Dash trong `6s`)
- `1` / `2` / `3` hoặc click chuột: Chọn thẻ nâng cấp khi lên cấp (`R` để đổi bộ thẻ)
- `P` / `Esc`: Tạm dừng & cài đặt (`SFX`, `BGM`, rung màn hình, số sát thương)
- `Enter`: Bắt đầu / Chơi lại nhanh

## Tính năng nổi bật (V2)
- **3 lớp nhân vật:** *Chrono Ranger*, *Ashen Duelist*, *Gilded Warden*
- **Đền Cổ Linh Hồn (Meta-progression):** Dùng **Mảnh Linh Hồn (`◈`)** kiếm sau mỗi ván để nâng cấp vĩnh viễn 6 chỉ số
- **Combo & Vật phẩm rơi:** Chuỗi hạ gục nhân điểm lên tới `×2.5`, rơi bình máu (`✚`), nam châm hút XP (`◎`) và mảnh hồn (`◈`)
- **La bàn Boss & Nhạc nền BGM:** Chỉ hướng Boss khi ngoài màn hình, nhạc nền dark-fantasy tổng hợp bằng Web Audio API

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
