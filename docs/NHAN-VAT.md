# Nhân vật 3D và cách thêm nhân vật mới

## Đội hình Đấu trí hiện tại

Đội Xanh mặc định dùng Pháp sư Thạch Anh (Amethyst), đội Đỏ dùng Hộ Vệ Sư Tử (Lion). Hai đội có thể chọn cùng tướng. Game tải song song ba mô hình qua amethyst.js, lion.js và viking.js. Nếu một tệp tải lỗi, chọn Tải lại hoặc dùng tướng đã tải cho cả hai đội.

Các mục về KayKit và heroes.js dưới đây mô tả các phiên bản trước. Đấu trí đã ngừng nạp heroes.js. Giữ tài nguyên dùng chung cho game khác.

## Nguồn
- Bộ **KayKit Character Pack: Adventurers** của Kay Lousberg, giấy phép **CC0** (dùng tự do, kể cả thương mại).
- Tải: github.com/KayKit-Game-Assets (kho "KayKit-Character-Pack-Adventurers"). Có sẵn các model .glb: Knight, Barbarian, Mage, Rogue, Rogue_Hooded...
- Không dùng nhân vật có bản quyền (Pokémon, Disney...). Nhân vật mới phải là CC0 hoặc tự thiết kế gốc.

## Kho đang lưu thế nào
Thư mục `m/` chứa 4 file `.txt`: Knight, Barbarian, Rogue_Hooded, Mage. Mỗi file là file `.glb` đã giản lược (bỏ bớt hoạt ảnh/vật thừa bằng @gltf-transform) rồi **mã hóa base64** thành một dòng chữ. Lý do: chỗ chứa artifact không phục vụ đuôi `.glb`, nên phải đổi sang `.txt`.

## Cách game nạp nhân vật (dau-tri.html, khoảng dòng 335-341)
1. `fetch('m/<Tên>.txt')` lấy chuỗi base64.
2. `atob()` giải mã, đổi thành `ArrayBuffer`.
3. `GLTFLoader.parseAsync(buffer, '')` dựng model Three.js.
4. Tạo `AnimationMixer`; các hoạt ảnh gom vào `clips` theo tên. Phát bằng `play(a, 'Idle')`.

Tên hoạt ảnh đang dùng: `Idle`, `Running_A`, `Cheer`, và đòn đánh riêng từng nhân vật (xem `KIT`).

## Hai bảng cấu hình trong dau-tri.html
- `HERO` (khoảng dòng 139): chỉ số và mô tả. Trường: `ten` (tên Việt), `hp` (máu), `cong` (công), `thu` (giáp %), `ult` (hệ số tuyệt chiêu), `chieu` (tên chiêu), `mo` (mô tả ngắn), `um` (mô tả tuyệt chiêu).
- `KIT` (khoảng dòng 334): hoạt ảnh đánh và màu hiệu ứng. Trường: `atk` (tên hoạt ảnh đánh), `fx` (màu hiệu ứng), `far` (true nếu đánh xa).

Chỉ số đã cân bằng bằng mô phỏng (tỉ lệ thắng mỗi nhân vật khoảng 47–53%). Đổi chỉ số hoặc thêm nhân vật thì phải mô phỏng lại, không để một nhân vật vượt trội.

## Thêm một nhân vật mới (ví dụ Rogue không mũ)
1. Lấy file `.glb` CC0 từ kho KayKit (hoặc nguồn CC0 khác).
2. Giản lược bằng `npx @gltf-transform/cli optimize in.glb out.glb` (giữ hoạt ảnh Idle, Running_A, Cheer và đòn đánh), nên dưới khoảng 800 KB.
3. Mã hóa base64 một dòng: `base64 -w0 out.glb > m/<Tên>.txt` (Linux) hoặc `[Convert]::ToBase64String([IO.File]::ReadAllBytes("out.glb")) | Set-Content m/<Tên>.txt` (PowerShell).
4. Thêm mục vào `HERO` và `KIT` với đúng tên file (không đuôi). In ra tên hoạt ảnh thật của model để điền `atk`:
   `g.animations.map(c=>c.name)` trong `make()`.
5. Thêm tên vào danh sách chọn nhân vật (màn chọn có ảnh chân dung dựng từ chính model).
6. Mô phỏng cân bằng, chạy thử trên trình duyệt, rồi mở Pull Request.

## Lưu ý kỹ thuật
- Three.js phải đúng bản 0.160 (importmap ở đầu dau-tri.html); EduPlay dùng r128 riêng, không trộn.
- Mỗi model nạp xong phải `clone()` vật liệu (code đã làm) để đổi màu hiệu ứng không ảnh hưởng nhân vật khác.
- Máy lớp học yếu: giữ model nhẹ, tránh thêm quá nhiều đèn/bóng đổ.

