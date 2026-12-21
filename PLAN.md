# ECHO DRIFT — Ashen Ruins (Project Plan & Handoff)

> Tài liệu này lưu trạng thái hiện tại, kiến trúc, asset, các việc đã hoàn thành và backlog tiếp theo để khi mở lại dự án chỉ cần đọc file này là có thể làm tiếp ngay.

---

## 1. Tổng Quan Dự Án
- **Tên game:** ECHO DRIFT — *Ashen Ruins*
- **Thể loại:** 2D Top-Down Survival Action / Mini Roguelite
- **Chủ đề & phong cách:** Tàn tích cổ đá xám rêu phong, ánh đuốc đồng ấm áp, xanh ngọc trầm (đã bỏ hoàn toàn phong cách neon hình khối).
- **Cơ chế đặc trưng (*Core Hook*):** **Echo Dash (`Space` / `Shift`)** — lướt nhanh kèm miễn sát thương và để lại **Bóng Echo** tại vị trí cũ. Nửa chừng (`~0.6s`) Echo nhại lại loạt đạn bắn vào quái gần nhất; hết `1.2s` Echo phát nổ sóng xung kích đẩy lùi quái và xóa đạn địch.
- **Tech stack:** `TypeScript` + `Vite` + `React 19` + `HTML5 Canvas 2D` + `Web Audio API` + `localStorage`.
- **Lệnh chạy nhanh:**
  ```bash
  npm install
  npm run dev      # http://localhost:5173
  npm run build    # tsc --noEmit && vite build
  ```

---

## 2. Trạng Thái Hiện Tại — Đã Hoàn Thành (V1 + Visual Overhaul)

### Core Gameplay & Engine (`src/game/`)
- [x] `engine.ts`: Game loop `60 FPS` với `dt` clamped (`<= 0.05s`), state machine (`menu`, `playing`, `paused`, `levelup`, `victory`, `gameover`), camera mượt có giới hạn đấu trường `2000×1400`, hitstop, screen shake.
- [x] `input.ts`: Hỗ trợ `WASD`/Arrows, `Space`/`Shift` (Echo Dash), `P`/`Esc` (Pause), `Enter` (Start/Restart), `1`/`2`/`3` (chọn thẻ nâng cấp), theo dõi chuột.
- [x] Chế độ ngắm: Tự động (`AIM:A`) và theo chuột (`AIM:M`).
- [x] Wave Director (`00:00 → 05:00`, 6 wave + chế độ **Endless** sau khi thắng).
- [x] 4 loại quái thường + 2 Boss có telegraph trước khi ra chiêu:
  - *Chaser* (Ashen Skeleton Raider)
  - *Swarm* (Crypt Bat-Imp)
  - *Bruiser* (Iron Stone Golem)
  - *Shooter* (Lantern Cultist Mage)
  - *Mini-Boss (`03:00`):* **WARDEN ALPHA**
  - *Final Boss (`05:00`):* **CHRONO SOVEREIGN**
- [x] `upgrades.ts`: 9 thẻ nâng cấp cộng dồn tên tiếng Việt (*Lưỡi Phong Ấn*, *Nhịp Đồng Hồ*, *Tam Phân Ảnh*, *Xuyên Giáp Cổ*, *Dư Chấn Thời Gian*, *Song Ảnh*, *Bước Chân Gió*, *Giáp Hộ Thân*, *Đèn Hút Hồn*).
- [x] `audio.ts`: Hiệu ứng âm thanh tổng hợp bằng Web Audio API (bắn, trúng, dash, echo nổ, nhặt XP tăng pitch theo combo, lên cấp, bị thương, boss spawn, thắng/thua) + nút bật/tắt.
- [x] `storage.ts`: Lưu `highScore`, `bestTime`, `wins`, `totalRuns`, `muted`, `aimMode` vào `localStorage`.

