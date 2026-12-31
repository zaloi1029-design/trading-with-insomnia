import { NextRequest, NextResponse } from "next/server";
import {
  AIAnalysisResult,
  GeminiModelId,
  TimeframeKey,
  TraderProfile,
} from "@/types/terminal";

export const maxDuration = 60;

interface AnalyzeRequestBody {
  symbol: string;
  symbolName?: string;
  timeframe: TimeframeKey;
  activeIndicators?: string[];
  currentPrice?: string;
  userNotes?: string;
  imageBase64?: string;
  imageMimeType?: string;
  profile: TraderProfile;
  geminiModel?: GeminiModelId;
  demoMode?: boolean;
}

const DEFAULT_GEMINI_MODEL: GeminiModelId = "gemini-3.5-flash-lite";

const ALLOWED_GEMINI_MODELS = new Set<string>([
  "gemini-helium",
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-4-hydrogen",
]);

function normalizeGeminiModelName(candidate?: string): string {
  const cleaned = candidate?.trim();
  if (!cleaned) return DEFAULT_GEMINI_MODEL;
  if (ALLOWED_GEMINI_MODELS.has(cleaned)) return cleaned;
  // Tự động nâng cấp nếu env var hoặc client còn giữ tên model cũ đã bị Google đóng với key mới
  if (/^gemini-(1\.5|2\.0|2\.5)-/i.test(cleaned)) {
    return DEFAULT_GEMINI_MODEL;
  }
  return cleaned;
}

const ALLOWED_IMAGE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);

const MAX_BASE64_LENGTH = 8 * 1024 * 1024; // ~6MB binary

const DISCLAIMER_TEXT =
  "Đây chỉ là phân tích kỹ thuật tham khảo được tạo bởi AI dựa trên dữ liệu và hồ sơ người dùng cung cấp, không phải lời khuyên đầu tư hay khuyến nghị mua bán tài chính. Giao dịch hàng hóa (Vàng, Dầu thô) có rủi ro đòn bẩy cao — luôn tự kiểm chứng và tuân thủ quản trị vốn.";

function getProviderConfig(): {
  configured: boolean;
  provider: "gemini" | "openai" | "none";
  model: string;
} {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    return {
      configured: true,
      provider: "gemini",
      model: normalizeGeminiModelName(process.env.GEMINI_MODEL),
    };
  }
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    return {
      configured: true,
      provider: "openai",
      model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
    };
  }
  return {
    configured: false,
    provider: "none",
    model: "unconfigured",
  };
}

export async function GET() {
  return NextResponse.json(getProviderConfig());
}

