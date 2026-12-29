# ECHO DRIFT — Ashen Ruins (Project Plan & Handoff)

> Tài liệu này lưu trạng thái hiện tại, kiến trúc, asset, các việc đã hoàn thành và backlog tiếp theo để khi mở lại dự án chỉ cần đọc file này là có thể làm tiếp ngay.

---

## 1. Tổng Quan Dự Án
- **Tên game:** ECHO DRIFT — *Ashen Ruins*
- **Thể loại:** 2D Top-Down Survival Action / Mini Roguelite
- **Chủ đề & phong cách:** Tàn tích cổ đá xám rêu phong, ánh đuốc đồng ấm áp, xanh ngọc trầm (đã bỏ hoàn toàn phong cách neon hình khối).
- **Cơ chế đặc trưng (*Core Hook*):** **Echo Dash (`Space` / `Shift`)** — lướt nhanh kèm miễn sát thương và để lại **Bóng Echo** tại vị trí cũ. Nửa chừng (`~0.6s`) Echo nhại lại loạt đạn bắn vào quái gần nhất; hết `1.2s` Echo phát nổ sóng xung kích đẩy lùi quái và xóa đạn địch.
- **Tech stack:** `TypeScript` + `Vite` + `React 19` + `HTML5 Canvas 2D` + `Web Audio API` + `IndexedDB` + `Supabase (PostgreSQL)`.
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
- [x] Chế độ ngắm: Tự động và theo chuột (đổi trong Cài đặt).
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
- [x] `storage.ts` + `database.ts` + `cloud.ts`: Lưu tiến trình, cài đặt và lịch sử trận local-first vào `IndexedDB` (xem V3.1), tự động đồng bộ **Supabase Cloud Save & Auth** khi đăng nhập (xem V3.2).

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
- [x] `StartScreen.tsx`: Chân dung *Chrono Ranger*, nút `CHINH PHỤC NGAY` đồng cổ, nút bánh răng mở Cài đặt, bảng kỷ lục, nền sân đấu sống động phía sau.
- [x] `Hud.tsx`: Thanh máu đỏ thẫm, thanh XP xanh ngọc, cấp độ `LV`, đồng hồ wave, thanh máu Boss, điểm/số hạ, nút bánh răng (tạm dừng + cài đặt), thanh charge `ECHO DASH`.
- [x] `UpgradeModal.tsx`, `PauseModal.tsx`, `EndScreen.tsx` (hỗ trợ cả `Victory` + `Endless` lẫn `Game Over`).
- [x] Tối ưu font: `Inter` cho chữ tiếng Việt (dấu sắc nét), `Cinzel` cho tên tiếng Anh (`ECHO DRIFT`, `WAVE 1`, `LV 1`, tên Boss), `JetBrains Mono` cho số liệu.

### Kiểm Thử Đã Chạy
- [x] `npm run build` pass sạch (`tsc --noEmit && vite build`).
- [x] Đã kiểm chứng trực tiếp trên trình duyệt (`http://localhost:5173`): Start Screen, di chuyển, Echo Dash, va chạm, Pause/Resume, tải đủ 10/10 asset HTTP 200, không lỗi console.

---

## 3. Danh Sách Asset Hiện Có (`public/assets/`)

| File | Vai trò | Ghi chú nguồn |
| :--- | :--- | :--- |
| `heroes/<id>.webp` | 6 nhân vật: `ranger`, `duelist`, `warden`, `pyro`, `frost`, `void` | Vẽ bằng SVG, bản gốc trong `art/heroes/`. Bóng Echo tự tạo từ chính hình này |
| `player.png`, `player_echo.png` | Hình nhân vật cũ | Không còn dùng từ V3.1, có thể xóa |
| `enemy_chaser.png` | Ashen Skeleton Raider | Ảnh vẽ tay gốc đã tách nền |
| `enemy_swarm.png` | Crypt Bat-Imp | Ảnh vẽ tay gốc đã tách nền |
| `enemy_bruiser.png` | Iron Stone Golem | Ảnh vẽ tay gốc đã tách nền |
| `enemy_shooter.png` | Lantern Cultist Mage | Ảnh vẽ tay gốc đã tách nền |
| `enemy_miniboss.png` | Warden Alpha (Mini-Boss) | Biến thể giáp đen viền vàng lõi đỏ từ `enemy_bruiser.png` |
| `enemy_boss.png` | Chrono Sovereign (Final Boss) | Ảnh vẽ tay gốc đã tách nền |
| `prop_pillar.png` | Cột đá cổ bị vỡ | Ảnh vẽ tay gốc đã tách nền |
| `ground_tile.jpg` | Nền gạch đá rêu phong `512×512` | Texture liền mạch đã hạ sáng/tương phản cho nhân vật nổi bật |