### Đồ Họa & Renderer (`src/game/assets.ts`, `src/game/renderer.ts`, `public/assets/`)
- [x] Nền gạch đá cổ rêu phong liền mạch (`ground_tile.jpg`) + cột đá vỡ (`prop_pillar.png`) + 6 chậu lửa đồng tỏa ánh sáng ấm + bụi lửa/đom đóm bay lơ lửng.
- [x] Sắp xếp chiều sâu **Y-sort 2.5D** cho nhân vật, quái, Boss và cột đá.
- [x] Bóng đổ tiếp xúc dưới chân, lật trái/phải tự nhiên, chuyển động nhấp nhô/nghiêng theo từng loại sinh vật.
- [x] Cache silhouette offscreen cho hiệu ứng **hit-flash trắng theo đúng viền cơ thể**.
- [x] Hiệu ứng vòng rune đồng đứt nét và chuỗi bóng mờ cho **Echo Dash**.
- [x] **Hoạt ảnh V1.5 (Squash & Stretch + Juice):**
  - Fix bug hướng quay Boss (`WARDEN ALPHA` / `CHRONO SOVEREIGN` giờ luôn đối mặt người chơi thay vì xoay tròn).
  - Spring `squashX/squashY` khi Dash, tiếp đất, bắn, bị thương và khi Echo nổ.
  - `facingScale` lật trái/phải mượt mà cho nhân vật chính & quái.
  - Bụi bước chân (`spawnDust`), vòng dậm đất (`stomp`) cho Golem, tia chém (`slash`) khi cận chiến, tia sáng đèn lồng (`muzzle`) khi bắn.
  - **Telegraph tụ năng lượng:** *Shooter* và *Boss* hút tia lửa vào trước khi bắn/lao.
  - **Death animation (`corpses`):** quái/Boss khi chết bị văng ngã, thu nhỏ và tan biến dần thay vì biến mất đột ngột.
  - **Projectile motion trails** + **Spawn pop-in** cho quái và Echo Clone + halo vàng ngọc khi lên cấp.

