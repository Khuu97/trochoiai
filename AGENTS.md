# Trò chơi AI – hướng dẫn cho AI cộng tác

Cổng game học tập cho giáo viên Lịch sử (thầy Khữu, trường ESH). Viết tiếng Việt, xưng "thầy".
Link chạy: https://trochoiai.vercel.app. Đẩy lên nhánh `main` thì Vercel tự deploy sau khoảng 1 phút. Web tĩnh, không có bước build.

## Làm việc trên kho
- Làm trên nhánh riêng và mở Pull Request, không đẩy thẳng lên `main` (có nhiều AI cùng sửa, dễ ghi đè nhau). Thầy duyệt rồi mới gộp.
- Không sửa file `m/*.txt` (model nhân vật base64) trừ khi được yêu cầu.

## Cấu trúc
- `index.html`: trang chủ (header, tab 🎮 Trò chơi / 📚 Kho đề). Mảng `GAMES` liệt kê game; hàm `route()` mở game trong iframe theo hash (`#menu`, `#kho-de`, `#dau-tri`, `#g-race|boss|penalty|climb|tower|treasure`). Chứa code Kho đề (`all`, `active`, `use`, `parse`, `make`, `toText`).
- `dau-tri.html`: Đấu trí 1-1 (Three.js 0.160, 4 nhân vật KayKit CC0: Knight, Barbarian, Rogue, Mage). Mỗi đội có câu hỏi ngẫu nhiên riêng, 20s/câu; đúng = gây sát thương theo tốc độ, sai/hết giờ = bị phản đòn, 3 đúng liên tiếp = tuyệt chiêu, trận 180s.
- `eduplay.html`: 6 game 3D (đua xe, boss, penalty, leo núi, tháp, kho báu), Three.js r128. Đã ẩn menu riêng; mở thẳng phần thiết lập bằng `#g-<id>`.
- `cauhoi-mau.js`: 24 câu Sử mẫu (`window.CAUHOI_MAU`).
- `m/*.txt`: model nhân vật dạng base64.

## Tài liệu thêm
- `docs/NHAN-VAT.md`: nguồn nhân vật 3D, cách game nạp model, cách thêm nhân vật mới.

## Quy tắc bắt buộc
1. Mọi game mới phải nằm trong link này: thêm 1 file HTML, 1 mục vào `GAMES`, và xử lý trong `route()`. Không tạo link riêng.
2. Mọi game dùng chung một nguồn câu hỏi: localStorage `tcai_sets` (danh sách bộ đề) và `tcai_active` (bộ đang chọn). Không tự làm kho câu hỏi riêng.
3. Định dạng câu hỏi: `[câu hỏi, đáp án đúng, sai1, sai2, sai3, giải thích, (vị trí cố định)]`.
4. Kho đề nhận Word (.docx), Excel/CSV, txt/dán; đánh dấu đáp án bằng gạch chân/in đậm hoặc bảng đáp án.
5. Giao diện nền tối, đẹp, chữ to để chiếu lớp; không hiện menu riêng của từng game. Nút "← Tất cả game" do trang cha lo.
6. Nội dung Lịch sử chỉ lấy từ SGK/giáo án thầy gửi, không tự bịa năm, sự kiện.
7. Không dùng nhân vật có bản quyền (Pokémon...). Dùng nhân vật gốc hoặc CC0.
8. Cuối mỗi việc, gợi ý ngắn nên dùng model nào cho việc tiếp theo.