> [!NOTE]
> Muốn thay hình một nhân vật: chép đè `public/assets/heroes/<id>.webp`. Ảnh nền trong suốt, tỉ lệ 4:5 (ví dụ `480×600`), nhân vật quay mặt sang phải, chân gần sát mép dưới, đầu ở khoảng 1/5 phía trên để ảnh chân dung cắt đúng mặt. Không cần sửa code. `enemy_miniboss.png` vẫn là biến thể của `enemy_bruiser.png`, thay được bằng sprite khác.

---

## 4. Việc Cần Làm Tiếp (Backlog Theo Ưu Tiên)

### V1.5 — Tinh Chỉnh Cảm Giác Chơi & Chất Lượng Hình Ảnh
- [x] **Va chạm cột đá (`COURTYARD_PILLARS`):** Chân cột đá giờ có collider tròn chống đi xuyên và **chặn đạn địch**, giúp người chơi kiting chiến thuật trước *Shooter* và *Boss*.
- [x] **Hoạt ảnh chi tiết hơn:** Đã hoàn thành squash/stretch, lật mượt, bụi chân, muzzle/slash/stomp flare, death dissolve, telegraph hút hạt, projectile ribbon trails và fix hướng quay Boss.
- [x] **Nhạc nền nhẹ (BGM):** Ambient drone + giai điệu ngũ cung thứ bằng Web Audio API trong `audio.ts`, có nút bật/tắt `BGM` riêng biệt với `SFX`.
- [x] **Hình riêng cho từng nhân vật** (xong ở V3.1).
- [ ] **Hình riêng cho `enemy_miniboss.png`** (nếu tìm được pack phù hợp trên `itch.io`).
- [x] **Mảnh Linh Hồn bị cộng hai lần ở Endless:** Đã sửa ở V3.3 — `recordStats` chỉ cộng phần chênh lệch `delta = max(0, earned - lastRunShards)` thay vì cộng lại toàn bộ ván.
- [ ] **Cân bằng độ khó (Playtest 1–5 phút):** Tinh chỉnh tốc độ spawn wave 3–6, máu `WARDEN ALPHA` (`1850`) và `CHRONO SOVEREIGN` (`4200`), lượng rơi XP và tốc độ hồi `Echo Dash`.
- [ ] **Kiểm chứng màn Level-Up & Boss Fight:** Chơi thực tế qua `03:00` và `05:00` để đảm bảo UI thanh máu Boss, banner cảnh báo và thẻ nâng cấp hiển thị đẹp, không đè nhau.

### V2 — Đã Hoàn Thành Trên Nhánh `feat/v2-meta-combat-polish`
- [x] **Chọn 3 lớp nhân vật (`src/game/meta.ts`):** *Chrono Ranger* (Cân bằng), *Ashen Duelist* (Tốc bắn nhanh, +1 xuyên sẵn), *Gilded Warden* (Máu trâu, sóng Echo rộng & mạnh).
- [x] **Đền Cổ Linh Hồn (Meta-progression):** Kiếm **Mảnh Linh Hồn (`◈`)** sau mỗi ván chơi và mua 6 nâng cấp vĩnh viễn cộng dồn (*Uy Lực Cổ*, *Sinh Mệnh Bền Bỉ*, *Phong Bộ*, *Dòng Thời Gian*, *Học Giả Tàn Tích*, *Chiêu Hồn*) — có nút hoàn trả 100% để build lại.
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

### V3.1 — Đã Hoàn Thành (24-12-2026): Nhẹ Máy, Cài Đặt, Database, Hình Riêng Từng Nhân Vật
- [x] **Hết giật.** Đo bằng Chrome 1920×1080 trên Intel UHD 630, khoảng 120 quái trong sân:

  | Cảnh | FPS trước | FPS sau | Card trước | Card sau |
  | :--- | ---: | ---: | ---: | ---: |
  | Màn chính (cảnh nền vẽ 30 khung/giây) | 26 | 60 | 28% | 25% |
  | Chọn nhân vật | 22 | 60 | 60% | 5% |
  | Đánh nhau | 18 | 60 | 21% | 36% |
  | Quái đang cháy | 0,4 | 60 | 0,3% | 38% |
  | Quái bị làm chậm | 0,3 | 60 | 0,2% | 35% |
  | Tạm dừng, chọn thẻ | 20 | 60 | 31% | 0% |

  Lúc đánh nhau card chạy nhiều hơn vì vẽ gấp hơn 3 lần số khung hình, còn CPU giảm từ 87–117% xuống 6–42%. Chọn **Giới hạn FPS: 30** thì card giảm gần một nửa.