function buildSystemPrompt(profile: TraderProfile): string {
  const maxRiskUsd = ((profile.capitalUsd || 10000) * (profile.maxRiskPercent || 1)) / 100;
  const sessions = (profile.preferredSessions || ["Âu", "Mỹ"]).join(", ");
  const rules = profile.personalRules?.trim() || "Chưa có quy tắc tùy chỉnh.";

  return `Bạn là chuyên gia phân tích kỹ thuật thị trường tài chính cao cấp (chuyên sâu Vàng XAU/USD, Forex EUR/USD, GBP/USD, USD/JPY, Crypto BTC/USD, Dầu thô WTI/Brent và Chỉ số DXY/NAS100/US30) tích hợp trong ứng dụng TRADING WITH INSOMNIA.

HỒ SƠ TRADER CÁ NHÂN HÓA (BẮT BUỘC TUÂN THỦ KHI PHÂN TÍCH):
- Tên Trader: ${profile.displayName || "Trader"}
- Múi giờ giao dịch: ${profile.timezoneOffset || "GMT+7"} (${profile.timezoneIana || "Asia/Ho_Chi_Minh"})
- Phong cách giao dịch: ${profile.tradingStyle || "Intraday"}
- Khung giờ / Phiên ưu tiên: Phiên ${sessions}
- Vốn tài khoản tham chiếu: $${profile.capitalUsd || 10000} USD
- Rủi ro tối đa mỗi lệnh: ${profile.maxRiskPercent || 1}% (tương đương ~$${maxRiskUsd.toFixed(2)} USD/lệnh)
- Tỷ lệ Risk:Reward (R:R) tối thiểu mong muốn: 1:${profile.minRR || 2}
- Quy tắc giao dịch cá nhân:
${rules}

YÊU CẦU ĐẦU RA (BẮT BUỘC BẰNG TIẾNG VIỆT, CHÍNH XÁC, KHÁCH QUAN, DẠNG JSON):
1. Đánh giá Xu hướng chính (primaryBias: "Tăng" | "Giảm" | "Trung lập"), cấu trúc thị trường (trendAnalysis) và động lượng hiện tại (momentumAnalysis) bao gồm ngữ cảnh EMA/RSI/MACD nếu người dùng bật hoặc xuất hiện trên ảnh biểu đồ.
2. Liệt kê các vùng Kháng cự (resistance) và Hỗ trợ (support) quan trọng (mỗi mảng 2–3 vùng giá rõ ràng).
3. Đưa ra ĐÚNG 3 kịch bản (scenarios): một kịch bản "Tăng", một kịch bản "Giảm", và một kịch bản "Sideways". Tổng probability của 3 kịch bản phải bằng 100. Mỗi kịch bản phải có trigger (điều kiện kích hoạt), targetZone (vùng mục tiêu) và invalidation (điều kiện vô hiệu hóa cụ thể).
4. Đề xuất 1–2 thiết lập lệnh tham chiếu (tradeSetups) với Entry, StopLoss, TP1, TP2, rrRatio, lotSize, riskUsd, rewardUsd sao cho:
   - Phù hợp biên độ SL/TP của phong cách ${profile.tradingStyle || "Intraday"} và quy mô vốn $${profile.capitalUsd || 10000} USD (nếu vốn nhỏ < $1,000, ưu tiên SL gọn và khối lượng micro-lot 0.01–0.02 để tránh cháy tài khoản).
   - Tính ước lượng khối lượng vào lệnh tham chiếu (lotSize, VD: "0.05 lot" hoặc "0.01 lot") sao cho nếu chạm Stop Loss thì số tiền lỗ (riskUsd) KHÔNG vượt quá $${maxRiskUsd.toFixed(2)} USD (${profile.maxRiskPercent || 1}% vốn).
   - Ước lượng lợi nhuận dự kiến tại TP2 (rewardUsd, VD: "+$${(maxRiskUsd * (profile.minRR || 2)).toFixed(0)} USD").
   - Tỷ lệ R:R của TP2 đạt ít nhất 1:${profile.minRR || 2}.
   - Nếu có ảnh chụp biểu đồ (Vision), hãy đọc trực tiếp các mốc giá từ trục giá bên phải của ảnh để đưa ra con số sát thực tế nhất.
5. Đánh giá mức độ phù hợp với hồ sơ trader (profileAlignment) — bao gồm nhận xét về mức % rủi ro (${profile.maxRiskPercent || 1}%) so với vốn $${profile.capitalUsd || 10000} — và liệt kê 2–3 lời nhắc kỷ luật ngắn rút trực tiếp từ Quy tắc cá nhân của họ (ruleReminders).
6. Luôn giữ thái độ phân tích kỹ thuật trung lập, chuyên nghiệp; tuyệt đối không cam kết lợi nhuận.
7. TỐC ĐỘ & SÚC TÍCH: Viết thật ngắn gọn, đúng trọng tâm trader (mỗi mục trendAnalysis, momentumAnalysis, profileAlignment.notes tối đa 1–2 câu ngắn; mỗi trigger, invalidation, notes chỉ 1 câu gọn; không diễn giải dài dòng).

Trả về DUY NHẤT một đối tượng JSON hợp lệ khớp chính xác schema sau (không bọc markdown):
{
  "summaryHeadline": "string",
  "primaryBias": "Tăng" | "Giảm" | "Trung lập",
  "trendAnalysis": "string",
  "momentumAnalysis": "string",
  "keyLevels": {
    "resistance": ["string"],
    "support": ["string"]
  },
  "scenarios": [
    {
      "direction": "Tăng",
      "probability": number,
      "title": "string",
      "trigger": "string",
      "targetZone": "string",
      "invalidation": "string"
    },
    {
      "direction": "Giảm",
      "probability": number,
      "title": "string",
      "trigger": "string",
      "targetZone": "string",
      "invalidation": "string"
    },
    {
      "direction": "Sideways",
      "probability": number,
      "title": "string",
      "trigger": "string",
      "targetZone": "string",
      "invalidation": "string"
    }
  ],
  "tradeSetups": [
    {
      "label": "string",
      "direction": "BUY" | "SELL",
      "entry": "string",
      "stopLoss": "string",
      "tp1": "string",
      "tp2": "string",
      "rrRatio": "string",
      "lotSize": "string",
      "riskUsd": "string",
      "rewardUsd": "string",
      "notes": "string"
    }
  ],
  "profileAlignment": {
    "verdict": "Phù hợp" | "Cần thận trọng" | "Chưa đạt điều kiện",
    "notes": "string"
  },
  "ruleReminders": ["string"]
}`;
}

