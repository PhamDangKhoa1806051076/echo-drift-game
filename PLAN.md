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
- [ ] **Va chạm cột đá (tùy chọn):** Hiện cột đá là đạo cụ trang trí (đi xuyên qua được). Có thể thêm collider tròn nhẹ ở chân cột để người chơi kiting né đạn *Shooter* và *Boss* chiến thuật hơn.
- [x] **Hoạt ảnh chi tiết hơn:** Đã hoàn thành squash/stretch, lật mượt, bụi chân, muzzle/slash/stomp flare, death dissolve, telegraph hút hạt, projectile ribbon trails và fix hướng quay Boss.
- [ ] **Thay sprite sheet riêng cho `player.png` & `enemy_miniboss.png`** (nếu tìm được pack phù hợp trên `itch.io` hoặc khi quota ảnh reset).
- [ ] **Nhạc nền nhẹ (BGM):** Tạo ambient drone/melody tối giản bằng Web Audio API (có nút chỉnh riêng SFX/BGM).
- [ ] **Cân bằng độ khó (Playtest 1–5 phút):** Tinh chỉnh tốc độ spawn wave 3–6, máu `WARDEN ALPHA` (`1850`) và `CHRONO SOVEREIGN` (`4200`), lượng rơi XP và tốc độ hồi `Echo Dash`.
- [ ] **Kiểm chứng màn Level-Up & Boss Fight:** Chơi thực tế qua `03:00` và `05:00` để đảm bảo UI thanh máu Boss, banner cảnh báo và thẻ nâng cấp hiển thị đẹp, không đè nhau.

### V2 — Mở Rộng Để Phát Hành
- [ ] **Chọn nhân vật / lớp (Class select):** 2–3 hero khởi đầu (ví dụ *Chrono Ranger*, *Brass Knight*, *Lantern Alchemist*).
- [ ] **Tiền tệ & Nâng cấp vĩnh viễn (Meta-progression):** Lưu mảnh linh hồn sau mỗi trận vào `localStorage` để mở khóa chỉ số khởi đầu.
- [ ] **Hỗ trợ Mobile / Cảm ứng:** Joystick ảo bên trái + nút Echo Dash bên phải.
- [ ] **Đa ngôn ngữ (VI / EN)** và **trang cài đặt nhỏ** (độ rung màn hình, bật/tắt số sát thương).
- [ ] **Deploy bản public:** Đưa lên Vercel / Netlify / GitHub Pages (hoặc itch.io HTML5 build).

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