- [x] **Cài đặt (`SettingsScreen.tsx`)**, mở bằng nút bánh răng: âm lượng chung, hiệu ứng, nhạc nền, độ sáng `60–160%`, chất lượng hình, giới hạn FPS, hiện FPS, cách ngắm, rung màn hình, số sát thương. Trong trận, nút bánh răng tạm dừng và mở luôn phần này. Các nút `AIM` / `BGM` / `SFX` / `II` cũ trên màn hình đã bỏ.
- [x] **Database (`database.ts`, IndexedDB):** lưu tiến trình, cài đặt và lịch sử từng trận trong trình duyệt. Save cũ ở `localStorage` tự chuyển sang. Muốn có tài khoản hoặc bảng xếp hạng online thì cần thêm máy chủ.
- [x] **Trang Thành tích (`RecordsScreen.tsx`):** kỷ lục, thống kê theo nhân vật, 10 trận điểm cao nhất và các trận gần đây.
- [x] **6 hình nhân vật riêng** thay cho một hình đổi màu. Bóng Echo và viên đạn cũng theo đúng nhân vật.
- [x] **Sửa lỗi có sẵn:** phím `Enter` ở trang Hầm ngục và Đền cổ, chữ có dấu bị lẫn kiểu chữ trên thẻ nâng cấp và tên bản đồ.

### V3.2 — Đã Hoàn Thành Trên Nhánh `feat/v3.2-supabase-backend`: Backend Supabase (PostgreSQL)
- [x] **Schema Postgres (`supabase/migrations/20261225_init_echo_drift_schema.sql`):** Project `echo-drift-game` (org `Game2D`, region `ap-southeast-1`, Postgres 17):
  - `public.profiles`: Hồ sơ tiến trình, Đền Cổ, nhân vật/map đã mở, cài đặt — bật RLS chỉ chủ tài khoản được đọc/sửa.
  - `public.runs`: Lịch sử từng trận (PK kép `(user_id, id)`), trigger `runs_sync_player_name` đồng bộ tên hiển thị từ `profiles` — đọc công khai, ghi/sửa chỉ chủ tài khoản.
  - `public.leaderboard`: View `security_invoker = true` lọc kỷ lục cao nhất theo từng `(user_id, map_id, hero_id)`.
- [x] **Client & đồng bộ (`src/game/supabase.ts`, `src/game/cloud.ts`):** Cài `@supabase/supabase-js` ghim phiên bản (`2.121.0`). Local-first với IndexedDB: chơi offline/chưa đăng nhập vẫn mượt 100%; đăng nhập sẽ gộp tiến trình (`max` số liệu, hợp nhất lớp nhân vật & map đã mở) và đồng bộ lịch sử trận.
- [x] **Giao diện tài khoản & Bảng xếp hạng:**
  - `SettingsScreen.tsx`: mục *Tài khoản & Cloud Save* (Đăng ký / Đăng nhập / Đổi tên hiển thị / Đồng bộ ngay / Đăng xuất).
  - `RecordsScreen.tsx`: thêm tab *Xếp hạng* toàn cầu, lọc theo hầm ngục & nhân vật, đánh dấu hàng của chính mình.
- [x] **Cấu hình môi trường:** `.env.example` (lên Git) và `.env.local` (gitignore, chỉ dùng Publishable Key `VITE_SUPABASE_PUBLISHABLE_KEY`).
- [ ] **Bảo mật nâng cao (tùy chọn sau này):** Chuyển luồng ghi điểm sang Edge Function / RPC xác thực để chống chỉnh sửa điểm từ phía client.

### V3.3 — Đã Hoàn Thành Trên Nhánh `feat/v3.3-hero-combat-mechanics`: 6 Cơ Chế Chiến Đấu Riêng Biệt
- [x] **Mỗi nhân vật một kiểu đánh thường & Echo riêng (`types.ts`, `meta.ts`, `engine.ts`, `renderer.ts`):**
  - **Chrono Ranger (`bow`):** Cung giương lực — đứng yên để tích lực (`0–100%`, tối đa `+75% ST`, `+2` xuyên, tên vàng xuyên giáp); Echo bắn lại đúng lực đã giương.
  - **Ashen Duelist (`blades`):** Song đao cận chiến 3 nhịp — 2 nhát quét trước mặt, nhát thứ 3 xoay **360°** phá đạn địch; chém trúng hồi nhanh Dash; lướt xuyên qua quái cũng chém.
  - **Gilded Warden (`hammer`):** Nện chùy diện rộng xuyên giáp Bruiser; **khiên phía trước** chặn & phản đạn địch — chặn đủ 3 phát cú nện kế **Bùng Chùy** (`+85% ST`, xóa đạn); Echo khiêu khích quái lao vào.
  - **Ember Pyromancer (`fireball`):** Cầu lửa để lại **vũng cháy** trên sàn (`3.2s+`); quái chết khi cháy nổ lan lửa sang con cạnh bên; lướt để lại vệt lửa; khắc chế mạnh *Swarm* (`×1.55 ST` trong lửa).
  - **Frost Alchemist (`flask`):** Đặt tối đa `3–6` **bình băng bẫy** nổ khi quái chạm; `2` cộng dồn lạnh → **ĐÓNG BĂNG** cứng (cản đường con sau); đánh vỡ băng gây `+45% ST` + mảnh băng; Echo hóa trụ băng chặn đường.
  - **Void Stalker (`dagger`):** Phi dao gắn **Ấn Hư Không**; lướt xuyên quái có ấn kích nổ **chắc chắn chí mạng** và hồi `0.25s` Dash; bấm `SPACE` khi Echo còn sống để **đổi chỗ tức thì** miễn phí.
