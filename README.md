# ECHO DRIFT — Ashen Ruins

Game hành động sinh tồn **2D Top-Down Action Roguelite (Survivors-like)** xây dựng bằng **TypeScript + Vite + React + HTML5 Canvas 2D + Web Audio API**, kèm backend **Supabase (PostgreSQL)** tùy chọn để đồng bộ đám mây và bảng xếp hạng toàn cầu.

Chọn một trong 6 nhân vật rồi bước xuống hầm ngục — lướt để để lại **Bóng Echo**, nhại lại loạt đạn và phát nổ dư chấn thời gian quét sạch bầy quái.

## Cách chơi
- `WASD` hoặc phím mũi tên: Di chuyển 8 hướng (tận dụng cột đá để chắn đạn địch)
- `Space` / `Shift`: **Echo Dash** (lướt nhanh miễn sát thương và để lại một **Bóng Echo** — nhại lại loạt đạn giữa chừng và phát nổ sóng xung kích xóa đạn địch sau `1.2s`)
- `E` / `Q`: Kích hoạt **Chrono Overdrive** khi đầy năng lượng (tăng tốc bắn, tốc chạy, sát thương & hồi đầy lượt Dash trong `6s`)
- `1` / `2` / `3` hoặc click chuột: Chọn thẻ nâng cấp khi lên cấp (`R` để đổi bộ thẻ)
- `F`: Kỹ năng riêng của nhân vật
- `P` / `Esc` hoặc nút bánh răng: Tạm dừng & cài đặt
- `Enter`: Bắt đầu / Chơi lại nhanh

## Tính năng nổi bật
- **6 nhân vật, mỗi người một hình riêng:** *Chrono Ranger*, *Ashen Duelist*, *Gilded Warden*, *Ember Pyromancer*, *Frost Alchemist*, *Void Stalker*
- **3 hầm ngục:** *Tàn Tích Tro Tàn*, *Hầm Mộ Băng Giá*, *Lò Rèn Cổ Đại*
- **Cài đặt:** âm lượng chung / hiệu ứng / nhạc nền, độ sáng, chất lượng hình, giới hạn FPS, cách ngắm
- **Thành tích & Bảng xếp hạng:** kỷ lục, thống kê theo nhân vật, lịch sử trận (lưu local trong IndexedDB) và tab **Xếp hạng** toàn cầu qua Supabase
- **Tài khoản & Cloud Save (tùy chọn):** đăng ký / đăng nhập bằng Email ngay trong **Cài đặt** để đồng bộ tiến trình, Đền Cổ và lịch sử trận giữa nhiều thiết bị (chơi offline không cần đăng nhập vẫn bình thường)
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

## Cấu hình Supabase (tùy chọn)
Nếu không có file `.env.local`, game vẫn chạy đầy đủ ở chế độ local (`IndexedDB`). Để bật tài khoản, Cloud Save và Bảng xếp hạng toàn cầu:
1. Sao chép `.env.example` thành `.env.local`
2. Điền `VITE_SUPABASE_URL` và `VITE_SUPABASE_PUBLISHABLE_KEY` từ dự án Supabase (chỉ dùng Publishable Key phía client, **không** đưa `service_role` key vào frontend)
3. Áp dụng schema trong `supabase/migrations/20261225_init_echo_drift_schema.sql` lên database Postgres

## Build production
```bash
npm run build
npm run preview
```

## Cấu trúc mã nguồn
- `src/game/` — Toàn bộ logic engine thuần TypeScript (tách biệt khỏi React):
  - `engine.ts`: Game loop, state machine, spawning, wave director, combat, Echo Dash
  - `renderer.ts`: Canvas 2D renderer (Y-sort 2.5D, sprites, contact shadows, particles, shockwaves)
  - `assets.ts`: Nạp ảnh và vẽ sẵn mọi hình cần dùng (nhân vật, quái, đạn, quầng sáng) để lúc chơi chỉ việc dán
  - `meta.ts`: 6 nhân vật và các nâng cấp ở Đền Cổ
  - `upgrades.ts`: 15 thẻ nâng cấp, gồm 3 thẻ Tiến Hóa
  - `audio.ts`: Hiệu ứng âm thanh tổng hợp bằng Web Audio API
  - `input.ts`: Xử lý bàn phím / chuột
  - `storage.ts`: Đọc, kiểm tra và lưu tiến trình, cài đặt
  - `database.ts`: Database IndexedDB (tiến trình + lịch sử trận local-first)
  - `supabase.ts`: Khởi tạo Supabase client an toàn từ biến môi trường `VITE_SUPABASE_*`
  - `cloud.ts`: Đăng nhập/đăng ký, gộp dữ liệu local ↔ cloud, đồng bộ lịch sử trận & truy vấn bảng xếp hạng
- `supabase/migrations/` — Schema PostgreSQL (`profiles`, `runs`, view `leaderboard`, RLS, trigger & index).
- `src/components/` — Giao diện React mỏng (màn chính, chọn nhân vật, chọn hầm ngục, Đền cổ, Cài đặt, Thành tích, HUD, thẻ nâng cấp, tạm dừng, kết thúc).
- `public/assets/` — Bộ sprite 2D nhân vật (`heroes/`), quái, boss, cột đá và texture nền gạch đá liền mạch.
- `art/heroes/` — Bản vẽ gốc SVG của 6 nhân vật.
- `PLAN.md` — Kế hoạch, trạng thái hiện tại, quy tắc giữ game nhẹ và việc làm tiếp theo.
