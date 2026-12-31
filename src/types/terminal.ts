export type TimeframeKey =
  | "M1"
  | "M5"
  | "M15"
  | "M30"
  | "H1"
  | "H4"
  | "D1"
  | "W1";

export type IndicatorKey = "EMA20" | "EMA50" | "RSI" | "MACD";

export type TradingStyle = "Scalping" | "Intraday" | "Swing";

export type TradingSession = "Á" | "Âu" | "Mỹ";

export type LayoutMode = "full" | "compact";

export type ThemeMode = "light" | "dark";

export type CandleThemePreset = "classic" | "gold-slate" | "cyan-amber";

export type GeminiModelId = "gemini-helium" | "gemini-3.5-flash-lite";

export const GEMINI_MODEL_OPTIONS: {
  id: GeminiModelId;
  shortLabel: string;
  label: string;
  hint: string;
}[] = [
  {
    id: "gemini-helium",
    shortLabel: "Helium",
    label: "Gemini Helium",
    hint: "Model mới nhất — thông minh, phân tích biểu đồ Vision & kịch bản chuẩn xác (Free Tier)",
  },
  {
    id: "gemini-3.5-flash-lite",
    shortLabel: "Flash-Lite",
    label: "Gemini 3.5 Flash-Lite",
    hint: "Siêu nhanh, hạn mức miễn phí cao khi quét nhiều cặp liên tục (Free Tier)",
  },
];

export interface SymbolDefinition {
  tvSymbol: string; // e.g., "OANDA:XAUUSD"
  shortCode: string; // e.g., "XAU/USD"
  displayName: string; // e.g., "Vàng / USD"
  category: "Kim loại quý" | "Forex phổ biến" | "Crypto" | "Năng lượng" | "Chỉ số" | "Tùy chỉnh";
  unitHint: string; // e.g., "USD / oz"
  tradingViewSlug: string; // e.g., "OANDA-XAUUSD"
  isDefault?: boolean;
}

export interface TraderProfile {
  displayName: string;
  timezoneOffset: string; // e.g., "GMT+7"
  timezoneIana: string; // e.g., "Asia/Ho_Chi_Minh"
  tradingStyle: TradingStyle;
  preferredSessions: TradingSession[];
  capitalUsd: number;
  maxRiskPercent: number;
  minRR: number;
  personalRules: string;
  watchlist: string[]; // array of tvSymbol strings
  customSymbols: SymbolDefinition[];
  customCandleColors: boolean;
  candleTheme: CandleThemePreset;
  layoutMode: LayoutMode;
  theme: ThemeMode;
}

export interface AIScenario {
  direction: "Tăng" | "Giảm" | "Sideways";
  probability: number; // 0-100
  title: string;
  trigger: string;
  targetZone: string;
  invalidation: string;
}

export interface AITradeSetup {
  label: string;
  direction: "BUY" | "SELL";
  entry: string;
  stopLoss: string;
  tp1: string;
  tp2: string;
  rrRatio: string;
  lotSize?: string;
  riskUsd?: string;
  rewardUsd?: string;
  notes: string;
}

export interface AIAnalysisResult {
  summaryHeadline: string;
  primaryBias: "Tăng" | "Giảm" | "Trung lập";
  trendAnalysis: string;
  momentumAnalysis: string;
  keyLevels: {
    resistance: string[];
    support: string[];
  };
  scenarios: AIScenario[];
  tradeSetups: AITradeSetup[];
  profileAlignment: {
    verdict: "Phù hợp" | "Cần thận trọng" | "Chưa đạt điều kiện";
    notes: string;
  };
  ruleReminders: string[];
  disclaimer: string;
  meta: {
    provider: "gemini" | "openai" | "demo";
    model: string;
    analyzedAt: string;
  };
}

export interface AnalysisHistoryEntry {
  id: string;
  symbol: string;
  timeframe: TimeframeKey;
  currentPrice?: string;
  userNotes: string;
  hasChartImage: boolean;
  imagePreview?: string; // small compressed thumbnail
  createdAt: string;
  result: AIAnalysisResult;
}

export const DEFAULT_SYMBOLS: SymbolDefinition[] = [
  {
    tvSymbol: "OANDA:XAUUSD",
    shortCode: "XAU/USD",
    displayName: "Vàng / USD",
    category: "Kim loại quý",
    unitHint: "USD / oz",
    tradingViewSlug: "OANDA-XAUUSD",
    isDefault: true,
  },
  {
    tvSymbol: "FX:EURUSD",
    shortCode: "EUR/USD",
    displayName: "Euro / Đô la Mỹ",
    category: "Forex phổ biến",
    unitHint: "FX Major",
    tradingViewSlug: "FX-EURUSD",
    isDefault: true,
  },
  {
    tvSymbol: "FX:GBPUSD",
    shortCode: "GBP/USD",
    displayName: "Bảng Anh / Đô la Mỹ",
    category: "Forex phổ biến",
    unitHint: "FX Major",
    tradingViewSlug: "FX-GBPUSD",
    isDefault: true,
  },
  {
    tvSymbol: "FX:USDJPY",
    shortCode: "USD/JPY",
    displayName: "Đô la Mỹ / Yên Nhật",
    category: "Forex phổ biến",
    unitHint: "FX Major",
    tradingViewSlug: "FX-USDJPY",
    isDefault: true,
  },
  {
    tvSymbol: "BINANCE:BTCUSDT",
    shortCode: "BTC/USD",
    displayName: "Bitcoin / USDT",
    category: "Crypto",
    unitHint: "USD / BTC",
    tradingViewSlug: "BINANCE-BTCUSDT",
    isDefault: true,
  },
  {
    tvSymbol: "TVC:USOIL",
    shortCode: "USOIL / WTI",
    displayName: "Dầu Thô WTI",
    category: "Năng lượng",
    unitHint: "USD / thùng",
    tradingViewSlug: "TVC-USOIL",
    isDefault: true,
  },
  {
    tvSymbol: "TVC:UKOIL",
    shortCode: "UKOIL / BRENT",
    displayName: "Dầu Thô Brent",
    category: "Năng lượng",
    unitHint: "USD / thùng",
    tradingViewSlug: "TVC-UKOIL",
    isDefault: true,
  },
  {
    tvSymbol: "TVC:DXY",
    shortCode: "DXY",
    displayName: "Chỉ Số Đô La Mỹ",
    category: "Chỉ số",
    unitHint: "Index pts",
    tradingViewSlug: "TVC-DXY",
    isDefault: true,
  },
];