- [x] **Phản ứng quái mới:** *Bruiser* giảm `25%` ST đạn từ phía trước (chùy/song đao/Echo/băng xuyên giáp); *Shooter* bị khiên Warden phản đạn; *Swarm* chịu `×1.55 ST` trong vùng cháy; quái *đóng băng* chặn đường quái đi sau.
- [x] **Sửa giao diện & thẻ:** Cập nhật `HeroSelectScreen.tsx` (hiện đòn đánh thường, cơ chế Echo, nhãn chỉ số chuẩn), `Hud.tsx` (bộ đếm giương cung / khiên chặn / bình bẫy / gợi ý `ĐỔI CHỖ`), `upgrades.ts` (mô tả tương thích cả 6 kiểu đánh).
- [x] **Sửa bug Endless Mảnh Linh Hồn:** chỉ cộng phần chênh lệch so với lần ghi trước trong cùng một trận.
- [x] **Giữ chuẩn 60 FPS:** Không dùng `ctx.filter`, `ctx.createPattern` hay `backdrop-filter`; vùng cháy & bình băng dùng glow bake sẵn (`fireGlow`, `frostGlow`).

### V3.4 — Đã Hoàn Thành Trên Nhánh `feat/v3.4-hero-upgrade-decks`: Bộ Thẻ Nâng Cấp Riêng Cho Từng Nhân Vật
- [x] **Lọc bộ thẻ theo lớp nhân vật (`upgrades.ts`, `types.ts`, `engine.ts`):** Loại bỏ hoàn toàn thẻ tầm xa (`multiShot`, `pierce`, `evoSoulPiercer`, `splashFire` cũ — giữ lại kiểu dữ liệu `classes: []` để lịch sử trận cũ vẫn đọc được).
- [x] **9 thẻ dùng chung + 2 Tiến Hóa chung:** `Chiến Ý Cổ Ngữ`, `Nhịp Đồng Hồ`, `Dư Chấn Thời Gian`, `Song Ảnh`, `Bước Chân Gió`, `Giáp Hộ Thân`, `Đèn Hút Hồn`, `Ấn Chí Mạng`, `Khắc Chế Cổ Ngữ` + *Siêu Tân Tinh Echo*, *Bộ Pháp Bão Tố*.
- [x] **24 thẻ riêng (3 thẻ + 1 Tiến Hóa cho mỗi nhân vật):**
  - **Chrono Ranger:** *Mưa Tên Quạt*, *Tiễn Xuyên Giáp*, *Dây Cung Thời Gian* → *Thần Tiễn Đồng Hồ*.
  - **Ashen Duelist:** *Đao Khí Tro Tàn*, *Vũ Điệu Song Đao*, *Bộ Pháp Ảnh Kiếm* → *Kiếm Bão Tro Tàn*.
  - **Gilded Warden:** *Địa Chấn Chùy*, *Thần Khiên Phản Lực*, *Sóng Chùy Rung Chuyển* → *Lôi Chùy Bất Hoại*.
  - **Ember Pyromancer:** *Dầu Tro Bùng Cháy*, *Liên Hoàn Cầu Lửa*, *Tro Tàn Lan Tỏa* → *Biển Lửa Tàn Tích*.
  - **Frost Alchemist:** *Túi Bình Vĩnh Cửu*, *Băng Giá Giòn Vỡ*, *Sương Đông Cứng Rắn* → *Kỷ Băng Hà*.
  - **Void Stalker:** *Loạt Dao Bóng Tối*, *Ấn Ký Vỡ Vụn*, *Bước Nhảy Khe Nứt* → *Đoạt Hồn Hư Không*.
- [x] **Giao diện minh bạch:** `UpgradeModal.tsx` gắn nhãn tên nhân vật trên thẻ riêng; `HeroSelectScreen.tsx` hiển thị dải chip bộ thẻ riêng của từng nhân vật.