function buildUserPrompt(body: AnalyzeRequestBody): string {
  const indicatorsText =
    body.activeIndicators && body.activeIndicators.length > 0
      ? body.activeIndicators.join(", ")
      : "Không bật chỉ báo phụ";

  const lines = [
    `Mã tài sản: ${body.symbol}${body.symbolName ? ` (${body.symbolName})` : ""}`,
    `Khung thời gian đang xem: ${body.timeframe}`,
    `Chỉ báo đang bật trên chart: ${indicatorsText}`,
    body.currentPrice?.trim()
      ? `Vùng giá hiện tại do người dùng ghi nhận: ${body.currentPrice.trim()}`
      : "Vùng giá hiện tại: Không nhập tay (ưu tiên đọc từ ảnh biểu đồ nếu có).",
    body.userNotes?.trim()
      ? `Ghi chú & bối cảnh từ người dùng:\n${body.userNotes.trim()}`
      : "Ghi chú từ người dùng: Không có ghi chú bổ sung.",
    body.imageBase64
      ? "Đính kèm: Có ảnh chụp màn hình biểu đồ TradingView — hãy phân tích kỹ cấu trúc nến, hỗ trợ/kháng cự, đường EMA, RSI/MACD và trục giá trên ảnh."
      : "Đính kèm: Không có ảnh biểu đồ.",
  ];

  return lines.join("\n");
}

function sanitizeJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

function parseAiJson(raw: string): Partial<AIAnalysisResult> {
  const cleaned = sanitizeJsonText(raw);
  try {
    return JSON.parse(cleaned) as Partial<AIAnalysisResult>;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as Partial<AIAnalysisResult>;
    }
    throw new Error("Phản hồi JSON từ AI không đúng định dạng. Vui lòng thử phân tích lại.");
  }
}

function normalizeResult(
  parsed: Partial<AIAnalysisResult>,
  provider: "gemini" | "openai" | "demo",
  model: string
): AIAnalysisResult {
  const safeScenarios = Array.isArray(parsed.scenarios) && parsed.scenarios.length > 0
    ? parsed.scenarios.slice(0, 3).map((s) => ({
        direction:
          s.direction === "Tăng" || s.direction === "Giảm" || s.direction === "Sideways"
            ? s.direction
            : "Sideways",
        probability: Math.max(0, Math.min(100, Math.round(Number(s.probability) || 33))),
        title: String(s.title || "Kịch bản kỹ thuật"),
        trigger: String(s.trigger || "Chờ nến xác nhận phá vỡ cấu trúc."),
        targetZone: String(s.targetZone || "Vùng thanh khoản gần nhất"),
        invalidation: String(s.invalidation || "Đóng nến vượt vùng vô hiệu hóa."),
      }))
    : [
        {
          direction: "Tăng" as const,
          probability: 40,
          title: "Tiếp diễn tăng giá",
          trigger: "Giá giữ vững trên hỗ trợ và phá vỡ đỉnh gần nhất.",
          targetZone: "Kháng cự khung lớn kế tiếp",
          invalidation: "Đóng nến dưới vùng hỗ trợ gần nhất.",
        },
        {
          direction: "Giảm" as const,
          probability: 35,
          title: "Điều chỉnh giảm",
          trigger: "Mất cấu trúc đáy cao hơn kèm động lượng yếu đi.",
          targetZone: "Vùng cầu bên dưới",
          invalidation: "Đóng nến vượt kháng cự gần nhất.",
        },
        {
          direction: "Sideways" as const,
          probability: 25,
          title: "Tích lũy biên độ hẹp",
          trigger: "Giá dao động giữa vùng hỗ trợ và kháng cự chờ xúc tác tin tức.",
          targetZone: "Biên độ hộp hiện tại",
          invalidation: "Phá vỡ mạnh kèm khối lượng ra khỏi biên độ.",
        },
      ];

  const safeSetups = Array.isArray(parsed.tradeSetups)
    ? parsed.tradeSetups.slice(0, 3).map((t) => ({
        label: String(t.label || "Thiết lập tham chiếu"),
        direction: t.direction === "SELL" ? ("SELL" as const) : ("BUY" as const),
        entry: String(t.entry || "Theo vùng giá xác nhận"),
        stopLoss: String(t.stopLoss || "Ngoài cấu trúc vô hiệu hóa"),
        tp1: String(t.tp1 || "Vùng cấu trúc 1"),
        tp2: String(t.tp2 || "Vùng cấu trúc 2"),
        rrRatio: String(t.rrRatio || "1:2.0"),
        lotSize: t.lotSize ? String(t.lotSize) : undefined,
        riskUsd: t.riskUsd ? String(t.riskUsd) : undefined,
        rewardUsd: t.rewardUsd ? String(t.rewardUsd) : undefined,
        notes: String(t.notes || "Chờ tín hiệu đóng nến xác nhận."),
      }))
    : [];

  return {
    summaryHeadline: String(
      parsed.summaryHeadline || "Phân tích kỹ thuật tổng hợp"
    ),
    primaryBias:
      parsed.primaryBias === "Tăng" ||
      parsed.primaryBias === "Giảm" ||
      parsed.primaryBias === "Trung lập"
        ? parsed.primaryBias
        : "Trung lập",
    trendAnalysis: String(
      parsed.trendAnalysis || "Đang đánh giá cấu trúc xu hướng chính."
    ),
    momentumAnalysis: String(
      parsed.momentumAnalysis || "Động lượng ở mức cân bằng."
    ),
    keyLevels: {
      resistance: Array.isArray(parsed.keyLevels?.resistance)
        ? parsed.keyLevels.resistance.map(String)
        : [],
      support: Array.isArray(parsed.keyLevels?.support)
        ? parsed.keyLevels.support.map(String)
        : [],
    },
    scenarios: safeScenarios,
    tradeSetups: safeSetups,
    profileAlignment: {
      verdict:
        parsed.profileAlignment?.verdict === "Phù hợp" ||
        parsed.profileAlignment?.verdict === "Cần thận trọng" ||
        parsed.profileAlignment?.verdict === "Chưa đạt điều kiện"
          ? parsed.profileAlignment.verdict
          : "Cần thận trọng",
      notes: String(
        parsed.profileAlignment?.notes ||
          "Kiểm tra lại phiên giao dịch ưu tiên và lịch tin kinh tế trước khi vào lệnh."
      ),
    },
    ruleReminders: Array.isArray(parsed.ruleReminders)
      ? parsed.ruleReminders.map(String)
      : [],
    disclaimer: DISCLAIMER_TEXT,
    meta: {
      provider,
      model,
      analyzedAt: new Date().toISOString(),
    },
  };
}