## Phong cách vẽ trước đây (heroes.js, 19/12/2026 – theo ảnh bìa)
Bốn nhân vật dựng trực tiếp bằng Three.js trong `heroes.js`: dáng người lớn (`HIP` = độ cao hông), khối góc cạnh (flatShading), viền mực mảnh (`outline`), ánh viền (`rim`). Chi tiết phát sáng dùng `shine()` (vật liệu sáng để bloom bắt): khe mắt mũ Hiệp sĩ, lưỡi kiếm, lưỡi rìu, dây cung, mắt và pha lê Pháp sư. Hiệp sĩ có khiên hình sư tử (`lionShape`), Pháp sư có vòng phép xoay quanh đầu gậy (`aura`).

## Sân "Đấu trường" (dau-tri.html, hàm `colosseum`)
Hai tầng vòm đá, tầng mái, cờ đỏ nguyệt quế, lư lửa, tàn lửa bay, sao và trăng. Các khối cùng màu được gộp thành một lưới cho máy yếu. Nút "Góc nhìn" đổi giữa Ngang (rộng, thấy khán đài) và Trên cao; lựa chọn lưu ở `tcai_duel_view`.

## Chuyển động mềm (heroes.js, `settle`)
Mỗi khớp (thân, đầu, áo choàng, tay, chân) đuổi theo tư thế mục tiêu bằng lò xo giảm chấn nên đổi động tác không bị "bật" mà có đà và nảy nhẹ; áo choàng lò xo yếu hơn nên bay trễ theo thân. Đứng yên có thở, đổi trọng tâm, đầu nghiêng nhẹ. Muốn cứng hay mềm hơn thì đổi hai số `k` (độ cứng) và `c` (giảm chấn) trong mảng `springs`. Trong trận: thời gian chạy tỉ lệ với quãng đường, xoay người có làm mượt, camera trôi rất nhẹ.

## Hộ Vệ Sư Tử (Lion)

- Nguồn là mô hình Meshy do thầy bàn giao trong `Ban_giao_Ho_Ve_Su_Tu.zip`. `lion.glb` là bản rút gọn `knight_meshy_rigged.glb`, giữ nguyên 5 clip. Không dùng bản gốc 10 MB.
- Sau khi hiển thị bốn nhân vật cũ, Đấu trí tải `lion.js` và GLB một lần. `SkeletonUtils.clone` (Three.js r160) tách xương và bộ trộn hoạt ảnh cho mỗi đội. Vật liệu được sao chép để đổi màu riêng.
- Đòn thường dùng Triple_Combo_Attack, với ba nhịp hình ảnh nhưng chỉ nhịp cuối gọi hàm tính hiển thị sát thương. Sư Tử Gầm dùng Skill_03. BeHit_FlyUp và Arise dùng khi bị đánh, Dead dùng khi gục. Vị trí ngang do sân đấu điều khiển để tránh trượt khỏi sân.
- Kiểm thử bằng cách chọn Lion cho cả hai đội, trả lời đúng ba lần liên tiếp ở chế độ Cơ bản, sau đó trả lời sai. Kiểm tra HP đối phương giảm 15 mỗi lượt, đội trả lời sai mất 5 HP. Đổi nhân vật rồi chơi lại.

## Pháp sư Thạch Anh (Amethyst)
- Trong Đấu trí, nhân vật này thay Hiệp sĩ. Không xóa tài nguyên Knight của các game khác.
- Nguồn do thầy cung cấp là Meshy_AI_Amethyst_Arcane_Sorcerer_20261220_animate.glb. Bản amethyst.glb có 34.066 tam giác, giữ Idle, Alert, BeHit_FlyUp, Arise và Dead.
- amethyst.js điều khiển tay phải khi thi triển phép từ Alert. Nếu thay hoặc đơn giản hóa GLB, xác định lại đỉnh 1226 trên viên đá ở đầu trượng trong tip().
- Thử chọn cả hai đội, kiểm tra màu áo, đòn thường và Bão Thạch Anh khi đúng ba câu liên tiếp ở chế độ Cơ bản. Mỗi lượt tính sát thương một lần.

## Viking Rìu Chiến (Viking)

- Mô hình do thầy cung cấp trong Meshy_AI_Axe_Bearing_Viking_Warrior_20261220_animate.glb. Bản viking.glb đã giảm lưới và nén ảnh, giữ Idle, Running, Attack, Dead, BeHit_FlyUp và Arise.
- viking.js giữ chuyển động dọc, sân điều khiển quãng chạy. Đòn Attack chạm mục tiêu ở khoảng 1,1 giây trong clip 2,8 giây trước khi tăng tốc. Hiệu ứng sét chỉ minh họa, sát thương tính một lần khi rìu bổ xuống.
- Thử chọn Viking cho cả hai đội và đánh đúng ba câu liên tiếp ở chế độ Cơ bản để xem Bổ Rìu Sấm Sét.