### V3.5 — Đã Hoàn Thành Trên Nhánh `feat/v3.5-archetype-cards-stats`: Nhóm Thẻ Theo Hệ (Cận Chiến / Cơ Động / Nguyên Tố / Tầm Xa)
- [x] **Chỉ số chiến đấu mới (`types.ts`, `engine.ts`, `Hud.tsx`, `renderer.ts`):** Giáp giảm ST (`armor`, tối đa `55%`), Lá chắn ảo tự hồi sau `7s` (`shieldHp` hiện ngay trên thanh máu + vòng sáng quanh chân), Gai phản đòn (`thorns`), Hút máu khi hạ quái (`lifesteal`), Tốc & quãng lướt (`dashDistanceMult`), Thời gian bất tử sau lướt (`dashInvulnBonus`), Tập kích chí mạng sau Dash (`ambushCritBonus`), Kết liễu quái yếu máu (`executeThreshold`), và Cộng hưởng vùng nguyên tố (`casterEchoZone`, `elementalDmgMult`).
- [x] **12 thẻ theo hệ mới (`upgrades.ts`, gắn nhãn `Cận chiến` / `Cơ động` / `Nguyên tố` / `Tầm xa`):**
  - **Cận chiến (Duelist & Warden):** *Giáp Thép Cổ*, *Giáp Gai Tro Tàn*, *Lướt Xé Gió*, *Huyết Kiếm Cổ*, *Nhát Chém Kết Liễu*, *Khiên Hộ Mệnh*.
  - **Cơ động (Duelist, Void, Ranger):** *Linh Bộ Thời Không*, *Tập Kích Điểm Yếu*.
  - **Nguyên tố (Pyro & Frost):** *Áo Choàng Nguyên Tố*, *Vùng Cộng Hưởng*, *Triều Dâng Ma Lực*.
  - **Tầm xa (Ranger & Void):** *Tâm Điểm Sắc Bén*.

### V3.6 — Đã Hoàn Thành Trên Nhánh `feat/v3.6-hero-shield-and-crates`: Giáp Cơ Bản Từng Nhân Vật & Thùng Gỗ Phá Được
- [x] **Giáp cơ bản (`meta.ts`):** Mức chuẩn `50` (*Ashen Duelist* `50` + `8%` giảm ST), trâu nhất (*Gilded Warden* `85` + `16%`), khá (*Frost Alchemist* `55` + `6%`), nhẹ (*Chrono Ranger* `45`), mỏng (*Ember Pyromancer* `25`), không giáp (*Void Stalker* `0`). Hiển thị trực tiếp ở màn Chọn nhân vật và trên HUD (`+X` xanh + dải chắn dưới thanh HP).
- [x] **Thùng gỗ phá được (`assets.ts`, `engine.ts`, `renderer.ts`):** Sprite vẽ sẵn `bakeCrate` (nẹp sắt + đinh đồng, Y-sort 2.5D), bắt đầu với `12` thùng rải rác trong đấu trường, tự hồi thêm mỗi `14s` (tối đa `14` thùng). Phá bằng mọi đòn đánh/Echo/kỹ năng `[F]` để rơi ngẫu nhiên **XP (`42%`)**, **Bình Máu (`28%`)**, hoặc **Hộp Giáp (`30%`, `⛨`, `+30` lá chắn)**.

### V3.7 — Đã Hoàn Thành Trên Nhánh `feat/v3.7-solid-clean-refactor`: Tái Cấu Trúc SOLID / OOP
- [x] **`src/game/combatStrategies.ts` (Strategy Pattern — OCP & DIP):** Tách toàn bộ đòn đánh thường & kỹ năng `[F]` của 6 lớp nhân vật thành registry `COMBAT_STRATEGIES` dùng interface hẹp `HeroCombatContext`. Thêm nhân vật mới sau này chỉ cần đăng ký 1 strategy, không sửa `engine.ts`.
- [x] **`src/game/crateSystem.ts` (SRP & DIP):** Đóng gói vòng đời thùng gỗ phá được (`CrateSystem`: sinh thùng, hồi thùng, sát thương, rung, rơi đồ XP/Máu/Giáp) qua `CrateSystemHooks`.
- [x] **`src/game/hazardSystem.ts` (SRP & DIP):** Đóng gói vùng cháy & bình băng bẫy (`HazardSystem`: giới hạn pool, kích hoạt bẫy, đóng băng, lan lửa) qua `HazardSystemHooks`.
- [x] **`src/game/playerFactory.ts` (Factory & Pure Helpers):** Tách `createInitialPlayer`, `calcXpToNext`, `resolvePillarCollision`, `clampToArena`, `rollPlayerDamage`.
- [x] **`src/game/engine.ts` gọn nhẹ hơn (`3,557` → `2,932` dòng, `-625` dòng):** Đóng vai trò điều phối vòng lặp & state machine sạch sẽ.