export const EXTRA_SUGGESTED_SYMBOLS: SymbolDefinition[] = [
  {
    tvSymbol: "OANDA:XAGUSD",
    shortCode: "XAG/USD",
    displayName: "Bạc Giao Ngay",
    category: "Kim loại quý",
    unitHint: "USD / oz",
    tradingViewSlug: "OANDA-XAGUSD",
  },
  {
    tvSymbol: "FX:AUDUSD",
    shortCode: "AUD/USD",
    displayName: "Đô la Úc / Đô la Mỹ",
    category: "Forex phổ biến",
    unitHint: "FX Major",
    tradingViewSlug: "FX-AUDUSD",
  },
  {
    tvSymbol: "OANDA:NAS100USD",
    shortCode: "NAS100",
    displayName: "Chỉ số Nasdaq 100",
    category: "Chỉ số",
    unitHint: "Index pts",
    tradingViewSlug: "OANDA-NAS100USD",
  },
  {
    tvSymbol: "TVC:DJI",
    shortCode: "US30",
    displayName: "Chỉ số Dow Jones",
    category: "Chỉ số",
    unitHint: "Index pts",
    tradingViewSlug: "TVC-DJI",
  },
  {
    tvSymbol: "TVC:US10Y",
    shortCode: "US10Y",
    displayName: "Lợi Suất Trái Phiếu Mỹ 10Y",
    category: "Chỉ số",
    unitHint: "% yield",
    tradingViewSlug: "TVC-US10Y",
  },
];

export const TIMEFRAME_MAP: Record<
  TimeframeKey,
  { label: string; tvInterval: string; description: string }
> = {
  M1: { label: "M1", tvInterval: "1", description: "1 phút" },
  M5: { label: "M5", tvInterval: "5", description: "5 phút" },
  M15: { label: "M15", tvInterval: "15", description: "15 phút" },
  M30: { label: "M30", tvInterval: "30", description: "30 phút" },
  H1: { label: "H1", tvInterval: "60", description: "1 giờ" },
  H4: { label: "H4", tvInterval: "240", description: "4 giờ" },
  D1: { label: "D1", tvInterval: "D", description: "1 ngày" },
  W1: { label: "W1", tvInterval: "W", description: "1 tuần" },
};

export const TIMEZONE_OPTIONS = [
  { offset: "GMT+7", iana: "Asia/Ho_Chi_Minh", label: "GMT+7 (Việt Nam / Bangkok)" },
  { offset: "GMT+8", iana: "Asia/Singapore", label: "GMT+8 (Singapore / Hong Kong)" },
  { offset: "GMT+9", iana: "Asia/Tokyo", label: "GMT+9 (Tokyo)" },
  { offset: "GMT+0", iana: "Etc/UTC", label: "GMT+0 (UTC / London Winter)" },
  { offset: "GMT+1", iana: "Europe/London", label: "GMT+1 (London / CET)" },
  { offset: "GMT-5", iana: "America/New_York", label: "GMT-5 (New York)" },
];

export const DEFAULT_TRADER_PROFILE: TraderProfile = {
  displayName: "Pro Trader",
  timezoneOffset: "GMT+7",
  timezoneIana: "Asia/Ho_Chi_Minh",
  tradingStyle: "Intraday",
  preferredSessions: ["Âu", "Mỹ"],
  capitalUsd: 10000,
  maxRiskPercent: 1,
  minRR: 2.0,
  personalRules:
    "- Không vào lệnh trước tin mạnh CPI, Non-Farm, FOMC trong vòng 30 phút.\n- Chỉ ưu tiên canh Buy/Sell thuận xu hướng chính khung H4.\n- Luôn đặt Stop Loss ngay khi khớp lệnh, tối đa 2 lệnh thua/ngày thì dừng.",
  watchlist: [
    "OANDA:XAUUSD",
    "FX:EURUSD",
    "FX:GBPUSD",
    "FX:USDJPY",
    "BINANCE:BTCUSDT",
    "TVC:USOIL",
    "TVC:UKOIL",
    "TVC:DXY",
  ],
  customSymbols: [],
  customCandleColors: false,
  candleTheme: "gold-slate",
  layoutMode: "full",
  theme: "light",
};

export function getTradingViewExternalUrl(tvSymbol: string): string {
  return `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(tvSymbol)}`;
}

export function getTradingViewSymbolPageUrl(tvSymbol: string): string {
  const slug = tvSymbol.replace(":", "-");
  return `https://www.tradingview.com/symbols/${encodeURIComponent(slug)}/`;
}
