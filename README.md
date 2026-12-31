# TRADING WITH INSOMNIA

Ứng dụng web phân tích thị trường tài chính (**Next.js App Router, Tailwind CSS, TypeScript**) giao diện nền trắng + xanh Navy hiện đại, hỗ trợ chuyển nhanh **Sáng / Tối**, tối ưu cho **điện thoại** và tích hợp **TradingView thời gian thực** cùng **Trợ lý Gemini AI**.

## Tính năng chính

1. **Biểu đồ TradingView thời gian thực**:
   - Thanh chuyển nhanh các cặp phổ biến: `XAU/USD`, `EUR/USD`, `GBP/USD`, `USD/JPY`, `BTC/USD`, `Dầu WTI`, `Dầu Brent`, `DXY` (cùng `XAG/USD`, `AUD/USD`, `NAS100`, `US30`, `US10Y` trong Watchlist).
   - Đủ 8 khung thời gian: `M1`, `M5`, `M15`, `M30`, `H1`, `H4`, `D1`, `W1`.
   - Bật/tắt nhanh chỉ báo `EMA 20`, `EMA 50`, `RSI`, `MACD` và tùy chọn bảng màu nến.
   - Đồng bộ tự động giao diện **Sáng / Tối** trực tiếp vào nền biểu đồ TradingView.

2. **Cá nhân hóa — Hồ sơ Trader (`localStorage`)**:
   - Tên hiển thị, múi giờ giao dịch (mặc định `GMT+7`) kèm đồng hồ mở/đóng **Phiên Á / Âu / Mỹ**.
   - Phong cách (`Scalping` / `Intraday` / `Swing`), phiên ưu tiên, quy tắc giao dịch cá nhân.
   - Chỉnh trực tiếp **Vốn đang có ($)**, **% Rủi ro/lệnh**, **R:R tối thiểu** ngay trong khung phân tích AI.
   - Tùy chỉnh Watchlist, màu nến và bố cục Đầy đủ / Gọn.

3. **Trợ lý Gemini AI Phân tích (Backend bảo mật `/api/analyze`)**:
   - Chọn trực tiếp model `Gemini 3.5 Flash-Lite` (mặc định siêu nhanh) hoặc `Gemini Helium` (phân tích sâu, chế độ `minimal` tối ưu tốc độ), hỗ trợ Free Tier (dự phòng OpenAI nếu cần).
   - Đọc ảnh chụp biểu đồ (Vision: tải lên, kéo thả, hoặc `Ctrl+V` dán trực tiếp).
   - Tự động gửi kèm **Hồ sơ Trader** & vốn đang có để ước lượng **Khối lượng vào lệnh (Lot size)**, **Lỗ SL ($)**, **Lời TP2 ($)**, **Xu hướng & Động lượng**, **3 kịch bản (Tăng / Giảm / Sideways)** kèm xác suất và điều kiện vô hiệu hóa.
   - Lưu lịch sử phân tích trên `localStorage` theo từng mã, có tuyên bố miễn trừ trách nhiệm rõ ràng.

4. **Tối ưu trên điện thoại**:
   - Thanh điều hướng nhanh dưới đáy màn hình (`Biểu đồ` • `Gemini AI` • `Hồ sơ`).
   - Thanh chọn mã và khung thời gian vuốt ngang mượt mà.

## Cài đặt & chạy trên máy cá nhân

```bash
npm install
cp .env.local.example .env.local
```

Mở file `.env.local` và điền API Key từ [Google AI Studio](https://aistudio.google.com/apikey):

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
```

Sau đó chạy ứng dụng:

```bash
npm run dev
```

Mở `http://localhost:3000` trên trình duyệt.

## Lưu ý miễn trừ trách nhiệm

Mọi nội dung phân tích trong ứng dụng chỉ mang tính chất **tham khảo kỹ thuật**, không phải lời khuyên đầu tư hay khuyến nghị tài chính.