### V4.0 — Đã Hoàn Thành Trên Nhánh `feat/v4.0-cleanup-bugfix-web-perf`: Dọn Rác, Vá Bug & Tối Ưu Web
- [x] **Tài nguyên gọn nhẹ:** Xóa 2 ảnh chết `player.png` & `player_echo.png` (`-124.6 KB`), nén 7 sprite PNG → WebP qua `scripts/optimize_assets.py` (`655.4 KB → 158.1 KB`, `-75.9%`).
- [x] **Tối ưu khởi động web:** Self-host font `@fontsource/cinzel`, `inter`, `jetbrains-mono` (subset VI/Latin, 0 request CDN ngoài), `base: './'`, progressive asset loading, tách chunk `vendor-react`, `vendor-supabase`, `React.lazy` cho màn phụ, lazy-load Supabase.
- [x] **Sửa bug & bảo mật cloud:** Chống nhân đôi Mảnh Linh Hồn khi sync 2 thiết bị (`totalShardsEarned - totalSpent`), flush sync trên `pagehide`/`visibilitychange`, reset promise IndexedDB khi lỗi, sửa `elementalDmgMult` thiếu ở burn/explosion, thêm `clampToArena` khi Void đổi chỗ, `deferredHits` chống splice lỗi vòng lặp, đặt trần `shockwaves`/`xpOrbs`/`projectiles`.
- [x] **Tách UI & Kiểm thử:** Tách `SettingsPanel.tsx` & `CloudAccountSection.tsx`, thêm `vitest`, `.github/workflows/ci.yml`, `tests/` (`11` test ban đầu).

### V4.1 — Đã Hoàn Thành Trên Nhánh `feat/v4.1-solid-systems-echo-depth`: SOLID Nâng Cao & Đột Phá Gameplay
- [x] **Hoàn thiện SOLID / OCP / SRP:**
  - `src/game/waveDirector.ts` (`WaveDirector`), `src/game/vfxSystem.ts` (`VfxSystem`), `src/game/altarSystem.ts` (`AltarSystem`), `src/game/spatialGrid.ts` (`SpatialGrid` — thay thế kiểm tra 10 quái theo thứ tự spawn!).
  - Đưa toàn bộ nhánh `if (p.attack === ...)` còn lại vào lifecycle hooks của `COMBAT_STRATEGIES` (`onDashTick`, `onEchoBurst`, `onEnemyKilled`, `onEnemyBulletBlock`).
  - `engine.ts` giảm tiếp xuống **`2,765` dòng** (từ `3,557` dòng).
- [x] **Echo Chain Reaction (`COMBO ECHO`):** Khi 2 Bóng Echo nằm gần nhau (có đường nối nét đứt vàng trên sân), 1 bóng nổ sẽ kích nổ dây chuyền bóng còn lại với **`+50% ST` & `+25%` bán kính**!
- [x] **Boss Đa Pha (`<50% HP`):** Boss & Mini-Boss nổi giận ở Pha II — tăng tốc `18%`, gọi đệ trợ thủ, bắn vòng xoáy nhanh & dày hơn kèm vòng đất đỏ rực.
- [x] **Bệ Huyết Ấn (Dynamic Altar Events):** Xuất hiện mỗi `90s` (lần đầu ở `01:15`), đứng giữ vòng `3.8s` để nhận **`+20 ◈`**, **`+35 HP`**, đầy khiên và **+1 Cấp mới miễn phí**!
- [x] **Chế độ Thử Thách Ngày (Daily Seed):** Dùng `createSeededRng(YYYYMMDD)` từ `src/game/rng.ts` — bấm `THỬ THÁCH NGÀY` ngay trên màn hình Title.

### ▶ VIỆC LÀM TIẾP THEO — Cân Bằng Thực Chiến & Mở Rộng V3.5/V4

> **Yêu cầu:** mỗi nhân vật có cơ chế khác nhau, không phải ai cũng đánh bằng cách bắn. Cách đánh quái cũng khác nhau. Tìm hiểu các game hầm ngục, game idle, sinh tồn 2D và Soul Knight để tham khảo, không sao chép.

**Hiện trạng trong code.** Cả 6 nhân vật dùng chung một đòn đánh thường: `firePlayerVolley` trong `engine.ts`, bắn loạt đạn vào quái gần nhất. Họ chỉ khác chỉ số, hiệu ứng gắn vào viên đạn (xuyên, nổ lan, cháy, chậm, chí mạng), hình viên đạn và kỹ năng `F`. *Ashen Duelist* mang song đao mà vẫn bắn từ xa.

**Các game khác làm thế nào** (tra ngày 24-12-2026):