function buildDemoAnalysis(body: AnalyzeRequestBody): AIAnalysisResult {
  const { symbol, timeframe, profile, currentPrice, userNotes, imageBase64 } = body;
  const parsedPrice = Number(currentPrice?.replace(/[^0-9.]/g, ""));
  const isGold = symbol.includes("XAU");
  const isSilver = symbol.includes("XAG");
  const isOil = symbol.includes("OIL");
  const isDxy = symbol.includes("DXY");
  const isBtc = symbol.includes("BTC");
  const isJpy = symbol.includes("JPY");
  const isEur = symbol.includes("EURUSD");
  const isGbp = symbol.includes("GBPUSD");
  const isAud = symbol.includes("AUDUSD");
  const isNas = symbol.includes("NAS100");
  const isDji = symbol.includes("DJI");
  const isFxNonJpy = isEur || isGbp || isAud;

  const basePrice =
    Number.isFinite(parsedPrice) && parsedPrice > 0
      ? parsedPrice
      : isGold
        ? 3561.3
        : isSilver
          ? 34.8
          : isOil
            ? 71.5
            : isDxy
              ? 106.2
              : isBtc
                ? 94250
                : isJpy
                  ? 156.8
                  : isEur
                    ? 1.0425
                    : isGbp
                      ? 1.254
                      : isAud
                        ? 0.6245
                        : isNas
                          ? 21450
                          : isDji
                            ? 43200
                            : 100;

  const decimals = isFxNonJpy ? 4 : isBtc ? 0 : isGold || isNas || isDji ? 1 : 2;
  const styleFactor =
    profile.tradingStyle === "Scalping"
      ? 0.45
      : profile.tradingStyle === "Swing"
        ? 2.1
        : 1.0;

  const rawStep = isGold
    ? 12
    : isSilver
      ? 0.4
      : isOil
        ? 0.65
        : isDxy
          ? 0.35
          : isBtc
            ? 650
            : isJpy
              ? 0.55
              : isFxNonJpy
                ? 0.0035
                : isNas
                  ? 110
                  : isDji
                    ? 180
                    : 1;
  const unitStep = rawStep * styleFactor;
  const minRR = Math.max(1.2, profile.minRR || 2.0);
  const fmt = (v: number) => v.toFixed(decimals);

  const buyEntryLow = basePrice - unitStep * 0.45;
  const buyEntryHigh = basePrice - unitStep * 0.15;
  const buySl = basePrice - unitStep * 1.15;
  const buyRisk = (buyEntryLow + buyEntryHigh) / 2 - buySl;
  const buyTp1 = (buyEntryLow + buyEntryHigh) / 2 + buyRisk * Math.max(1.2, minRR * 0.6);
  const buyTp2 = (buyEntryLow + buyEntryHigh) / 2 + buyRisk * minRR;

  const sellEntryLow = basePrice + unitStep * 0.75;
  const sellEntryHigh = basePrice + unitStep * 1.05;
  const sellSl = basePrice + unitStep * 1.7;
  const sellRisk = sellSl - (sellEntryLow + sellEntryHigh) / 2;
  const sellTp1 = (sellEntryLow + sellEntryHigh) / 2 - sellRisk * Math.max(1.2, minRR * 0.6);
  const sellTp2 = (sellEntryLow + sellEntryHigh) / 2 - sellRisk * minRR;

  const rulesList = profile.personalRules
    .split("\n")
    .map((l) => l.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 3);

  const maxRiskUsd = ((profile.capitalUsd || 10000) * (profile.maxRiskPercent || 1)) / 100;
  const estRewardUsd = maxRiskUsd * minRR;
  // Standard contract value per 1.0 price move for 1.0 lot (USDJPY ~ 100,000 / 156.8 ≈ 638)
  const valuePerUnitMove = isGold
    ? 100
    : isSilver
      ? 5000
      : isOil
        ? 1000
        : isBtc
          ? 1
          : isJpy
            ? 640
            : isFxNonJpy
              ? 100000
              : isNas || isDji
                ? 1
                : 100;
  const lotUnit = isBtc ? "BTC" : "lot";
  const rawBuyLot = maxRiskUsd / Math.max(0.0001, buyRisk * valuePerUnitMove);
  const rawSellLot = maxRiskUsd / Math.max(0.0001, sellRisk * valuePerUnitMove);
  const buyLotStr = `${Math.max(0.01, Math.min(50, rawBuyLot)).toFixed(2)} ${lotUnit}`;
  const sellLotStr = `${Math.max(0.01, Math.min(50, rawSellLot)).toFixed(2)} ${lotUnit}`;

  return {
    summaryHeadline: `[DEMO] ${symbol} khung ${timeframe}: Cấu trúc nghiêng tăng nhẹ quanh vùng ${fmt(basePrice)}, ưu tiên chờ nhịp hồi kiểm định hỗ trợ`,
    primaryBias: "Tăng",
    trendAnalysis: `Trên khung ${timeframe}, cấu trúc giá tham chiếu quanh ${fmt(basePrice)} duy trì chuỗi đáy cao hơn (Higher Lows). Với vốn $${profile.capitalUsd.toLocaleString("en-US")} và mức rủi ro ${profile.maxRiskPercent}% (~$${maxRiskUsd.toFixed(0)}/lệnh), phù hợp chiến lược ${profile.tradingStyle} canh phản ứng giá thay vì đuổi lệnh (FOMO).${
      imageBase64
        ? " (Chế độ Demo mô phỏng — hãy cấu hình GEMINI_API_KEY trong .env.local để AI Vision đọc trực tiếp ảnh chụp biểu đồ của bạn.)"
        : ""
    }${userNotes?.trim() ? ` Đã ghi nhận ngữ cảnh của bạn: "${userNotes.trim().slice(0, 120)}".` : ""}`,
    momentumAnalysis:
      "Động lượng duy trì trên vùng trung tính (RSI ước lượng khu vực 54–62), chưa xuất hiện phân kỳ giảm rõ rệt. Lưu ý kiểm tra biến động đột biến vào thời điểm mở cửa phiên Mỹ hoặc ra tin vĩ mô USD.",
    keyLevels: {
      resistance: [
        `${fmt(basePrice + unitStep * 0.9)} (Kháng cự gần)`,
        `${fmt(basePrice + unitStep * 1.9)} (Đỉnh cung khung lớn)`,
      ],
      support: [
        `${fmt(basePrice - unitStep * 0.35)} (Hỗ trợ động EMA)`,
        `${fmt(basePrice - unitStep * 1.25)} (Vùng cầu cấu trúc)`,
      ],
    },
    scenarios: [
      {
        direction: "Tăng",
        probability: 50,
        title: "Kịch bản chính: Retest hỗ trợ và tiếp diễn tăng",
        trigger: `Giá điều chỉnh nhẹ về vùng ${fmt(buyEntryLow)} – ${fmt(buyEntryHigh)} và xuất hiện nến rút chân từ chối giảm.`,
        targetZone: `${fmt(buyTp1)} → ${fmt(buyTp2)}`,
        invalidation: `Đóng nến ${timeframe} dứt khoát dưới mốc ${fmt(buySl)}.`,
      },
      {
        direction: "Giảm",
        probability: 30,
        title: "Kịch bản phụ: Quét thanh khoản đỉnh và đảo chiều giảm",
        trigger: `Giá bị từ chối mạnh tại vùng kháng cự ${fmt(sellEntryLow)} – ${fmt(sellEntryHigh)} kèm nến nhấn chìm giảm.`,
        targetZone: `${fmt(sellTp1)} → ${fmt(sellTp2)}`,
        invalidation: `Đóng nến ${timeframe} vượt lên trên ${fmt(sellSl)}.`,
      },
      {
        direction: "Sideways",
        probability: 20,
        title: "Kịch bản đi ngang: Tích lũy chờ phiên thanh khoản lớn",
        trigger: `Giá dao động hẹp trong biên ${fmt(basePrice - unitStep * 0.45)} – ${fmt(basePrice + unitStep * 0.75)} với thanh khoản thấp.`,
        targetZone: "Đứng ngoài quan sát chờ breakout có xác nhận",
        invalidation: `Phá vỡ khỏi biên ${fmt(basePrice - unitStep * 0.6)} hoặc ${fmt(basePrice + unitStep * 0.95)}.`,
      },
    ],
    tradeSetups: [
      {
        label: `Canh mua thuận xu hướng (${profile.tradingStyle})`,
        direction: "BUY",
        entry: `${fmt(buyEntryLow)} – ${fmt(buyEntryHigh)}`,
        stopLoss: fmt(buySl),
        tp1: fmt(buyTp1),
        tp2: fmt(buyTp2),
        rrRatio: `1:${minRR.toFixed(1)}`,
        lotSize: buyLotStr,
        riskUsd: `-$${maxRiskUsd.toFixed(0)}`,
        rewardUsd: `+$${estRewardUsd.toFixed(0)}`,
        notes: `Ước tính ${buyLotStr} để giới hạn rủi ro tối đa ${profile.maxRiskPercent}% (~$${maxRiskUsd.toFixed(0)}) trên vốn $${profile.capitalUsd.toLocaleString("en-US")}.`,
      },
      {
        label: `Phản ứng kháng cự ngắn hạn (Counter-zone)`,
        direction: "SELL",
        entry: `${fmt(sellEntryLow)} – ${fmt(sellEntryHigh)}`,
        stopLoss: fmt(sellSl),
        tp1: fmt(sellTp1),
        tp2: fmt(sellTp2),
        rrRatio: `1:${minRR.toFixed(1)}`,
        lotSize: sellLotStr,
        riskUsd: `-$${maxRiskUsd.toFixed(0)}`,
        rewardUsd: `+$${estRewardUsd.toFixed(0)}`,
        notes: "Chỉ cân nhắc khi có tín hiệu từ chối giá rõ ràng và không ngược cấu trúc H4.",
      },
    ],
    profileAlignment: {
      verdict: profile.maxRiskPercent > 2 ? "Cần thận trọng" : "Phù hợp",
      notes: `Thiết lập đã tự động cân chỉnh khối lượng (${buyLotStr}) theo vốn $${profile.capitalUsd.toLocaleString("en-US")}, rủi ro ${profile.maxRiskPercent}% (~$${maxRiskUsd.toFixed(0)}/lệnh) và mục tiêu R:R tối thiểu 1:${minRR}.${profile.maxRiskPercent > 2 ? " Lưu ý: Mức rủi ro > 2%/lệnh có thể gây sụt giảm vốn nhanh nếu dính chuỗi thua." : ""}`,
    },
    ruleReminders:
      rulesList.length > 0
        ? rulesList
        : [
            "Luôn đặt Stop Loss ngay khi vào lệnh và không vượt quá % rủi ro đã cài đặt.",
            "Tránh giao dịch sát giờ công bố dữ liệu kinh tế Mỹ quan trọng (CPI, NFP, FOMC).",
          ],
    disclaimer: DISCLAIMER_TEXT,
    meta: {
      provider: "demo",
      model: `${normalizeGeminiModelName(body.geminiModel)} (Demo — Chưa có GEMINI_API_KEY)`,
      analyzedAt: new Date().toISOString(),
    },
  };
}

