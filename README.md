# ECHO DRIFT — Ashen Ruins

Game hành động sinh tồn **2D Top-Down Action Roguelite (Survivors-like)** xây dựng bằng **TypeScript + Vite + React 19 + HTML5 Canvas 2D + Web Audio API**, kèm backend **Supabase (PostgreSQL)** tùy chọn để đồng bộ đám mây và bảng xếp hạng toàn cầu.

Chọn một trong **6 nhân vật** (mỗi người một cơ chế đánh thường, nhịp Echo và bộ thẻ nâng cấp riêng) rồi bước xuống 3 tầng hầm ngục — lướt để để lại **Bóng Echo**, kích hoạt **Echo Chain Reaction**, đập **thùng gỗ** nhặt XP/Máu/Giáp và hạ gục Boss.

## Cách chơi
- `WASD` hoặc phím mũi tên: Di chuyển 8 hướng (tận dụng cột đá để chắn đạn địch)
- `Click trái` (nhấn hoặc giữ): Đánh / bắn theo hướng con trỏ *(có thể đổi sang `Tự động` trong Cài đặt)*
- `Click phải` hoặc `F`: Kỹ năng riêng của từng nhân vật
- `Space` / `Shift`: **Echo Dash** (lướt nhanh miễn sát thương và để lại **Bóng Echo**; với *Void Stalker*, bấm `Space` lần nữa khi bóng còn sống để đổi chỗ!)
- `E` / `Q`: Kích hoạt **Chrono Overdrive** khi đầy năng lượng (`6s`)
- `1` / `2` / `3` hoặc click chuột: Chọn thẻ nâng cấp khi lên cấp (`R` để đổi bộ thẻ)
- `P` / `Esc` hoặc nút bánh răng: Tạm dừng & cài đặt
- `Enter`: Bắt đầu / Chơi lại nhanh

## Tính năng nổi bật
- **6 nhân vật, 6 cơ chế đánh thường khác hẳn:**
  - *Chrono Ranger* (Cung giương lực) · *Ashen Duelist* (Song đao 3 nhịp + xoay 360°) · *Gilded Warden* (Chùy + khiên phản đạn)
  - *Ember Pyromancer* (Cầu lửa vũng cháy lan) · *Frost Alchemist* (Bình băng bẫy đóng băng) · *Void Stalker* (Phi dao ấn ký + đổi chỗ Echo)
- **Bộ thẻ theo đúng nhân vật & hệ:** 9 thẻ chung + 2 Tiến Hóa chung + **24 thẻ riêng** (3 thẻ + 1 Tiến Hóa mỗi lớp) + **12 thẻ theo hệ** (*Cận chiến*, *Cơ động*, *Nguyên tố*, *Tầm xa*)
- **Giáp cơ bản & Thùng gỗ phá được:** Mức giáp chuẩn `50` phân hóa theo lớp (`0–85`); đập thùng gỗ rơi ngẫu nhiên **XP**, **Bình Máu**, hoặc **Hộp Giáp** (`⛨`)
- **3 hầm ngục & Đền Cổ Linh Hồn:** *Tàn Tích Tro Tàn*, *Hầm Mộ Băng Giá*, *Lò Rèn Cổ Đại*
- **Echo Chain Reaction, Bệ Huyết Ấn & Cổ Vật Lời Nguyền:** 2 Bóng Echo nằm gần nhau sẽ nổ dây chuyền (`+50% ST`, `+25%` phạm vi); mỗi `90s` mở **Bệ Huyết Ấn** để nhận `+20 ◈`, hồi máu & chọn 1 trong 6 **Cổ Vật** lợi/hại (hoặc bỏ qua lấy `+30 ◈`)
- **Bẫy môi trường theo hầm ngục:** *Hầm Mộ Băng Giá* có vùng băng trơn/làm chậm quái; *Lò Rèn Cổ Đại* có hố lửa phun định kỳ có cảnh báo trước
- **Boss Đa Pha & Thử Thách Ngày (Daily Seed):** Boss nổi giận ở `<50% HP`; chế độ **THỬ THÁCH NGÀY** dùng seed UTC chung cho cả wave, bệ tế, cổ vật lẫn bộ thẻ lên cấp, kèm tab xếp hạng **Ngày** (cần chạy migration `20261229_add_daily_seed_leaderboard.sql` trên Supabase)
- **Tối ưu web:** Sprite nén **WebP**, font self-host (không phụ thuộc CDN ngoài), progressive image loading, `SpatialGrid` tách quái theo không gian, code-splitting `manualChunks` + `React.lazy`, lazy-load Supabase, `base: './'` sẵn sàng deploy Vercel / itch.io
- **Thành tích & Bảng xếp hạng:** Lịch sử local (IndexedDB) + **Cloud Save & Leaderboard toàn cầu** (Supabase)

## Lệnh phát triển
```bash
npm install
npm run dev          # http://localhost:5173
npm run typecheck    # tsc --noEmit
npm test             # vitest run
npm run build        # tsc --noEmit && vite build
npm run preview
```

## Tái tạo asset WebP
```bash
python scripts/optimize_assets.py
```

## Cấu trúc mã nguồn
- `src/game/` — Engine và hệ thống game thuần TypeScript:
  - `engine.ts`: Vòng lặp, state machine, điều phối hệ thống
  - `combatStrategies.ts`: Strategy Pattern (`COMBAT_STRATEGIES`) cho 6 vũ khí & kỹ năng `[F]`
  - `crateSystem.ts` / `hazardSystem.ts` / `biomeHazards.ts`: Hệ thống thùng gỗ, vùng cháy/bẫy băng, và bẫy môi trường theo map
  - `lootSystem.ts` / `relics.ts` / `altarSystem.ts` / `waveDirector.ts`: XP orb/pickup, 6 cổ vật lời nguyền, Bệ Huyết Ấn & điều phối wave
  - `playerFactory.ts`: Tạo nhân vật, va chạm cột, giới hạn sân, tính chí mạng
  - `assets.ts` / `renderer.ts`: Progressive loader, bake sprite offscreen, Canvas 2D renderer
  - `meta.ts` / `upgrades.ts` / `constants.ts`: Dữ liệu nhân vật, thẻ nâng cấp, bản đồ & quái
  - `database.ts` / `storage.ts` / `cloud.ts` / `supabase.ts`: Lưu trữ IndexedDB độc lập + adapter Supabase (lazy-loaded)
- `src/components/` — Giao diện React mỏng (màn chính, màn phụ lazy-load, `SettingsPanel`, `CloudAccountSection`, HUD, modal)
- `tests/` — Unit test Vitest cho logic nâng cấp, save/cloud merge, toán học người chơi
- `public/assets/` — Sprite WebP đã nén + `ground_tile.jpg`
- `art/heroes/` — Bản vẽ gốc SVG của 6 nhân vật
- `supabase/migrations/` — Schema PostgreSQL (`profiles`, `runs`, view `leaderboard`, RLS, trigger & index)
- `.github/workflows/ci.yml` — CI tự chạy `typecheck`, `test`, `build`
- `PLAN.md` — Lộ trình, quy tắc giữ game nhẹ (60 FPS) và nhật ký phiên bản