| Game | Nhân vật khác nhau ở đâu | Điều đáng học |
| :--- | :--- | :--- |
| **Soul Knight** (hầm ngục) | *Engineer* dựng ụ súng tự bắn, tối đa 3 cái. *Rogue* lăn né, miễn sát thương 0,5 giây. *Elf* gọi tinh linh đánh cùng. *Wizard* gọi sét làm choáng. | Mỗi người có một nút làm đổi cách đứng và cách di chuyển, không chỉ tăng số. |
| **20 Minutes Till Dawn** (sinh tồn 2D) | *Scarlett* cứ phát thứ 3 phóng sóng lửa. *Yuki* cứ phát thứ 6 thả bướm băng. *Luna* nạp đạn thì mở hố đen hút quái. *Lilith* gọi hồn từ quái vừa chết. *Dasher* mỗi 10 giây hóa hươu bất tử húc quái. | Một nhịp riêng (đếm phát, lúc nạp đạn, lúc quái chết) là đủ thấy khác. |
| **Halls of Torment** (sinh tồn 2D) | *Cleric* đánh cả vùng nhưng sát thương chia đều cho quái trúng và không bao giờ chí mạng. *Exterminator* phun lửa gây cháy. *Sage* vào trận không có vũ khí, lấy kỹ năng nào làm vũ khí chính cũng được. | Đòn gốc có cả điểm mạnh lẫn điểm yếu rõ ràng. |
| **Vampire Survivors** (sinh tồn 2D) | Mỗi người một vũ khí khởi đầu: *Gennaro* ném dao và được thêm 1 viên đạn, *Poe* có vùng tỏi gây sát thương quanh người. | Hình dạng đòn đánh quyết định người chơi đứng gần hay xa. |
| **Loop Hero** (tự đánh, gần với idle) | *Necromancer* đánh thường là gọi lính xương. *Rogue* cầm hai vũ khí và nhận đồ qua chiến lợi phẩm. | Khác cả cách nhận thưởng, không chỉ cách đánh. |