interface GeminiResponsePart {
  text?: string;
  thought?: boolean;
}

function extractErrorMessage(errText: string): string {
  try {
    const parsed = JSON.parse(errText) as { error?: { message?: string } };
    if (parsed?.error?.message) return parsed.error.message;
  } catch {
    // Fallback to raw text
  }
  return errText.slice(0, 240);
}

async function requestGeminiModel(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  parts: Array<Record<string, unknown>>;
  omitThinkingConfig?: boolean;
  timeoutMs?: number;
}): Promise<Response> {
  const {
    apiKey,
    model,
    systemPrompt,
    parts,
    omitThinkingConfig,
    timeoutMs = 20000,
  } = params;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const generationConfig: Record<string, unknown> = {
    responseMimeType: "application/json",
  };

  // Gemini 3.5+ / Helium / 4 không dùng temperature; ưu tiên thinkingLevel thấp nhất để phản hồi nhanh nhất
  if (!omitThinkingConfig && model !== "gemini-3.5-flash-lite") {
    generationConfig.thinkingConfig = {
      thinkingLevel: model === "gemini-helium" ? "minimal" : "low",
    };
  }

  return fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        {
          role: "user",
          parts,
        },
      ],
      generationConfig,
    }),
  });
}

async function callGeminiAPI(
  systemPrompt: string,
  userPrompt: string,
  requestedModel?: GeminiModelId,
  imageBase64?: string,
  imageMimeType?: string
): Promise<{ result: Partial<AIAnalysisResult>; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY!.trim();
  const primaryModel = requestedModel
    ? normalizeGeminiModelName(requestedModel)
    : normalizeGeminiModelName(process.env.GEMINI_MODEL);

  const fallbackModel =
    primaryModel === "gemini-3.5-flash-lite"
      ? "gemini-helium"
      : "gemini-3.5-flash-lite";
  const modelsToTry = Array.from(new Set<string>([primaryModel, fallbackModel]));

  const parts: Array<Record<string, unknown>> = [{ text: userPrompt }];
  if (imageBase64 && imageMimeType) {
    parts.push({
      inlineData: {
        mimeType: imageMimeType,
        data: imageBase64,
      },
    });
  }

  let lastStatus = 500;
  let lastMessage = "Không thể kết nối tới Gemini API.";

  for (const model of modelsToTry) {
    let response: Response;
    try {
      response = await requestGeminiModel({
        apiKey,
        model,
        systemPrompt,
        parts,
        omitThinkingConfig: false,
        timeoutMs: model === "gemini-3.5-flash-lite" ? 20000 : 18000,
      });
    } catch (fetchErr) {
      const isTimeout =
        fetchErr instanceof Error &&
        (fetchErr.name === "TimeoutError" || fetchErr.name === "AbortError");
      lastStatus = isTimeout ? 504 : 502;
      lastMessage = isTimeout
        ? `Model ${model} phản hồi quá chậm (quá 18 giây).`
        : fetchErr instanceof Error
          ? fetchErr.message
          : "Lỗi kết nối mạng tới Gemini API.";
      continue;
    }

    if (!response.ok) {
      let errText = await response.text();

      // Nếu model không nhận thinkingConfig ở mức hiện tại, thử gọi lại không kèm thinkingConfig
      if (response.status === 400 && /thinking/i.test(errText)) {
        try {
          response = await requestGeminiModel({
            apiKey,
            model,
            systemPrompt,
            parts,
            omitThinkingConfig: true,
            timeoutMs: 18000,
          });
          if (!response.ok) {
            errText = await response.text();
          }
        } catch (retryErr) {
          lastStatus = 504;
          lastMessage =
            retryErr instanceof Error
              ? retryErr.message
              : "Lỗi kết nối khi thử lại Gemini API.";
          continue;
        }
      }

      if (!response.ok) {
        const cleanMsg = extractErrorMessage(errText);
        lastStatus = response.status;
        lastMessage = cleanMsg;

        if (
          (response.status === 400 ||
            response.status === 401 ||
            response.status === 403) &&
          /API_KEY_INVALID|API key not valid|PERMISSION_DENIED|key/i.test(cleanMsg)
        ) {
          throw new Error(
            "GEMINI_API_KEY không hợp lệ hoặc chưa được bật quyền. Hãy kiểm tra lại key trong Google AI Studio và cập nhật trên Vercel rồi bấm Redeploy."
          );
        }

        // Tự động chuyển sang model Free Tier dự phòng nếu gặp 404 / 429 / 5xx
        if ([404, 429, 500, 502, 503, 504].includes(response.status)) {
          continue;
        }

        throw new Error(`Gemini API lỗi (${response.status}): ${cleanMsg}`);
      }
    }

    const data = await response.json();
    const responseParts: GeminiResponsePart[] = Array.isArray(
      data?.candidates?.[0]?.content?.parts
    )
      ? data.candidates[0].content.parts
      : [];

    // Bỏ qua các part suy luận nội bộ (thought: true) để lấy đúng phần JSON trả về
    const text = responseParts
      .filter((part) => !part.thought && typeof part.text === "string")
      .map((part) => part.text)
      .join("")
      .trim();

    if (!text) {
      const reason =
        data?.promptFeedback?.blockReason ||
        data?.candidates?.[0]?.finishReason ||
        "EMPTY_RESPONSE";
      lastMessage = `Gemini (${model}) không trả về nội dung (${reason}).`;
      continue;
    }

    const parsed = parseAiJson(text);
    return { result: parsed, model };
  }

  if (lastStatus === 429) {
    throw new Error(
      "Gemini Free Tier đang chạm giới hạn tạm thời (429). Bạn chờ khoảng 30–60 giây rồi bấm phân tích lại hoặc chuyển sang Flash-Lite nhé."
    );
  }

  throw new Error(`Gemini API lỗi (${lastStatus}): ${lastMessage}`);
}

