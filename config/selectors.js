// تنظیمات مرکزی SabzSignal Pro v2.7.2 | sabztraders
(function () {
  "use strict";

  window.ASP_CONFIG = {
    version: "2.7.2",

    engine: {
      rsiPeriod: 14,
      rsiOverbought: 70,
      rsiOversold: 30,
      rsiTrendTolerance: 82,
      oscStretchStrength: 0.28,

      stochK: 14,
      stochD: 3,
      stochTrendTolerance: 90,

      macdFast: 12,
      macdSlow: 26,
      macdSignal: 9,

      emaFast: 9,
      emaSlow: 21,
      emaTrend: 50,
      smaLong: 100,

      atrPeriod: 14,
      adxPeriod: 14,

      bbPeriod: 20,
      bbStdDev: 2,

      ichiTenkan: 9,
      ichiKijun: 26,
      ichiSenkouB: 52,

      // حداقل کندل بسته‌شده لازم برای تحلیل.
      // مقدار 60 برای S5 قابل‌قبول است چون معادل حدود 5 دقیقه داده می‌شود.
      minCandles: 60,

      trendAdx: 22,
      rangeAdx: 17,
      trendForceScore: 4,
      counterTrendGuardScore: 4,

      squeezeBbWidthPct: 0.0022,

      structureLookback: 24,
      channelLookback: 60,
      fiboLookback: 80,

      minAtrPct: 0.00012,
      maxAtrPct: 0.025,

      // موتور اجازه سیگنال با حداقل 3 ماژول موافق را دارد؛
      // اتوترید در inject.js سخت‌گیرتر کنترل می‌شود.
      minAgreeModules: 3,

      // آستانه‌های موتور کمی سخت‌تر از v2.7.0 شده‌اند تا سیگنال خام کمتر شود.
      minScoreTrend: 62,
      minScoreEmerging: 64,
      minScoreRange: 66,
      minScoreSqueeze: 72,
      minScoreCounterTrend: 82,
      minScorePullback: 62,

      maxStrongOpposite: 1,
      maxStrongOppositeTrend: 2,

      momentumBonus: 10,
      momentumCandles: 3,
      momentumBodyAtr: 0.30,

      trendRoomAtr: 0.75,
      pullbackAtr: 0.65,

      srLookback: 120,
      srClusterAtr: 0.45,
      srReactionAtr: 0.70,
      srMinTouchGap: 3,
      srSemiValidTouches: 2,
      srValidTouches: 3,
      srMaxCountedTouches: 6,
      srNoTradeAtr: 0.55,
      srBreakAtr: 0.35,

      rejectionBodyAtr: 0.38,
      rejectionMinWickRatio: 0.25,
      rejectionNeedsFollowThrough: true,

      breakoutMinBodyRatio: 0.45,
      breakoutCloseAtr: 0.18,
      breakoutConfirmBars: 1,
      breakoutMaxPendingBars: 6,
      breakoutRetestAtr: 0.35,
      allowBreakoutRetest: true,

      qualityMinAdx: 15,
      qualityMinEfficiency: 0.15,
      qualityMinAtrPct: 0.00012,
      qualityMinRangeAtr: 1.4,

      cooldownCandles: 2,

      // انقضا: مقدار دقیق‌تر در engine با توجه به تایم‌فریم، ATR و setup محاسبه می‌شود.
      expiryMinSec: 15,
      expiryMaxSec: 600,
      expirySpeedLookback: 10,
      expiryMinSpeedAtr: 0.25,
      expiryTargetAtr: 0.90,
      expirySafetyMult: 1.25,
      expiryMinTfMult: 1,
      expiryMaxTfMult: 8,
      expiryLowVolAtrPct: 0.0004,
      expiryLowVolMult: 1.40,
      expiryRoundToSec: 5,

      // این مقادیر برای تایم‌فریم‌های معمولی‌اند.
      // در engine v2.7.2 برای S5 محدودیت جداگانه اعمال می‌شود.
      expiryBySetup: {
        TREND: {
          min: 20,
          max: 180
        },
        MOMENTUM_CONTINUATION: {
          min: 20,
          max: 180
        },
        PULLBACK: {
          min: 25,
          max: 180
        },
        TREND_PULLBACK: {
          min: 25,
          max: 180
        },
        BREAKOUT: {
          min: 30,
          max: 180
        },
        BREAKOUT_RETEST: {
          min: 30,
          max: 180
        },
        LEVEL_REACTION: {
          min: 15,
          max: 90
        },
        LEVEL_REJECTION: {
          min: 15,
          max: 90
        },
        RSI_MACD_REVERSAL: {
          min: 20,
          max: 120
        },
        FIBO_PULLBACK: {
          min: 20,
          max: 150
        },
        ICHIMOKU_BREAK: {
          min: 30,
          max: 180
        },
        RANGE_EDGE_REVERSAL: {
          min: 15,
          max: 90
        }
      }
    },

    sizing: {
      enabled: false,
      balance: 1000,
      min: 1,
      max: 100,
      maxRiskPct: 10,
      curve: 1.6,
      confFloor: 45
    },

    result: {
      useConfirmedEntry: true,
      drawTolerancePct: 0.000015,
      drawToleranceAtr: 0.03,
      drawCountsInStats: true
    },

    autoSwitch: {
      enabled: false,
      minPayoutPct: 75,

      // تعویض فقط بعد از آمادگی واقعی موتور انجام می‌شود.
      minSecondsPerSymbol: 90,
      warmupSeconds: 20,
      warmupCandles: 1,

      maxRejectsBeforeSwitch: 8,
      maxBadCandles: 10,

      // بازار راکد یا فشرده نباید نامحدود در patience بماند.
      lowVolSwitchMinutes: 5,
      squeezeSwitchMinutes: 7,
      noSignalSwitchMinutes: 15,

      blacklistMs: 1800000,
      maxSwitchesPerHour: 4,
      minSwitchGapMs: 120000,
      maxCandidates: 16,

      rejectCodes: [
        "LOW_VOLATILITY",
        "HIGH_VOLATILITY",
        "LOW_AGREEMENT",
        "LOW_SCORE",
        "MODULE_CONFLICT",
        "RANGE_MIDDLE",
        "TREND_INTO_RESISTANCE",
        "TREND_INTO_SUPPORT",
        "SQUEEZE_WAIT",
        "BAD_SIGNAL_QUALITY",
        "CHOP",
        "NOISE",
        "LOW_PAYOUT",
        "DATA_QUALITY",
        "NO_SIGNAL_TOO_LONG"
      ],

      patienceCodes: [
        "BREAKOUT_PENDING",
        "BREAKDOWN_PENDING",
        "AT_RESISTANCE_WAIT",
        "AT_SUPPORT_WAIT",
        "GENERAL_COOLDOWN",
        "SAME_DIRECTION_COOLDOWN",
        "OPPOSITE_DIRECTION_COOLDOWN",
        "OPPOSITE_SIGNAL_SAME_PRICE_ZONE"
      ]
    },

    pocketOption: {
      callButton: [
        ".btn-call",
        "button.call",
        "[data-dir='call']",
        "[data-direction='call']",
        "[data-test='call-button']",
        "[data-testid='call-button']",
        ".trading-panel__button--up",
        ".buttons__call",
        ".call-btn",
        ".btn-success"
      ].join(", "),

      putButton: [
        ".btn-put",
        "button.put",
        "[data-dir='put']",
        "[data-direction='put']",
        "[data-test='put-button']",
        "[data-testid='put-button']",
        ".trading-panel__button--down",
        ".buttons__put",
        ".put-btn",
        ".btn-danger"
      ].join(", "),

      amountInput: [
        ".block--bet-amount .control__value input",
        ".block--bet-amount input",
        "input.amount",
        "input[name='amount']",
        "[data-test='amount-input']",
        "[data-testid='amount-input']",
        ".amount-input input"
      ].join(", "),

      balance: [
        ".balance-info-block__balance",
        ".balance-info__balance",
        "[data-test='balance']",
        "[data-testid='balance']",
        ".user-balance"
      ].join(", "),

      assetName: [
        ".current-symbol",
        ".current-symbol_cropped",
        ".current-symbol__name",
        ".asset-select__name",
        ".asset-name",
        ".assets-block__current",
        ".assets-block__current span",
        ".alist__item--active .alist__label",
        "[data-test='asset-name']",
        "[data-testid='asset-name']",
        "[class*='current-symbol']",
        "[class*='asset-name']",
        "[class*='symbol-name']"
      ].join(", "),

      assetToggle: [
        ".current-symbol",
        ".current-symbol_cropped",
        ".current-symbol__name",
        ".asset-select",
        ".assets-block__current",
        ".assets-block__current span",
        ".assets-block .current-symbol",
        ".assets-block [data-toggle-dropdown]",
        "[data-test='asset-selector']",
        "[data-testid='asset-selector']",
        "[class*='asset-select']",
        "[class*='current-symbol']"
      ].join(", "),

      assetList: [
        "ul.assets-block__alist",
        ".assets-block__alist",
        ".alist-currency",
        ".assets-table",
        ".assets-list",
        ".asset-list",
        "[data-test='asset-list']",
        "[data-testid='asset-list']",
        "[class*='assets-list']",
        "[class*='asset-list']",
        "[class*='asset-menu']"
      ].join(", "),

      assetRows: [
        "ul.assets-block__alist li.alist__item",
        ".assets-block__alist li.alist__item",
        ".alist-currency li.alist__item",
        "li.alist__item",
        ".assets-table__item",
        ".assets-list__item",
        ".asset-list__item",
        "[data-test='asset-item']",
        "[data-testid='asset-item']",
        "[class*='asset-item']",
        "[class*='assets-item']"
      ].join(", "),

      assetClickable: [
        "a.alist__link",
        ".alist__link",
        "a",
        "button",
        "[role='button']"
      ].join(", "),

      assetLabel: [
        ".alist__label",
        "[class*='label']",
        "[class*='name']",
        "[data-test='asset-name']",
        "[data-testid='asset-name']"
      ].join(", "),

      payout: [
        ".alist__payout span",
        ".alist__payout",
        ".payout",
        ".profitability",
        "[data-test='payout']",
        "[data-testid='payout']",
        "[class*='payout']",
        "[class*='profitability']"
      ].join(", "),

      activeAssetRow: [
        "li.alist__item--active",
        ".alist__item--active",
        ".assets-table__item--active",
        ".assets-list__item--active",
        ".asset-list__item--active",
        "[class*='active'][class*='asset']"
      ].join(", "),

      expiry: {
        value: [
          ".block--expiration-inputs .value__val",
          "[data-test='expiration-value']",
          "[data-testid='expiration-value']"
        ].join(", "),

        toggle: [
          ".block--expiration-inputs .control__value[data-toggle-dropdown]",
          ".block--expiration-inputs .control__value",
          "[data-test='expiration-toggle']",
          "[data-testid='expiration-toggle']"
        ].join(", "),

        modal: [
          ".expiration-inputs-list-modal",
          ".expiration-modal",
          "[class*='expiration-inputs-list']",
          "[class*='expiration-modal']"
        ].join(", "),

        inputs: [
          ".expiration-inputs-list-modal .rw input",
          ".expiration-inputs-list-modal input",
          ".expiration-modal input",
          "[class*='expiration'] input"
        ].join(", "),

        presets: [
          ".dops__timeframes-item",
          ".expiration-inputs-list-modal [data-time]",
          ".expiration-inputs-list-modal li",
          ".expiration-modal [class*='timeframe']"
        ].join(", ")
      },

      orderMarkers: [
        ".orders-list__item",
        ".deals-list__item",
        ".deal-row",
        "[data-test='open-order']",
        "[data-testid='open-order']",
        "[class*='open-order']",
        "[class*='deal-item']",
        "[class*='order-item']"
      ].join(", "),

      successMarkers: [
        ".toast-success",
        ".alert-success",
        ".notification-success",
        "[class*='success-notification']",
        "[class*='toast'][class*='success']"
      ].join(", "),

      errorMarkers: [
        ".toast-error",
        ".alert-danger",
        ".notification-error",
        "[class*='error-notification']",
        "[class*='toast'][class*='error']"
      ].join(", "),

      timeframeActive: [
        "ul.list-links li.active",
        ".list-links .active",
        "[data-test='timeframe'] .active",
        "[data-testid='timeframe'] .active"
      ].join(", "),

      maxEntryDelayMs: 15000,
      confirmationTimeoutMs: 4500,
      controlWaitMs: 2500,
      assetOpenWaitMs: 2500,
      assetSwitchWaitMs: 6000,

      strictActiveFeed: true,

      maxFeeds: 30,
      maxSourceCandles: 2500,
      maxTicksPerFeed: 30000,
      maxOutputCandles: 500,
      pushIntervalMs: 250
    },

    tradingView: {
      symbolSelectors: [
        "[data-name='legend-source-title']",
        "[class*='legendSourceTitle']",
        "[class*='chart-widget__top--symbol']",
        "[class*='symbolTitle']"
      ],

      timeframeSelectors: [
        "[data-value].isActive",
        "[data-value][aria-checked='true']",
        "button[aria-pressed='true']",
        "[class*='intervalDialog'] [aria-selected='true']"
      ],

      maxCachedCandles: 1000,
      pushIntervalMs: 300
    },

    errors: {
      ENGINE_ERROR: "خطا در موتور تحلیل",
      NO_RESPONSE: "پاسخی از سایت دریافت نشد",
      TRADE_PROMISE_FAILED: "اجرای معامله با خطای داخلی متوقف شد",
      TRADE_BUSY: "معامله قبلی هنوز در حال ثبت است",
      ENTRY_DELAY: "زمان مجاز ورود به معامله گذشته است",
      INVALID_DIRECTION: "جهت معامله معتبر نیست",
      INVALID_AMOUNT: "مبلغ معامله معتبر نیست",
      AMOUNT_INPUT_NOT_FOUND: "کادر مبلغ معامله پیدا نشد",
      AMOUNT_SET_FAILED: "تنظیم مبلغ معامله تأیید نشد",
      INVALID_EXPIRY: "زمان انقضا معتبر نیست",
      EXPIRY_CONTROL_NOT_FOUND: "کنترل زمان انقضا پیدا نشد",
      EXPIRY_SET_FAILED: "تنظیم زمان انقضا تأیید نشد",
      CALL_BUTTON_NOT_FOUND: "دکمه CALL پیدا نشد",
      PUT_BUTTON_NOT_FOUND: "دکمه PUT پیدا نشد",
      TRADE_BUTTON_DISABLED: "دکمه معامله غیرفعال است",
      TRADE_CLICK_FAILED: "کلیک روی دکمه معامله انجام نشد",
      TRADE_NOT_CONFIRMED: "ثبت معامله توسط سایت تأیید نشد",
      SITE_REJECTED_TRADE: "سایت معامله را رد کرد",
      MARKET_CHANGED_DURING_OPEN_SIGNAL: "نماد یا تایم‌فریم هنگام سیگنال فعال تغییر کرد",
      SYMBOL_SWITCH_BLOCKED: "به‌دلیل وجود سیگنال فعال، تغییر نماد مجاز نیست",
      SYMBOL_SWITCH_LIMIT: "حد مجاز تعویض نماد تکمیل شده است",
      SYMBOL_LIST_NOT_FOUND: "فهرست نمادهای Pocket Option پیدا نشد",
      SYMBOL_TOGGLE_NOT_FOUND: "دکمه بازکردن فهرست نمادها پیدا نشد",
      NO_ELIGIBLE_SYMBOL: "نماد مناسبی با پرداخت تعیین‌شده پیدا نشد",
      SYMBOL_SWITCH_FAILED: "تغییر نماد تأیید نشد",
      LOW_PAYOUT: "پرداخت نماد کمتر از حد مجاز است",
      BAD_SIGNAL_QUALITY: "کیفیت سیگنال برای معامله کافی نیست",
      UNKNOWN_ERROR: "خطای ناشناخته"
    }
  };

  console.log("[SabzSignal] config v2.7.2 loaded");
})();