Nguồn: Soul Knight ([nhân vật](https://soul-knight.fandom.com/wiki/Characters), [Engineer](https://soul-knight.fandom.com/wiki/Engineer), [Rogue](https://soul-knight.fandom.com/wiki/Rogue)) · [20 Minutes Till Dawn](https://20minutestilldawn.wiki.gg/wiki/Characters) · Halls of Torment ([GamePressure](https://www.gamepressure.com/newsroom/cleric-build-in-halls-of-torment/za578f), [Gamezebo](https://www.gamezebo.com/walkthroughs/halls-of-torment-characters/)) · [Vampire Survivors](https://gameplay.tips/guides/vampire-survivors-ultimate-basic-guide-weapons-passive-boosts-characters-etc.html) · [Loop Hero](https://www.pcgamer.com/loop-hero-classes/). Riêng 20 Minutes Till Dawn đọc trực tiếp từ wiki, các game còn lại lấy qua kết quả tìm kiếm nên cần kiểm lại nếu muốn dùng số liệu.

**Đề xuất cho 6 nhân vật** (gợi ý ban đầu, đổi thoải mái):

| Nhân vật | Đòn đánh thường | Nhịp riêng | Echo Dash khác đi | Chơi giỏi là |
| :--- | :--- | :--- | :--- | :--- |
| **Chrono Ranger** | Bắn cung tầm xa, người duy nhất còn bắn liên tục | Đứng yên thì giương cung, tên mạnh dần và xuyên nhiều quái | Bóng bắn lại đúng mũi tên mạnh nhất vừa bắn | Biết lúc nào dừng lại giương cung |
| **Ashen Duelist** | Chém song đao tầm gần, chuỗi 3 nhát, nhát thứ 3 xoay tròn | Chém trúng thì lượt lướt hồi nhanh hơn | Lướt xuyên qua quái là chém, bóng lặp lại nhát chém | Áp sát, lướt ra lướt vào |
| **Gilded Warden** | Nện chùy xuống đất, trúng cả vùng trước mặt, chậm mà nặng | Khiên chặn đạn từ phía trước, chặn đủ thì cú nện kế tiếp nổ lớn | Bóng khiêu khích, quái quay sang đánh bóng | Quay mặt đúng hướng, gom quái |
| **Ember Pyromancer** | Ném cầu lửa tạo vũng cháy vài giây trên sàn | Quái chết khi đang cháy thì lửa lan sang con bên cạnh | Lướt để lại một vệt lửa | Dẫn quái chạy qua lửa |
| **Frost Alchemist** | Đặt bình băng xuống sàn, tối đa 3 bình, quái lại gần thì vỡ | Quái lạnh đủ lâu thì đóng băng, đánh vỡ văng mảnh băng | Bóng hóa trụ băng chặn đường | Đặt bẫy trước rồi dụ quái vào |
| **Void Stalker** | Phi dao đánh dấu quái | Lướt xuyên qua quái có dấu thì dấu nổ, chắc chắn chí mạng | Bấm `Space` lần nữa để đổi chỗ với bóng | Đánh dấu nhiều con rồi lướt một đường |

**Quái cũng nên phản ứng khác:** *Bruiser* có giáp mặt trước, đánh sau lưng hoặc dùng chùy mới đau. *Shooter* bị khiên phản lại đạn. *Swarm* chết nhanh trong vùng cháy. *Chaser* bị đóng băng thì cản đường con phía sau.

**Cách làm trong code:**
- [x] Thêm trường `attack` vào `HeroClassDefinition` (`types.ts`, `meta.ts`), rồi rẽ nhánh ở `performHeroAttack` trong `engine.ts` thay cho lời gọi `firePlayerVolley`, giống cách `triggerSignatureSkill` đang làm cho phím `F`.
- [x] Bóng Echo gọi lại đúng đòn đó (`updateEchos` gọi `performHeroAttack`), nên mỗi nhân vật tự có Echo riêng.
- [x] Đã làm đủ cả 6 nhân vật (*Ashen Duelist*, *Gilded Warden*, *Ember Pyromancer*, *Frost Alchemist*, *Void Stalker*, *Chrono Ranger*).
- [x] Đã cập nhật 4 thẻ (`Tam Phân Ảnh`, `Xuyên Giáp Cổ`, `Hỏa Ấn Tro Tàn`, `Xuyên Tâm Linh Hồn`) để tương thích cả 6 kiểu đánh.
- [x] Đã sửa lại 4 thanh chỉ số và lời mô tả ở trang Chọn nhân vật cho khớp.
- [ ] **Playtest cân bằng:** Kiểm chứng từng nhân vật vượt mốc `03:00` và `05:00`, tinh chỉnh sát thương nếu lớp nào quá mạnh/yếu.

### V3.5 / V4 — Ý Tưởng Khác Biệt Để Đưa Game Ra Thị Trường
- [x] **Phòng / Sự Kiện Hầm Ngục Động (Dynamic Dungeon Rooms):** Cứ mỗi 90s mở *Bệ Huyết Ấn* (`AltarSystem`), giữ vòng `3.8s` để nhận `+20 ◈`, hồi máu, đầy giáp ảo & chọn **Cổ Vật Lời Nguyền**.
- [x] **Di Vật & Lời Nguyền (Relics + Risk/Reward Curses — V4.2):** `src/game/relics.ts` + `RelicModal.tsx` với 6 cổ vật đánh đổi lợi/hại (*Chén Hắc Ám*, *Đồng Hồ Nứt*, *Ấn Phản Gió*, *Huy Hiệu Tham Lam*, *Khiên Đá Cổ*, *Lưỡi Đoạt Mệnh*), có nút bỏ qua lấy `+30 ◈`.
- [x] **Đa Pha Boss (Multi-phase Bosses — V4.1):** Khi Boss tụt dưới `50% HP`, nổi giận Phase II (`+18%` tốc, triệu hồi đệ, vòng xoáy dày).
- [x] **Bẫy Môi Trường Tương Tác (V4.2):** `src/game/biomeHazards.ts` — *Hầm Mộ Băng Giá* có vùng băng trơn (+15% tốc người chơi, làm chậm quái 25%); *Lò Rèn Cổ Đại* có hố lửa phun định kỳ có cảnh báo trước.
- [x] **Đánh Đòn Chuyển Chế Độ (Echo Chain Reaction — V4.1):** Nếu 2 Bóng Echo nằm gần nhau khi 1 bóng nổ, kích nổ dây chuyền `+50% ST` & `+25%` phạm vi.
- [x] **Thử Thách Ngày đồng bộ & Bảng xếp hạng Ngày (V4.2):** Seed định danh áp dụng luôn cho `rollUpgradeChoices(..., rng)`; migration additive `supabase/migrations/20261229_add_daily_seed_leaderboard.sql` + tab **Ngày** trong `RecordsScreen.tsx` (tự fallback an toàn nếu chưa chạy migration).
- [x] **Tách `LootSystem` (V4.2):** `src/game/lootSystem.ts` quản lý XP orb (kèm gộp khi đạt `MAX_XP_ORBS`), pickup và bảng rơi đồ quái.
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

## 6. Quy Tắc Giữ Game Nhẹ
Các lỗi này từng làm game tụt còn dưới 1 FPS, đừng lặp lại khi thêm hiệu ứng mới:
- **Không dùng `ctx.createPattern()` với ảnh** trên canvas chính: Chrome sẽ chuyển cả canvas sang vẽ bằng CPU.
- **Không dùng `ctx.filter` trong lúc vẽ mỗi khung hình.** Cần đổi màu (cháy, băng, bóng Echo) thì tạo sẵn bản đổi màu một lần trong `assets.ts`.
- **Không dùng `backdrop-filter`, không bọc `filter` quanh cả màn hình** khi trận đang chạy. Độ sáng gắn riêng cho canvas và từng mảnh giao diện (`.game-shell--tuned`), rẻ hơn hẳn.
- **Cảnh đứng yên chỉ vẽ một lần** (`needsRender` trong `engine.ts`), màn chính vẽ 30 khung/giây: chi phí chính là số khung hình, không phải số quái.
- Thanh máu và các thanh khác co giãn bằng `transform`, không đổi `width`.
- Bật **Hiện FPS** trong Cài đặt để kiểm tra nhanh sau mỗi lần thêm hiệu ứng.

---

## 7. Cách Tiếp Tục Ở Phiên Sau
Khi quay lại làm tiếp, chỉ cần nhắn: *"Đọc `PLAN.md` và tiếp tục làm [tên mục bạn muốn]"* (ví dụ: *"làm cơ chế đánh gần cho Ashen Duelist"* hoặc *"cân bằng Boss"*).