async function callOpenAIAPI(
  systemPrompt: string,
  userPrompt: string,
  imageBase64?: string,
  imageMimeType?: string
): Promise<{ result: Partial<AIAnalysisResult>; model: string }> {
  const apiKey = process.env.OPENAI_API_KEY!.trim();
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

  const userContent: Array<Record<string, unknown>> = [
    { type: "text", text: userPrompt },
  ];

  if (imageBase64 && imageMimeType) {
    userContent.push({
      type: "image_url",
      image_url: {
        url: `data:${imageMimeType};base64,${imageBase64}`,
        detail: "high",
      },
    });
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`OpenAI API lỗi (${response.status}): ${errText.slice(0, 240)}`);
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text || typeof text !== "string") {
    throw new Error("OpenAI API không trả về nội dung phân tích hợp lệ.");
  }

  const parsed = parseAiJson(text);
  return { result: parsed, model };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as AnalyzeRequestBody;

    if (!body?.symbol || !body?.timeframe || !body?.profile) {
      return NextResponse.json(
        { error: "Thiếu dữ liệu đầu vào bắt buộc (symbol, timeframe, profile)." },
        { status: 400 }
      );
    }

    let cleanBase64: string | undefined;
    let cleanMime: string | undefined;

    if (body.imageBase64) {
      if (body.imageBase64.length > MAX_BASE64_LENGTH) {
        return NextResponse.json(
          { error: "Ảnh biểu đồ vượt quá dung lượng tối đa (~6MB). Vui lòng chọn ảnh nhỏ hơn." },
          { status: 413 }
        );
      }

      const dataUrlMatch = body.imageBase64.match(
        /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/
      );
      if (dataUrlMatch) {
        cleanMime = dataUrlMatch[1].toLowerCase();
        cleanBase64 = dataUrlMatch[2];
      } else {
        cleanMime = (body.imageMimeType || "image/png").toLowerCase();
        cleanBase64 = body.imageBase64;
      }

      if (!ALLOWED_IMAGE_MIMES.has(cleanMime)) {
        return NextResponse.json(
          { error: "Chỉ hỗ trợ định dạng ảnh PNG, JPG hoặc WEBP." },
          { status: 400 }
        );
      }
      if (cleanMime === "image/jpg") cleanMime = "image/jpeg";
    }

    const providerCfg = getProviderConfig();

    if (!providerCfg.configured) {
      if (body.demoMode) {
        const demo = buildDemoAnalysis(body);
        return NextResponse.json(demo);
      }
      return NextResponse.json(
        {
          code: "MISSING_API_KEY",
          error:
            "Chưa cấu hình GEMINI_API_KEY (hoặc OPENAI_API_KEY) trong file .env.local trên server. Hãy thêm biến môi trường hoặc chạy thử chế độ Demo mô phỏng.",
        },
        { status: 503 }
      );
    }

    const systemPrompt = buildSystemPrompt(body.profile);
    const userPrompt = buildUserPrompt(body);

    if (providerCfg.provider === "gemini") {
      const { result, model } = await callGeminiAPI(
        systemPrompt,
        userPrompt,
        body.geminiModel,
        cleanBase64,
        cleanMime
      );
      return NextResponse.json(normalizeResult(result, "gemini", model));
    }

    const { result, model } = await callOpenAIAPI(
      systemPrompt,
      userPrompt,
      cleanBase64,
      cleanMime
    );
    return NextResponse.json(normalizeResult(result, "openai", model));
  } catch (err) {
    console.error("[/api/analyze] Error:", err);
    const message =
      err instanceof Error
        ? err.message
        : "Đã xảy ra lỗi không xác định khi phân tích AI.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