### Figma Design File (Tài khoản Lê Tùng)
- [x] Đã tạo file [ECHO DRIFT — Ashen Ruins UI & Animation Spec](https://www.figma.com/design/TAKtgQiXyeVqz8Lv3dmUD9) trong folder `622818864`:
  - `00 · Ashen Ruins Design System & Components` (20 Variable Tokens, typography `Cinzel`/`Inter`/`JetBrains Mono`, components `KeycapBadge`, `BrassButton/Primary`, `UpgradeCard`).
  - `01 · Start Screen (1280×800)`
  - `02 · Gameplay HUD & Boss (1280×800)`
  - `03 · Level-Up Upgrades (1280×800)`
  - `04 · Animation Spec & Free CC0 Itch.io Assets`

### Giao Diện UI (`src/components/`, `src/index.css`, `index.html`)
- [x] `StartScreen.tsx`: Chân dung *Chrono Ranger*, nút `BẮT ĐẦU CHƠI` đồng cổ, nút đổi chế độ ngắm/âm thanh, bảng kỷ lục, nền sân đấu sống động phía sau.
- [x] `Hud.tsx`: Thanh máu đỏ thẫm, thanh XP xanh ngọc, cấp độ `LV`, đồng hồ wave, thanh máu Boss, điểm/số hạ, nút `AIM:A` / `SFX` / `II`, thanh charge `ECHO DASH`.
- [x] `UpgradeModal.tsx`, `PauseModal.tsx`, `EndScreen.tsx` (hỗ trợ cả `Victory` + `Endless` lẫn `Game Over`).
- [x] Tối ưu font: `Inter` cho chữ tiếng Việt (dấu sắc nét), `Cinzel` cho tên tiếng Anh (`ECHO DRIFT`, `WAVE 1`, `LV 1`, tên Boss), `JetBrains Mono` cho số liệu.

### Kiểm Thử Đã Chạy
- [x] `npm run build` pass sạch (`tsc --noEmit && vite build`).
- [x] Đã kiểm chứng trực tiếp trên trình duyệt (`http://localhost:5173`): Start Screen, di chuyển, Echo Dash, va chạm, Pause/Resume, tải đủ 10/10 asset HTTP 200, không lỗi console.

---

## 3. Danh Sách Asset Hiện Có (`public/assets/`)

| File | Vai trò | Ghi chú nguồn |
| :--- | :--- | :--- |
| `player.png` | Chrono Ranger (nhân vật chính) | Biến thể áo choàng xanh ngọc trầm & đèn spectral từ cùng nét vẽ gốc |
| `player_echo.png` | Bóng mờ Echo Dash | Biến thể bán trong suốt từ `player.png` |
| `enemy_chaser.png` | Ashen Skeleton Raider | Ảnh vẽ tay gốc đã tách nền |
| `enemy_swarm.png` | Crypt Bat-Imp | Ảnh vẽ tay gốc đã tách nền |
| `enemy_bruiser.png` | Iron Stone Golem | Ảnh vẽ tay gốc đã tách nền |
| `enemy_shooter.png` | Lantern Cultist Mage | Ảnh vẽ tay gốc đã tách nền |
| `enemy_miniboss.png` | Warden Alpha (Mini-Boss) | Biến thể giáp đen viền vàng lõi đỏ từ `enemy_bruiser.png` |
| `enemy_boss.png` | Chrono Sovereign (Final Boss) | Ảnh vẽ tay gốc đã tách nền |
| `prop_pillar.png` | Cột đá cổ bị vỡ | Ảnh vẽ tay gốc đã tách nền |
| `ground_tile.jpg` | Nền gạch đá rêu phong `512×512` | Texture liền mạch đã hạ sáng/tương phản cho nhân vật nổi bật |

> [!NOTE]
> Lần trước quota tạo ảnh chạm giới hạn ở 3 tấm cuối (`player`, `miniboss`, `menu_bg`). Khi quota mở lại (hoặc nếu bạn tìm được sprite ưng ý từ `itch.io`), có thể thay riêng 2 file `player.png` và `enemy_miniboss.png` để mỗi nhân vật có dáng đứng độc lập hoàn toàn.

---

## 4. Việc Cần Làm Tiếp (Backlog Theo Ưu Tiên)

### V1.5 — Tinh Chỉnh Cảm Giác Chơi & Chất Lượng Hình Ảnh
- [x] **Va chạm cột đá (`COURTYARD_PILLARS`):** Chân cột đá giờ có collider tròn chống đi xuyên và **chặn đạn địch**, giúp người chơi kiting chiến thuật trước *Shooter* và *Boss*.
- [x] **Hoạt ảnh chi tiết hơn:** Đã hoàn thành squash/stretch, lật mượt, bụi chân, muzzle/slash/stomp flare, death dissolve, telegraph hút hạt, projectile ribbon trails và fix hướng quay Boss.
- [x] **Nhạc nền nhẹ (BGM):** Ambient drone + giai điệu ngũ cung thứ bằng Web Audio API trong `audio.ts`, có nút bật/tắt `BGM` riêng biệt với `SFX`.
- [ ] **Thay sprite sheet riêng cho `player.png` & `enemy_miniboss.png`** (nếu tìm được pack phù hợp trên `itch.io` hoặc khi quota ảnh reset).
- [ ] **Cân bằng độ khó (Playtest 1–5 phút):** Tinh chỉnh tốc độ spawn wave 3–6, máu `WARDEN ALPHA` (`1850`) và `CHRONO SOVEREIGN` (`4200`), lượng rơi XP và tốc độ hồi `Echo Dash`.
- [ ] **Kiểm chứng màn Level-Up & Boss Fight:** Chơi thực tế qua `03:00` và `05:00` để đảm bảo UI thanh máu Boss, banner cảnh báo và thẻ nâng cấp hiển thị đẹp, không đè nhau.

### V2 — Đã Hoàn Thành Trên Nhánh `feat/v2-meta-combat-polish`
- [x] **Chọn 3 lớp nhân vật (`src/game/meta.ts`):** *Chrono Ranger* (Cân bằng), *Ashen Duelist* (Tốc bắn nhanh, +1 xuyên sẵn), *Gilded Warden* (Máu trâu, sóng Echo rộng & mạnh).
- [x] **Đền Cổ Linh Hồn (Meta-progression):** Kiếm **Mảnh Linh Hồn (`◈`)** sau mỗi ván chơi và mua 6 nâng cấp vĩnh viễn cộng dồn lưu trong `localStorage` (*Uy Lực Cổ*, *Sinh Mệnh Bền Bỉ*, *Phong Bộ*, *Dòng Thời Gian*, *Học Giả Tàn Tích*, *Chiêu Hồn*) — có nút hoàn trả 100% để build lại.
- [x] **Chuỗi Kill Combo & Hệ số Điểm:** Bộ đếm Combo kèm thanh thời gian tụt dần, nhân điểm lên tới `×2.5`.
- [x] **Chrono Overdrive (`E` / `Q`):** Đánh quái nạp năng lượng chiêu cuối — kích hoạt trong `6s` tăng tốc bắn, tốc chạy, sát thương, hồi đầy lượt `Echo Dash`, viền vàng ấm + hào quang quanh người chơi.
- [x] **Đổi bộ thẻ nâng cấp (Reroll `R`):** `2` lượt reroll mỗi ván ngay trong `UpgradeModal`.
- [x] **Vật phẩm rơi chiến thuật (`Pickup`):** Bình hồi máu (`✚`), Nam châm hút toàn bộ XP (`◎`), Túi Mảnh Linh Hồn (`◈`).
- [x] **La bàn chỉ hướng Boss (Offscreen Boss Radar):** Mũi tên ở viền màn hình kèm khoảng cách (`m`) khi Boss đứng ngoài tầm camera.
- [x] **Cài đặt nâng cao trong `PauseModal`:** Bật/tắt riêng `SFX`, `Nhạc nền (BGM)`, `Rung màn hình`, và `Hiện/Ẩn số sát thương`.

### V2+ — Đã Hoàn Thành Trên Nhánh `feat/v3-dungeon-roster-ui`
- [x] **Trang Chọn Nhân Vật riêng (`HeroSelectScreen.tsx`) với 6 lớp nhân vật chinh phục hầm ngục:**
  - *Chrono Ranger* (`F`: Mưa Tên Echo), *Ashen Duelist* (`F`: Bán Nguyệt Trảm), *Gilded Warden* (`F`: Khiên Thần Vệ), *Ember Pyromancer* (`F`: Vòng Thiên Thạch — nổ lan & thiêu đốt).
  - Mở khóa bằng Mảnh Linh Hồn: *Frost Alchemist* (`160 ◈`, `F`: Độ Không Tuyệt Đối — làm chậm mạnh) & *Void Stalker* (`240 ◈`, `F`: Hố Đen Thời Gian — hút quái & chí mạng).
- [x] **Trang Chọn Bản Đồ Hầm Ngục riêng (`MapSelectScreen.tsx`) với 3 tầng Biome:**
  - *Tàn Tích Tro Tàn (Ashen Ruins)* — cân bằng (`×1.0`).
  - *Hầm Mộ Băng Giá (Frost Crypt)* — ánh trăng lạnh, quái nhanh hơn, `+20% XP`, `+15% ◈`.
  - *Lò Rèn Cổ Đại (Sunken Forge)* — rực lửa chật hẹp, quái trâu máu, `+25% XP`, `+35% ◈`.
- [x] **Hệ thống Tiến Hóa Kỹ Năng / Cộng Hưởng Thẻ (`upgrades.ts`):** 15 thẻ (12 thường/hiếm/sử thi + **3 thẻ Tiến Hóa**):
  - *Siêu Tân Tinh Echo* (`Tam Phân Ảnh Lv2 + Dư Chấn Lv2`) → Echo nổ bắn vòng 8 tia Nova!
  - *Xuyên Tâm Linh Hồn* (`Lưỡi Phong Ấn Lv2 + Xuyên Giáp Lv2`) → +2 xuyên, +28% Crit, +25% ST.
  - *Bộ Pháp Bão Tố* (`Nhịp Đồng Hồ Lv2 + Bước Chân Gió Lv2`) → tăng tốc bắn/chạy & giảm hồi chiêu mạnh.
- [x] **Thiết kế lại UI mở thoáng (Open UI, bỏ kiểu đóng khung rập khuôn):**
  - Màn hình Title nổi trực tiếp trên sân đá sống động; các trang Nhân vật / Hầm ngục / Đền cổ / Chiến thắng / Pause đều chuyển sang bố cục toàn màn hình với đường kẻ hairline tối giản.

### V3.5 / V4 — Ý Tưởng Khác Biệt Để Đưa Game Ra Thị Trường
- [ ] **Phòng / Sự Kiện Hầm Ngục Động (Dynamic Dungeon Rooms):** Cứ mỗi 90s mở cổng *Bệ Tế Huyết Ấn* hoặc *Hòm Cổ Ngữ* ngay trong đấu trường (đứng giữ vòng `4s` để mở khóa Relic hiếm / Boss phụ).
- [ ] **Di Vật & Lời Nguyền (Relics + Risk/Reward Curses):** Chọn thêm vật phẩm thụ động mang cả lợi lẫn hại (ví dụ *Chén Hắc Ám*: `+40% ST` nhưng quái chạy nhanh hơn `15%`).
- [ ] **Đa Pha Boss (Multi-phase Bosses):** Khi Boss tụt dưới `50% HP`, đổi màu ánh sáng, triệu hồi đệ và tung chiêu *Xoáy Đồng Hồ Cát*.
- [ ] **Bẫy Môi Trường Tương Tác:** Lưới lửa phun định kỳ ở *Sunken Forge*, vùng băng trơn/chậm ở *Frost Crypt*, bệ rune tăng tốc khi đi qua.
- [ ] **Đánh Đòn Chuyển Chế Độ (Echo Chain Reaction):** Nếu 2 Bóng Echo nằm gần nhau khi 1 bóng nổ, kích nổ dây chuyền tăng gấp rưỡi sát thương (*Combo Echo* — điểm khác biệt cực độc đáo!).
- [ ] **Hỗ trợ Mobile / Cảm ứng**, **Đa ngôn ngữ (VI/EN)**, và **Deploy public (Vercel / itch.io HTML5)**.

---

## 5. Ghi Chú Tham Khảo Asset Miễn Phí (itch.io)
- **Dark Fantasy RPG Icons & UI - Free Starter Pack** — ParkEusung (CC0 1.0, 12 skill icons 256×256 + 4 khung 9-slice + VFX spritesheets + UI SFX)
- **Classic Dark Fantasy RPG UI Kit** — Amompharetus (CC0, HUD globes, 9-slice panels PNG/SVG)
- **Free Pixel RPG UI & Relit Icons Pack** — fungfungfung (CC0, 128 pixel UI assets)
- **Ironcrypt Dark Fantasy Pixel UI - Free Sample** — indietoolsmith (CC0, iron panels + buttons + UI SFX)
- **Micro Roguelike** — Kenney (CC0)
- **Free CC0 Top Down Tileset Template Pixel Art** — RGS_Dev (CC0)
- **Bitcrawl - Roguelike Free Pixelart Assets** — aamatniekss
- **Epic RPG World Pack - [FREE Demo] Ancient Ruins** — RafaelMatos

---

## 6. Cách Tiếp Tục Ở Phiên Sau
Khi quay lại làm tiếp, chỉ cần nhắn: *"Đọc `PLAN.md` và tiếp tục làm [tên mục bạn muốn]"* (ví dụ: *"tiếp tục làm va chạm cột đá + cân bằng Boss"* hoặc *"thay sprite riêng cho nhân vật chính"*).
