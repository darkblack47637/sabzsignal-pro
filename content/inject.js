// هسته وضعیت و کنترل SabzSignal Pro v2.7.2 | sabztraders
// Strategy, Audio, Switch & Real-Trade Fix
// تغییرات:
// 1. هماهنگ‌سازی فیلتر اتوترید با نوع استراتژی
// 2. بوق پایدار در Edge و بوق جداگانه پس از تأیید معامله
// 3. تعویض نماد در نبود سیگنال، بازار کم‌نوسان و فشردگی طولانی
// 4. جلوگیری از تعویض نماد هنگام معامله باز
// 5. ثبت آمار و افزایش مارتینگل فقط برای معامله تأییدشده
// 6. رد پاسخ confirmationPending به‌عنوان معامله تأییدنشده
// 7. منطق اصلی مارتینگل و مقادیر آن تغییر نکرده است

(function () {
  "use strict";

  if (window.__SABZSIGNAL_INJECT_272__) {
    return;
  }

  window.__SABZSIGNAL_INJECT_272__ = true;

  const CONFIG = window.ASP_CONFIG || {};
  const ENGINE_CONFIG = CONFIG.engine || {};
  const AUTO_CONFIG = CONFIG.autoSwitch || {};
  const RESULT_CONFIG = CONFIG.result || {};
  const SIZING_CONFIG = CONFIG.sizing || {};
  const ERRORS = CONFIG.errors || {};

  const QUALITY = {
    minAutoConfidence: 68,
    minAutoScore: 68,
    minAutoAgree: 4,

    strongConfidence: 82,
    veryStrongConfidence: 90,

    counterTrendMinScore: 82,

    lossPauseAfter: 2,
    lossPauseCandles: 5,

    switchAfterLossStreak: 3,
    hardPauseAfterLossStreak: 4,
    hardPauseMinutes: 15,

    symbolLastN: 10,
    symbolMinWinRate: 45,
    symbolMinTradesForBlacklist: 6,
    symbolBlacklistMinutes: 30,

    noSignalSwitchMinutes: Math.max(
      3,
      Number(AUTO_CONFIG.noSignalSwitchMinutes) || 15
    ),

    dailyStopLossPct: 5,

    minPayoutForSwitch: 75
  };

  const S = window.ASP_STATE = {
    version: "2.7.2",

    enabled: false,
    autoTrade: false,
    tradeAmount: 1,

    sizingEnabled: false,
    sizeBalance: 1000,
    sizeMin: 1,
    sizeMax: 100,
    sizeRisk: 10,

    martinEnabled: false,
    martinMultiplier: 2,
    martinMaxSteps: 3,
    martinStep: 0,
    martinCurrentAmount: null,
    martinBaseAmount: null,
    martinChainId: 0,

    autoSwitchSymbol: false,
    autoSwitchMinPayout: 75,
    autoSwitchMinSeconds: 90,
    autoSwitchRejects: 8,

    symbol: "",
    tfSeconds: 60,
    candles: [],

    activeSignal: null,
    lastAnalysis: null,
    lastAnalyzedCandle: 0,
    lastSignalTime: 0,
    lastValidSignalAt: 0,
    lastClosedSignal: null,
    lastTradeResult: null,
    lastSizing: null,

    wins: 0,
    losses: 0,
    draws: 0,

    lossStreak: 0,
    winStreak: 0,
    pauseUntil: 0,
    pauseReason: "",

    sessionStartBalance: null,
    sessionPnL: 0,
    dailyStopTriggered: false,

    symbolStats: {},

    manualLockUntilReady: true,

    autoSwitch: {
      ready: false,
      busy: false,
      rejectStreak: 0,
      badCandles: 0,
      warmupClosedCandles: 0,
      currentSymbolSince: Date.now(),
      lastSwitchAt: 0,
      switchHistory: [],
      blacklist: {},
      expectedSymbol: "",
      lastReason: "در حال دریافت داده",
      lastResult: null,
      stagnantCode: "",
      stagnantSince: 0
    }
  };

  // ==================================================
  // ابزارهای عمومی
  // ==================================================

  function fin(value, fallback) {
    if (
      value === null ||
      value === undefined ||
      value === "" ||
      (
        typeof value === "string" &&
        value.trim() === ""
      )
    ) {
      return fallback !== undefined
        ? fallback
        : 0;
    }

    const number = Number(value);

    return Number.isFinite(number)
      ? number
      : (
          fallback !== undefined
            ? fallback
            : 0
        );
  }

  function clamp(value, minimum, maximum) {
    return Math.max(
      minimum,
      Math.min(maximum, value)
    );
  }

  function roundMoney(value) {
    return Math.round(
      fin(value, 0) * 100
    ) / 100;
  }

  function normalizeSymbol(value) {
    return String(value || "")
      .trim()
      .toUpperCase()
      .replace(
        /[\u200c\u200f\u202a-\u202e\s]/g,
        ""
      )
      .replace(/[^A-Z0-9]/g, "");
  }

  function now() {
    return Date.now();
  }

  function candleTime(candle) {
    return fin(
      candle && candle.time,
      0
    );
  }

  function lastClosed(candles) {
    return (
      Array.isArray(candles) &&
      candles.length >= 2
    )
      ? candles[candles.length - 2]
      : null;
  }

  function lastMarket(candles) {
    return (
      Array.isArray(candles) &&
      candles.length
    )
      ? candles[candles.length - 1]
      : null;
  }

  function closedCount(candles) {
    if (
      window.ASP_ENGINE &&
      typeof window.ASP_ENGINE.closedCandleCount ===
        "function"
    ) {
      return window.ASP_ENGINE.closedCandleCount(
        candles
      );
    }

    return Math.max(
      0,
      (
        Array.isArray(candles)
          ? candles.length
          : 0
      ) - 1
    );
  }

  function needCount() {
    if (
      window.ASP_ENGINE &&
      typeof window.ASP_ENGINE.minCandles ===
        "function"
    ) {
      return window.ASP_ENGINE.minCandles();
    }

    return Math.max(
      30,
      fin(ENGINE_CONFIG.minCandles, 60)
    );
  }

  function isReady(candles) {
    if (
      window.ASP_ENGINE &&
      typeof window.ASP_ENGINE.warmupReady ===
        "function"
    ) {
      return window.ASP_ENGINE.warmupReady(
        candles
      );
    }

    return closedCount(candles) >= needCount();
  }

  function errorText(code) {
    return (
      ERRORS[code] ||
      code ||
      ERRORS.UNKNOWN_ERROR ||
      "خطای ناشناخته"
    );
  }

  function save(values) {
    try {
      chrome.storage.local.set(values);
    } catch (error) {
      console.warn(
        "[SabzSignal] storage save failed:",
        error
      );
    }
  }

  function render() {
    if (
      window.ASP_OVERLAY &&
      typeof window.ASP_OVERLAY.refresh ===
        "function"
    ) {
      window.ASP_OVERLAY.refresh(S);
    }
  }

  // ==================================================
  // صدا
  // ==================================================

  let audioContext = null;
  let audioUnlocked = false;

  function getAudioContext() {
    try {
      const Context =
        window.AudioContext ||
        window.webkitAudioContext;

      if (!Context) {
        return null;
      }

      if (
        !audioContext ||
        audioContext.state === "closed"
      ) {
        audioContext = new Context();
      }

      return audioContext;
    } catch (error) {
      return null;
    }
  }

  function unlockAudio() {
    const context = getAudioContext();

    if (!context) {
      return;
    }

    try {
      const resumePromise =
        context.state === "suspended" &&
        typeof context.resume === "function"
          ? context.resume()
          : Promise.resolve();

      Promise.resolve(resumePromise)
        .then(function () {
          audioUnlocked = true;
        })
        .catch(function () {});
    } catch (error) {}
  }

  window.addEventListener(
    "pointerdown",
    unlockAudio,
    true
  );

  window.addEventListener(
    "keydown",
    unlockAudio,
    true
  );

  window.addEventListener(
    "touchstart",
    unlockAudio,
    true
  );

  function playTone(
    context,
    frequency,
    delay,
    duration,
    volume
  ) {
    setTimeout(function () {
      try {
        if (
          context.state === "suspended" &&
          typeof context.resume === "function"
        ) {
          context.resume().catch(function () {});
        }

        const oscillator =
          context.createOscillator();

        const gain =
          context.createGain();

        const start =
          context.currentTime + 0.01;

        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(
          frequency,
          start
        );

        gain.gain.setValueAtTime(
          0.0001,
          start
        );

        gain.gain.exponentialRampToValueAtTime(
          Math.max(0.01, volume),
          start + 0.015
        );

        gain.gain.exponentialRampToValueAtTime(
          0.0001,
          start + duration
        );

        oscillator.connect(gain);
        gain.connect(context.destination);

        oscillator.start(start);
        oscillator.stop(
          start + duration + 0.03
        );

        oscillator.addEventListener(
          "ended",
          function () {
            try {
              oscillator.disconnect();
              gain.disconnect();
            } catch (error) {}
          },
          {
            once: true
          }
        );
      } catch (error) {}
    }, delay);
  }

  function beep(direction, type) {
    try {
      const context = getAudioContext();

      if (!context) {
        return;
      }

      if (
        context.state === "suspended" &&
        typeof context.resume === "function"
      ) {
        context.resume().catch(function () {});
      }

      const baseFrequency =
        direction === "BUY"
          ? 880
          : direction === "PUT"
            ? 440
            : 660;

      if (type === "CONFIRMED") {
        playTone(
          context,
          baseFrequency,
          0,
          0.16,
          0.14
        );

        playTone(
          context,
          baseFrequency + 80,
          130,
          0.16,
          0.14
        );

        playTone(
          context,
          baseFrequency + 160,
          260,
          0.20,
          0.16
        );

        return;
      }

      if (type === "ERROR") {
        playTone(
          context,
          250,
          0,
          0.18,
          0.12
        );

        playTone(
          context,
          190,
          180,
          0.24,
          0.12
        );

        return;
      }

      playTone(
        context,
        baseFrequency,
        0,
        0.24,
        0.13
      );
    } catch (error) {}
  }

  // ==================================================
  // آمادگی و تعویض نماد
  // ==================================================

  function resetStagnation() {
    S.autoSwitch.stagnantCode = "";
    S.autoSwitch.stagnantSince = 0;
  }

  function resetSwitchCounters(reason) {
    S.autoSwitch.rejectStreak = 0;
    S.autoSwitch.badCandles = 0;

    resetStagnation();

    if (reason) {
      S.autoSwitch.lastReason = reason;
    }
  }

  function beginWarmup(reason, manual) {
    S.autoSwitch.ready = false;
    S.autoSwitch.warmupClosedCandles = 0;
    S.autoSwitch.currentSymbolSince = now();

    S.lastValidSignalAt = 0;

    if (manual) {
      S.manualLockUntilReady = true;
    }

    resetSwitchCounters(reason);
  }

  function updateReadiness() {
    const ready =
      isReady(S.candles) &&
      S.autoSwitch.warmupClosedCandles >=
        Math.max(
          1,
          fin(AUTO_CONFIG.warmupCandles, 1)
        );

    S.autoSwitch.ready = ready;

    if (ready) {
      S.manualLockUntilReady = false;
      S.autoSwitch.lastReason =
        "داده کامل شد؛ پایش فعال";
    }

    return ready;
  }

  function symbolKey(symbol) {
    return normalizeSymbol(
      symbol ||
      S.symbol ||
      "UNKNOWN"
    );
  }

  function getSymbolStats(symbol) {
    const key = symbolKey(symbol);

    if (!S.symbolStats[key]) {
      S.symbolStats[key] = {
        wins: 0,
        losses: 0,
        draws: 0,
        last: [],
        lossStreak: 0,
        winStreak: 0,
        lastTradeAt: 0,
        lastSignalAt: 0,
        blacklistUntil: 0
      };
    }

    return S.symbolStats[key];
  }

  function persistSymbolStats() {
    save({
      symbolStats: S.symbolStats,
      autoSwitchBlacklist:
        S.autoSwitch.blacklist
    });
  }

  function symbolRecentWinRate(stats) {
    const list = Array.isArray(stats.last)
      ? stats.last
      : [];

    const decided = list.filter(
      function (item) {
        return (
          item === "WIN" ||
          item === "LOSS"
        );
      }
    );

    if (!decided.length) {
      return null;
    }

    const wins = decided.filter(
      function (item) {
        return item === "WIN";
      }
    ).length;

    return wins / decided.length * 100;
  }

  function blacklistSymbol(
    symbol,
    minutes,
    reason
  ) {
    const key = symbolKey(symbol);

    const until =
      now() +
      Math.max(
        1,
        fin(minutes, 30)
      ) *
      60 *
      1000;

    const stats = getSymbolStats(key);

    stats.blacklistUntil = until;

    S.autoSwitch.blacklist[key] = until;
    S.autoSwitch.lastReason =
      reason ||
      "نماد موقتاً حذف شد";

    persistSymbolStats();

    console.log(
      "[SabzSignal] symbol blacklisted:",
      {
        symbol: key,
        minutes,
        reason
      }
    );
  }

  function isSymbolBlacklisted(symbol) {
    const key = symbolKey(symbol);
    const stats = getSymbolStats(key);

    const until = Math.max(
      fin(stats.blacklistUntil, 0),
      fin(
        S.autoSwitch.blacklist[key],
        0
      )
    );

    return until > now();
  }

  // ==================================================
  // قدرت سیگنال
  // ==================================================

  function normalizeScore(signal) {
    if (
      !signal ||
      typeof signal !== "object"
    ) {
      return 0;
    }

    const explicitConfidence = fin(
      signal.confidence ??
      signal.confidencePct ??
      signal.qualityScore,
      -1
    );

    if (explicitConfidence >= 0) {
      return clamp(
        explicitConfidence <= 1
          ? explicitConfidence * 100
          : explicitConfidence,
        0,
        100
      );
    }

    const rawScore = fin(
      signal.score,
      0
    );

    const declaredMaximum = fin(
      signal.maxScore ??
      signal.scoreMax ??
      signal.maximumScore,
      0
    );

    if (declaredMaximum > 0) {
      return clamp(
        rawScore /
        declaredMaximum *
        100,
        0,
        100
      );
    }

    if (
      rawScore >= 0 &&
      rawScore <= 1
    ) {
      return rawScore * 100;
    }

    if (
      rawScore > 1 &&
      rawScore <= 10
    ) {
      return rawScore * 10;
    }

    if (
      rawScore > 10 &&
      rawScore <= 20
    ) {
      return rawScore * 5;
    }

    return clamp(
      rawScore,
      0,
      100
    );
  }

  function calculateConfidence(signal) {
    const scorePercent =
      normalizeScore(signal);

    const agree = Math.max(
      0,
      fin(
        signal && signal.agree,
        0
      )
    );

    const totalModules = Math.max(
      1,
      fin(
        signal &&
        (
          signal.totalModules ??
          signal.moduleCount ??
          signal.modulesTotal
        ),
        8
      )
    );

    const agreePercent = clamp(
      agree / totalModules * 100,
      0,
      100
    );

    let value =
      agree > 0
        ? (
            scorePercent * 0.75 +
            agreePercent * 0.25
          )
        : scorePercent;

    const minimumAgree = Math.max(
      1,
      fin(
        ENGINE_CONFIG.minAgreeModules,
        3
      )
    );

    if (agree > minimumAgree) {
      value += Math.min(
        8,
        (
          agree - minimumAgree
        ) * 2
      );
    }

    if (
      signal &&
      String(
        signal.regime || ""
      ).toLowerCase() === "trend"
    ) {
      value += 4;
    }

    const setup = String(
      signal && signal.setup || ""
    ).toUpperCase();

    if (
      setup === "BREAKOUT" ||
      setup === "BREAKOUT_RETEST"
    ) {
      value += 3;
    }

    if (
      signal &&
      signal.quality &&
      signal.quality.ok === false
    ) {
      value -= 12;
    }

    return clamp(
      Math.round(value),
      0,
      100
    );
  }

  function extractAgree(signal) {
    return Math.max(
      0,
      fin(
        signal &&
        (
          signal.agree ??
          signal.agreeModules ??
          signal.modulesAgree
        ),
        0
      )
    );
  }

  function isCounterTrend(signal) {
    if (!signal) {
      return false;
    }

    if (signal.counterTrend === true) {
      return true;
    }

    const setup = String(
      signal.setup || ""
    ).toUpperCase();

    const regime = String(
      signal.regime || ""
    ).toLowerCase();

    if (setup.includes("COUNTER")) {
      return true;
    }

    if (regime.includes("counter")) {
      return true;
    }

    return false;
  }

  function isBadQuality(signal) {
    if (!signal) {
      return true;
    }

    if (
      signal.quality &&
      signal.quality.ok === false
    ) {
      return true;
    }

    const code = String(
      signal.blockCode ||
      signal.reasonCode ||
      signal.qualityCode ||
      ""
    ).toUpperCase();

    return (
      code.includes("LOW_VOL") ||
      code.includes("CHOP") ||
      code.includes("BAD_CANDLE") ||
      code.includes("WEAK_STRUCTURE") ||
      code.includes("NOISE") ||
      code.includes("DATA_QUALITY")
    );
  }

  // ==================================================
  // فیلتر نهایی اتوترید
  // ==================================================

  function autoTradeThresholds(signal) {
    const setup = String(
      signal && signal.setup || ""
    ).toUpperCase();

    const regime = String(
      signal && signal.regime || ""
    ).toLowerCase();

    let minimumConfidence =
      QUALITY.minAutoConfidence;

    let minimumScore =
      QUALITY.minAutoScore;

    let minimumAgree =
      QUALITY.minAutoAgree;

    if (
      setup === "TREND" ||
      setup === "TREND_PULLBACK" ||
      setup === "PULLBACK"
    ) {
      minimumConfidence = 66;
      minimumScore = 66;
      minimumAgree = 4;
    } else if (
      setup === "MOMENTUM_CONTINUATION"
    ) {
      minimumConfidence = 68;
      minimumScore = 68;
      minimumAgree = 4;
    } else if (
      setup === "BREAKOUT" ||
      setup === "BREAKOUT_RETEST"
    ) {
      minimumConfidence = 69;
      minimumScore = 68;
      minimumAgree = 4;
    } else if (
      setup === "LEVEL_REACTION" ||
      setup === "LEVEL_REJECTION"
    ) {
      minimumConfidence = 70;
      minimumScore = 70;
      minimumAgree = 4;
    } else if (
      setup === "FIBO_PULLBACK"
    ) {
      minimumConfidence = 69;
      minimumScore = 68;
      minimumAgree = 4;
    } else if (
      setup === "ICHIMOKU_BREAK"
    ) {
      minimumConfidence = 70;
      minimumScore = 70;
      minimumAgree = 4;
    } else if (
      setup === "RSI_MACD_REVERSAL"
    ) {
      minimumConfidence = 74;
      minimumScore = 74;
      minimumAgree = 4;
    } else if (
      setup === "RANGE_EDGE_REVERSAL"
    ) {
      minimumConfidence = 72;
      minimumScore = 72;
      minimumAgree = 4;
    }

    if (
      regime === "squeeze" ||
      regime === "chop" ||
      regime === "noise"
    ) {
      minimumConfidence = Math.max(
        minimumConfidence,
        78
      );

      minimumScore = Math.max(
        minimumScore,
        78
      );

      minimumAgree = Math.max(
        minimumAgree,
        5
      );
    }

    if (isCounterTrend(signal)) {
      minimumConfidence = Math.max(
        minimumConfidence,
        82
      );

      minimumScore = Math.max(
        minimumScore,
        QUALITY.counterTrendMinScore
      );

      minimumAgree = Math.max(
        minimumAgree,
        5
      );
    }

    return {
      minimumConfidence,
      minimumScore,
      minimumAgree,
      setup,
      regime
    };
  }

  function canAutoTrade(signal) {
    if (!signal) {
      return {
        ok: false,
        reason: "NO_SIGNAL"
      };
    }

    if (!S.autoTrade) {
      return {
        ok: false,
        reason: "AUTO_TRADE_OFF"
      };
    }

    if (S.dailyStopTriggered) {
      return {
        ok: false,
        reason: "DAILY_STOP_LOSS"
      };
    }

    if (
      S.pauseUntil &&
      now() < S.pauseUntil
    ) {
      return {
        ok: false,
        reason: "PAUSED_AFTER_LOSS",
        pauseUntil: S.pauseUntil,
        pauseReason: S.pauseReason
      };
    }

    if (isSymbolBlacklisted(S.symbol)) {
      return {
        ok: false,
        reason: "SYMBOL_BLACKLISTED"
      };
    }

    const confidence =
      calculateConfidence(signal);

    const score =
      normalizeScore(signal);

    const agree =
      extractAgree(signal);

    const thresholds =
      autoTradeThresholds(signal);

    if (
      confidence <
      thresholds.minimumConfidence
    ) {
      return {
        ok: false,
        reason: "LOW_CONFIDENCE",
        confidence,
        min:
          thresholds.minimumConfidence,
        thresholds
      };
    }

    if (
      score <
      thresholds.minimumScore
    ) {
      return {
        ok: false,
        reason: "LOW_SCORE",
        score,
        min: thresholds.minimumScore,
        thresholds
      };
    }

    if (
      agree > 0 &&
      agree <
      thresholds.minimumAgree
    ) {
      return {
        ok: false,
        reason: "LOW_AGREEMENT",
        agree,
        min: thresholds.minimumAgree,
        thresholds
      };
    }

    if (isBadQuality(signal)) {
      return {
        ok: false,
        reason: "BAD_SIGNAL_QUALITY",
        confidence,
        score,
        agree,
        thresholds
      };
    }

    if (
      isCounterTrend(signal) &&
      score <
        QUALITY.counterTrendMinScore
    ) {
      return {
        ok: false,
        reason: "COUNTER_TREND_BLOCKED",
        score,
        required:
          QUALITY.counterTrendMinScore,
        thresholds
      };
    }

    return {
      ok: true,
      confidence,
      score,
      agree,
      thresholds
    };
  }

  // ==================================================
  // مبلغ معامله
  // ==================================================

  function sizingLimits() {
    const minimum = Math.max(
      1,
      roundMoney(
        fin(S.sizeMin, 1)
      )
    );

    const maximum = Math.max(
      minimum,
      roundMoney(
        fin(S.sizeMax, minimum)
      )
    );

    const balance = Math.max(
      1,
      roundMoney(
        fin(S.sizeBalance, 1000)
      )
    );

    const riskPercent = clamp(
      fin(S.sizeRisk, 10),
      0.01,
      100
    );

    const riskCap = Math.max(
      minimum,
      roundMoney(
        balance *
        riskPercent /
        100
      )
    );

    const effectiveMaximum = Math.max(
      minimum,
      Math.min(
        maximum,
        riskCap
      )
    );

    return {
      minimum,
      maximum,
      balance,
      riskPercent,
      riskCap,
      effectiveMaximum
    };
  }

  function conservativeRatio(confidence) {
    if (confidence < 68) {
      return 0;
    }

    if (confidence < 75) {
      return 0.04;
    }

    if (confidence < 83) {
      return 0.15;
    }

    if (confidence < 91) {
      return 0.35;
    }

    const extra =
      (
        confidence - 91
      ) / 9;

    return clamp(
      0.6 + extra * 0.4,
      0.6,
      1
    );
  }

  function calculateAmount(signal) {
    const confidence =
      calculateConfidence(signal);

    const limits =
      sizingLimits();

    /*
      منطق مارتینگل دست‌نخورده است.
      مبلغ مرحله فقط زمانی تغییر می‌کند که onLoss
      برای یک معامله واقعاً ثبت‌شده اجرا شود.
    */
    if (
      S.martinEnabled &&
      S.martinStep > 0 &&
      fin(
        S.martinCurrentAmount,
        0
      ) > 0
    ) {
      const martinAmount = roundMoney(
        clamp(
          fin(
            S.martinCurrentAmount,
            limits.minimum
          ),
          limits.minimum,
          limits.maximum
        )
      );

      return {
        amount: martinAmount,
        mode: "martingale",
        confidence,
        minimum: limits.minimum,
        maximum: limits.maximum,
        riskCap: limits.riskCap,
        effectiveMaximum:
          limits.effectiveMaximum,
        martinStep: S.martinStep,
        baseAmount:
          S.martinBaseAmount
      };
    }

    if (!S.sizingEnabled) {
      const fixedAmount = roundMoney(
        clamp(
          fin(
            S.tradeAmount,
            limits.minimum
          ),
          limits.minimum,
          limits.maximum
        )
      );

      return {
        amount: fixedAmount,
        mode: "fixed",
        confidence,
        minimum: limits.minimum,
        maximum: limits.maximum,
        riskCap: limits.riskCap,
        effectiveMaximum:
          limits.effectiveMaximum,
        martinStep: 0,
        baseAmount: null
      };
    }

    const ratio =
      conservativeRatio(confidence);

    const amount = roundMoney(
      clamp(
        limits.minimum +
        (
          limits.effectiveMaximum -
          limits.minimum
        ) *
        ratio,
        limits.minimum,
        limits.effectiveMaximum
      )
    );

    return {
      amount,
      mode: "dynamic",
      confidence,
      ratio: roundMoney(ratio),
      minimum: limits.minimum,
      maximum: limits.maximum,
      effectiveMaximum:
        limits.effectiveMaximum,
      riskCap: limits.riskCap,
      balance: limits.balance,
      riskPercent:
        limits.riskPercent,
      martinStep: 0,
      baseAmount: null
    };
  }

  // ==================================================
  // مارتینگل: فرمول و مقادیر قبلی حفظ شده
  // ==================================================

  function persistMartin() {
    save({
      martinStep: S.martinStep,
      martinCurrentAmount:
        S.martinCurrentAmount,
      martinBaseAmount:
        S.martinBaseAmount,
      martinChainId:
        S.martinChainId
    });
  }

  function resetMartin(reason) {
    const hadActiveChain =
      S.martinStep > 0 ||
      fin(
        S.martinCurrentAmount,
        0
      ) > 0 ||
      fin(
        S.martinBaseAmount,
        0
      ) > 0;

    S.martinStep = 0;
    S.martinCurrentAmount = null;
    S.martinBaseAmount = null;
    S.martinChainId = 0;

    persistMartin();

    if (hadActiveChain) {
      console.log(
        "[SabzSignal] martingale reset:",
        reason || "RESET"
      );
    }
  }

  function onLoss(signal) {
    /*
      این تابع فقط از finishSignal و فقط برای
      signal.tradeSent === true فراخوانی می‌شود.
    */

    if (!S.martinEnabled) {
      resetMartin(
        "MARTINGALE_DISABLED"
      );

      return;
    }

    const nextStep =
      Math.max(
        0,
        fin(S.martinStep, 0)
      ) + 1;

    const maxSteps = Math.max(
      1,
      fin(
        S.martinMaxSteps,
        3
      )
    );

    if (nextStep > maxSteps) {
      resetMartin(
        "MAX_STEPS_REACHED"
      );

      return;
    }

    const limits =
      sizingLimits();

    let base;

    if (
      S.martinStep <= 0 ||
      fin(
        S.martinBaseAmount,
        0
      ) <= 0
    ) {
      base = fin(
        signal &&
        signal.tradeAmount,
        0
      );

      if (base <= 0) {
        base = fin(
          S.lastSizing &&
          S.lastSizing.amount,
          0
        );
      }

      if (base <= 0) {
        base = limits.minimum;
      }

      base = roundMoney(
        clamp(
          base,
          limits.minimum,
          limits.maximum
        )
      );

      S.martinBaseAmount = base;
      S.martinChainId = now();
    } else {
      base = roundMoney(
        clamp(
          fin(
            S.martinBaseAmount,
            limits.minimum
          ),
          limits.minimum,
          limits.maximum
        )
      );
    }

    const multiplier = Math.max(
      1.01,
      fin(
        S.martinMultiplier,
        2
      )
    );

    const rawAmount =
      base *
      Math.pow(
        multiplier,
        nextStep
      );

    const nextAmount = roundMoney(
      clamp(
        rawAmount,
        limits.minimum,
        limits.maximum
      )
    );

    S.martinStep = nextStep;
    S.martinCurrentAmount =
      nextAmount;

    persistMartin();

    console.log(
      "[SabzSignal] martingale advanced:",
      {
        baseAmount: base,
        step: nextStep,
        multiplier,
        amount: nextAmount,
        maximum: limits.maximum,
        chainId: S.martinChainId
      }
    );
  }

  // ==================================================
  // مدیریت ضرر و توقف روزانه
  // ==================================================

  function estimatePnL(status, signal) {
    const amount = fin(
      signal &&
      signal.tradeAmount,
      0
    );

    if (amount <= 0) {
      return 0;
    }

    if (status === "WIN") {
      const payout = clamp(
        fin(
          signal &&
          signal.payout,
          fin(
            S.autoSwitchMinPayout,
            80
          )
        ),
        50,
        100
      );

      return roundMoney(
        amount *
        payout /
        100
      );
    }

    if (status === "LOSS") {
      return -amount;
    }

    return 0;
  }

  function checkDailyStop() {
    const balance = Math.max(
      1,
      fin(
        S.sizeBalance,
        1000
      )
    );

    const maxLoss =
      balance *
      QUALITY.dailyStopLossPct /
      100;

    if (
      S.sessionPnL <= -maxLoss
    ) {
      S.dailyStopTriggered = true;
      S.autoTrade = false;

      S.pauseReason =
        "افت روزانه از " +
        QUALITY.dailyStopLossPct +
        "٪ بیشتر شد";

      S.pauseUntil =
        now() +
        24 *
        60 *
        60 *
        1000;

      save({
        autoTrade: false,
        dailyStopTriggered: true,
        pauseUntil: S.pauseUntil,
        pauseReason: S.pauseReason
      });

      console.warn(
        "[SabzSignal] daily stop loss triggered:",
        {
          pnl: S.sessionPnL,
          maxLoss
        }
      );

      return true;
    }

    return false;
  }

  function applyLossProtection(signal) {
    if (
      S.lossStreak >=
      QUALITY.lossPauseAfter
    ) {
      const pauseMs =
        Math.max(
          1,
          fin(
            S.tfSeconds,
            60
          )
        ) *
        QUALITY.lossPauseCandles *
        1000;

      S.pauseUntil =
        now() + pauseMs;

      S.pauseReason =
        "توقف بعد از " +
        S.lossStreak +
        " باخت پشت‌سرهم";

      save({
        pauseUntil: S.pauseUntil,
        pauseReason: S.pauseReason
      });
    }

    if (
      S.lossStreak >=
      QUALITY.switchAfterLossStreak
    ) {
      blacklistSymbol(
        S.symbol,
        QUALITY.symbolBlacklistMinutes,
        "سه باخت پشت‌سرهم روی یک نماد"
      );

      requestSwitch(true);
    }

    if (
      S.lossStreak >=
      QUALITY.hardPauseAfterLossStreak
    ) {
      S.pauseUntil =
        now() +
        QUALITY.hardPauseMinutes *
        60 *
        1000;

      S.pauseReason =
        "توقف سخت بعد از " +
        S.lossStreak +
        " باخت پشت‌سرهم";

      save({
        pauseUntil: S.pauseUntil,
        pauseReason: S.pauseReason
      });
    }
  }

  function updateSymbolAfterResult(
    status,
    signal
  ) {
    const key = symbolKey(
      signal &&
      signal.symbol
    );

    const stats =
      getSymbolStats(key);

    if (status === "WIN") {
      stats.wins += 1;
      stats.winStreak += 1;
      stats.lossStreak = 0;
    } else if (status === "LOSS") {
      stats.losses += 1;
      stats.lossStreak += 1;
      stats.winStreak = 0;
    } else if (status === "DRAW") {
      stats.draws += 1;
    }

    stats.lastTradeAt = now();
    stats.last.push(status);

    while (
      stats.last.length >
      QUALITY.symbolLastN
    ) {
      stats.last.shift();
    }

    const decided = stats.last.filter(
      function (item) {
        return (
          item === "WIN" ||
          item === "LOSS"
        );
      }
    );

    if (
      decided.length >=
      QUALITY.symbolMinTradesForBlacklist
    ) {
      const winRate =
        symbolRecentWinRate(stats);

      if (
        winRate !== null &&
        winRate <
          QUALITY.symbolMinWinRate
      ) {
        blacklistSymbol(
          key,
          QUALITY.symbolBlacklistMinutes,
          "وین‌ریت نماد در معاملات اخیر زیر " +
          QUALITY.symbolMinWinRate +
          "٪ است"
        );

        requestSwitch(true);
      }
    }

    persistSymbolStats();
  }

  // ==================================================
  // نتیجه معامله
  // ==================================================

  function recordResult(status, signal) {
    if (status === "WIN") {
      S.wins += 1;
      S.winStreak += 1;
      S.lossStreak = 0;
    } else if (status === "LOSS") {
      S.losses += 1;
      S.lossStreak += 1;
      S.winStreak = 0;
    } else if (status === "DRAW") {
      S.draws += 1;
    }

    S.sessionPnL = roundMoney(
      fin(
        S.sessionPnL,
        0
      ) +
      estimatePnL(
        status,
        signal
      )
    );

    save({
      aspWins: S.wins,
      aspLosses: S.losses,
      aspDraws: S.draws,
      lossStreak: S.lossStreak,
      winStreak: S.winStreak,
      sessionPnL: S.sessionPnL
    });

    updateSymbolAfterResult(
      status,
      signal
    );

    if (status === "LOSS") {
      applyLossProtection(signal);
    }

    checkDailyStop();
  }

  function finishSignal(
    status,
    closePrice,
    reason
  ) {
    const signal =
      S.activeSignal;

    if (
      !signal ||
      signal.status !== "OPEN"
    ) {
      return;
    }

    signal.status = status;
    signal.closePrice = closePrice;
    signal.closeReason = reason;
    signal.closedAt = now();

    S.lastClosedSignal = {
      dir: signal.dir,
      entry: signal.entry,
      closePrice,
      status,
      closedAt: signal.closedAt,
      symbol: signal.symbol,
      tfSeconds: signal.tfSeconds,
      tradeAmount:
        signal.tradeAmount,
      sizingMode:
        signal.sizingMode,
      confidence:
        signal.confidence,
      tradeSent:
        signal.tradeSent === true,
      confirmedBy:
        signal.confirmedBy || null
    };

    /*
      فقط معامله‌ای در آمار و مارتینگل ثبت می‌شود
      که بازشدن آن واقعاً تأیید شده باشد.
      سیگنال نمایشی و معامله تأییدنشده هیچ اثری
      روی برد، باخت، توقف یا مارتینگل ندارد.
    */
    const shouldRecord =
      signal.tradeSent === true;

    if (shouldRecord) {
      recordResult(
        status,
        signal
      );

      if (status === "WIN") {
        resetMartin("WIN");
      } else if (status === "LOSS") {
        onLoss(signal);
      }

      if (
        window.ASP_OVERLAY &&
        typeof window.ASP_OVERLAY.flashResult ===
          "function"
      ) {
        window.ASP_OVERLAY.flashResult(
          signal
        );
      }
    } else {
      console.log(
        "[SabzSignal] display-only signal closed; stats and martingale unchanged:",
        {
          status,
          symbol: signal.symbol,
          direction: signal.dir
        }
      );
    }

    render();

    setTimeout(function () {
      if (
        S.activeSignal === signal
      ) {
        S.activeSignal = null;
      }

      render();
    }, 3500);
  }

  function abortSignal(code) {
    if (!S.activeSignal) {
      return;
    }

    S.activeSignal.status =
      "ABORTED";

    S.activeSignal.closeReason =
      code;

    S.activeSignal.closedAt =
      now();

    S.lastTradeResult = {
      ok: false,
      reason: code,
      fa: errorText(code),
      at: now()
    };

    S.activeSignal = null;

    beep("NEUTRAL", "ERROR");
    render();
  }

  function checkExpiry(candle) {
    const signal =
      S.activeSignal;

    if (
      !signal ||
      signal.status !== "OPEN" ||
      !candle ||
      !signal.expirySec
    ) {
      return;
    }

    if (
      normalizeSymbol(
        signal.symbol
      ) !==
        normalizeSymbol(
          S.symbol
        ) ||
      signal.tfSeconds !==
        S.tfSeconds
    ) {
      abortSignal(
        "MARKET_CHANGED_DURING_OPEN_SIGNAL"
      );

      return;
    }

    if (
      now() - signal.ts <
      signal.expirySec * 1000
    ) {
      return;
    }

    const closePrice = fin(
      candle.close,
      signal.entry
    );

    const tolerance = Math.max(
      Math.abs(signal.entry) *
        fin(
          RESULT_CONFIG.drawTolerancePct,
          0.000015
        ),
      fin(
        S.lastAnalysis &&
        S.lastAnalysis.atr,
        0
      ) *
        fin(
          RESULT_CONFIG.drawToleranceAtr,
          0.03
        )
    );

    if (
      Math.abs(
        closePrice - signal.entry
      ) <= tolerance
    ) {
      finishSignal(
        "DRAW",
        closePrice,
        "EXPIRY_DRAW"
      );

      return;
    }

    const won =
      signal.dir === "BUY"
        ? closePrice > signal.entry
        : closePrice < signal.entry;

    finishSignal(
      won ? "WIN" : "LOSS",
      closePrice,
      won
        ? "EXPIRY_WIN"
        : "EXPIRY_LOSS"
    );
  }

  // ==================================================
  // تعویض خودکار نماد
  // ==================================================

  function patienceCode(code) {
    return (
      AUTO_CONFIG.patienceCodes ||
      []
    ).includes(code);
  }

  function rejectCode(code) {
    return (
      AUTO_CONFIG.rejectCodes ||
      []
    ).includes(code);
  }

  function setStagnation(code) {
    const normalized = String(
      code || ""
    ).toUpperCase();

    if (
      S.autoSwitch.stagnantCode !==
      normalized
    ) {
      S.autoSwitch.stagnantCode =
        normalized;

      S.autoSwitch.stagnantSince =
        now();
    }
  }

  function stagnationDuration() {
    if (
      !S.autoSwitch.stagnantSince
    ) {
      return 0;
    }

    return (
      now() -
      S.autoSwitch.stagn
  function stagnationDuration() {
    if (
      !S.autoSwitch.stagnantSince
    ) {
      return 0;
    }

    return (
      now() -
      S.autoSwitch.stagnantSince
    );
  }

  function canSwitchNow() {
    if (!S.autoSwitchSymbol) {
      return {
        ok: false,
        reason: "AUTO_SWITCH_OFF"
      };
    }

    if (S.activeSignal) {
      return {
        ok: false,
        reason: "SYMBOL_SWITCH_BLOCKED"
      };
    }

    if (S.autoSwitch.busy) {
      return {
        ok: false,
        reason: "SWITCH_BUSY"
      };
    }

    const gap =
      now() -
      fin(
        S.autoSwitch.lastSwitchAt,
        0
      );

    const minGap = Math.max(
      0,
      fin(
        AUTO_CONFIG.minSwitchGapMs,
        120000
      )
    );

    if (
      S.autoSwitch.lastSwitchAt &&
      gap < minGap
    ) {
      return {
        ok: false,
        reason: "SWITCH_TOO_SOON",
        waitMs: minGap - gap
      };
    }

    const hourAgo =
      now() - 60 * 60 * 1000;

    S.autoSwitch.switchHistory =
      (
        S.autoSwitch.switchHistory ||
        []
      ).filter(function (time) {
        return time > hourAgo;
      });

    const maxPerHour = Math.max(
      1,
      fin(
        AUTO_CONFIG.maxSwitchesPerHour,
        4
      )
    );

    if (
      S.autoSwitch.switchHistory.length >=
      maxPerHour
    ) {
      return {
        ok: false,
        reason: "SYMBOL_SWITCH_LIMIT"
      };
    }

    return {
      ok: true
    };
  }

  function requestSwitch(forced) {
    if (!S.autoSwitchSymbol) {
      return;
    }

    const gate = canSwitchNow();

    if (!gate.ok) {
      S.autoSwitch.lastReason =
        "تعویض ممکن نیست: " +
        errorText(gate.reason);

      return;
    }

    const minSeconds = Math.max(
      10,
      fin(
        S.autoSwitchMinSeconds,
        fin(
          AUTO_CONFIG.minSecondsPerSymbol,
          90
        )
      )
    );

    const ageMs =
      now() -
      fin(
        S.autoSwitch.currentSymbolSince,
        now()
      );

    if (
      !forced &&
      ageMs < minSeconds * 1000
    ) {
      S.autoSwitch.lastReason =
        "در انتظار حداقل زمان ماندن روی نماد (" +
        Math.max(
          0,
          Math.round(
            minSeconds -
            ageMs / 1000
          )
        ) +
        " ثانیه)";

      return;
    }

    S.autoSwitch.busy = true;

    S.autoSwitch.lastReason =
      forced
        ? "درخواست تعویض فوری نماد"
        : "درخواست تعویض نماد";

    const payload = {
      minPayout: Math.max(
        fin(
          S.autoSwitchMinPayout,
          75
        ),
        fin(
          QUALITY.minPayoutForSwitch,
          75
        )
      ),

      exclude: normalizeSymbol(
        S.symbol
      ),

      blacklist: Object.keys(
        S.autoSwitch.blacklist || {}
      ).filter(function (key) {
        return (
          fin(
            S.autoSwitch.blacklist[key],
            0
          ) > now()
        );
      }),

      preferStats: buildSymbolPreference()
    };

    window.postMessage(
      {
        __aspSwitch: true,
        action: "SWITCH_SYMBOL",
        payload
      },
      "*"
    );

    S.autoSwitch.switchHistory =
      S.autoSwitch.switchHistory ||
      [];

    S.autoSwitch.switchHistory.push(
      now()
    );

    S.autoSwitch.lastSwitchAt =
      now();

    setTimeout(function () {
      S.autoSwitch.busy = false;
    }, 8000);
  }

  function buildSymbolPreference() {
    const preference = {};

    Object.keys(
      S.symbolStats
    ).forEach(function (key) {
      const stats =
        S.symbolStats[key];

      const winRate =
        symbolRecentWinRate(stats);

      preference[key] = {
        winRate:
          winRate === null
            ? null
            : Math.round(winRate),

        trades:
          fin(stats.wins, 0) +
          fin(stats.losses, 0),

        blacklisted:
          fin(
            stats.blacklistUntil,
            0
          ) > now()
      };
    });

    return preference;
  }

  function evaluateSwitch(analysis) {
    if (
      !S.autoSwitchSymbol ||
      !analysis
    ) {
      return;
    }

    if (
      analysis.status === "waiting" ||
      analysis.warmup === true ||
      !S.autoSwitch.ready
    ) {
      S.autoSwitch.lastReason =
        "در حال تکمیل کندل‌ها (" +
        closedCount(S.candles) +
        " از " +
        needCount() +
        ")";

      return;
    }

    if (analysis.status === "signal") {
      S.lastValidSignalAt = now();

      resetSwitchCounters(
        "نماد فعلی سیگنال معتبر دارد"
      );

      return;
    }

    const code = String(
      analysis.blockCode ||
      analysis.reasonCode ||
      ""
    ).toUpperCase();

    const stagnantCodes = [
      "LOW_VOLATILITY",
      "SQUEEZE_WAIT",
      "RANGE_MIDDLE",
      "LOW_AGREEMENT",
      "LOW_SCORE",
      "MODULE_CONFLICT",
      "BAD_SIGNAL_QUALITY",
      "CHOP",
      "NOISE",
      "DATA_QUALITY"
    ];

    const hardRejectCodes = [
      "LOW_VOLATILITY",
      "HIGH_VOLATILITY",
      "BAD_SIGNAL_QUALITY",
      "MODULE_CONFLICT",
      "DATA_QUALITY"
    ];

    const badQuality =
      isBadQuality(analysis) ||
      (
        analysis.quality &&
        analysis.quality.ok === false
      );

    const isStagnant =
      stagnantCodes.includes(code) ||
      badQuality;

    const isHardReject =
      hardRejectCodes.includes(code) ||
      badQuality;

    // صبر منطقی فقط وقتی مجاز است که بازار راکد نباشد
    if (
      patienceCode(code) &&
      !isStagnant
    ) {
      S.autoSwitch.lastReason =
        analysis.reason ||
        "در انتظار تأیید بازار";

      resetStagnation();

      return;
    }

    if (
      rejectCode(code) ||
      isHardReject ||
      isStagnant
    ) {
      S.autoSwitch.rejectStreak +=
        isHardReject ? 2 : 1;

      setStagnation(code);
    } else {
      S.autoSwitch.rejectStreak =
        Math.max(
          0,
          S.autoSwitch.rejectStreak - 1
        );

      resetStagnation();
    }

    if (badQuality) {
      S.autoSwitch.badCandles += 2;
    } else if (isStagnant) {
      S.autoSwitch.badCandles += 1;
    } else {
      S.autoSwitch.badCandles =
        Math.max(
          0,
          S.autoSwitch.badCandles - 1
        );
    }

    const symbolAgeMs =
      now() -
      fin(
        S.autoSwitch.currentSymbolSince,
        now()
      );

    const noSignalReference =
      S.lastValidSignalAt ||
      S.autoSwitch.currentSymbolSince ||
      now();

    const noSignalTooLong =
      now() - noSignalReference >
      QUALITY.noSignalSwitchMinutes *
      60 *
      1000;

    const lowVolTooLong =
      code === "LOW_VOLATILITY" &&
      symbolAgeMs >
        Math.max(
          3,
          fin(
            AUTO_CONFIG.lowVolSwitchMinutes,
            5
          )
        ) *
        60 *
        1000;

    const squeezeTooLong =
      code === "SQUEEZE_WAIT" &&
      symbolAgeMs >
        Math.max(
          3,
          fin(
            AUTO_CONFIG.squeezeSwitchMinutes,
            7
          )
        ) *
        60 *
        1000;

    const maxRejects = Math.max(
      1,
      fin(
        S.autoSwitchRejects,
        fin(
          AUTO_CONFIG.maxRejectsBeforeSwitch,
          8
        )
      )
    );

    const maxBad = Math.max(
      1,
      fin(
        AUTO_CONFIG.maxBadCandles,
        10
      )
    );

    const reasonParts = [];

    reasonParts.push(
      "رد " +
      S.autoSwitch.rejectStreak +
      "/" +
      maxRejects
    );

    reasonParts.push(
      "کیفیت ضعیف " +
      S.autoSwitch.badCandles +
      "/" +
      maxBad
    );

    reasonParts.push(
      analysis.reason ||
      errorText(code)
    );

    S.autoSwitch.lastReason =
      reasonParts.join(" · ");

    if (
      S.autoSwitch.rejectStreak >=
        maxRejects ||
      S.autoSwitch.badCandles >=
        maxBad ||
      noSignalTooLong ||
      lowVolTooLong ||
      squeezeTooLong
    ) {
      let why = "بازار این نماد مناسب نیست";

      if (noSignalTooLong) {
        why =
          "مدت طولانی سیگنال معتبری نیامد";
      } else if (lowVolTooLong) {
        why =
          "بازار کم‌نوسان و راکد ماند";
      } else if (squeezeTooLong) {
        why =
          "فشردگی بازار بیش از حد طول کشید";
      } else if (
        S.autoSwitch.badCandles >=
        maxBad
      ) {
        why =
          "کیفیت داده این نماد پایین است";
      }

      S.autoSwitch.lastReason =
        why + "؛ درخواست تعویض نماد";

      requestSwitch(false);
    }
  }

  // ==================================================
  // دریافت تحلیل و اجرای معامله
  // ==================================================

  function executeTrade(signal, sizing) {
    const requestedSymbol =
      normalizeSymbol(
        signal.symbol
      );

    const currentSymbol =
      normalizeSymbol(
        S.symbol
      );

    // روی نماد اشتباه معامله باز نشود
    if (
      requestedSymbol &&
      currentSymbol &&
      requestedSymbol !== currentSymbol
    ) {
      S.lastTradeResult = {
        ok: false,
        reason:
          "MARKET_CHANGED_DURING_OPEN_SIGNAL",
        fa: errorText(
          "MARKET_CHANGED_DURING_OPEN_SIGNAL"
        ),
        at: now()
      };

      S.activeSignal = null;
      render();

      return;
    }

    const requestId =
      "trade_" +
      now() +
      "_" +
      Math.random()
        .toString(36)
        .slice(2, 8);

    signal.requestId = requestId;

    function handler(event) {
      if (
        event.source !== window ||
        !event.data ||
        event.data.__aspTradeResult !== true ||
        event.data.requestId !== requestId
      ) {
        return;
      }

      window.removeEventListener(
        "message",
        handler
      );

      const response =
        event.data.result || {};

      const confirmed =
        response.ok === true &&
        response.confirmationPending !== true;

      if (confirmed) {
        // بوق تأیید واقعی بازشدن معامله
        beep(signal.dir, "CONFIRMED");

        signal.tradeSent = true;
        signal.confirmedBy =
          response.confirmedBy ||
          "site";

        signal.entry = fin(
          response.entryPrice,
          signal.entry
        );

        signal.expirySec = fin(
          response.expirySec,
          signal.expirySec
        );

        S.lastTradeResult = {
          ok: true,
          amount: signal.tradeAmount,
          requestedAmount:
            sizing.amount,
          expirySec:
            signal.expirySec,
          confirmedBy:
            signal.confirmedBy,
          sizingMode:
            signal.sizingMode,
          confidence:
            signal.confidence,
          gate: signal.gate,
          martinStep:
            S.martinStep,
          symbol: signal.symbol,
          at: now()
        };
      } else {
        // معامله تأیید نشد: نه آمار، نه مارتینگل
        signal.tradeSent = false;

        const reason =
          response.reason ||
          (
            response.confirmationPending
              ? "TRADE_NOT_CONFIRMED"
              : "TRADE_NOT_CONFIRMED"
          );

        S.lastTradeResult = {
          ok: false,
          reason,
          fa: errorText(reason),
          symbol: signal.symbol,
          at: now()
        };

        beep("NEUTRAL", "ERROR");

        // سیگنال تأییدنشده نباید به‌عنوان معامله باز بماند
        if (
          S.activeSignal === signal
        ) {
          S.activeSignal = null;
        }
      }

      render();
    }

    window.addEventListener(
      "message",
      handler
    );

    setTimeout(function () {
      window.removeEventListener(
        "message",
        handler
      );
    }, fin(
      (CONFIG.pocketOption || {})
        .confirmationTimeoutMs,
      4500
    ) + 2000);

    window.postMessage(
      {
        __aspTrade: true,
        requestId,
        payload: {
          direction: signal.dir,
          amount: sizing.amount,
          expirySec: signal.expirySec,
          symbol: signal.symbol
        }
      },
      "*"
    );
  }

  function openSignal(signal, gate, sizing) {
    const marketCandle =
      lastMarket(S.candles);

    const entry = fin(
      marketCandle &&
      marketCandle.close,
      fin(signal.price, 0)
    );

    S.activeSignal = {
      dir: signal.dir,
      setup: signal.setup,
      regime: signal.regime,
      entry,
      price: entry,
      symbol: S.symbol,
      tfSeconds: S.tfSeconds,
      expirySec: Math.max(
        5,
        fin(signal.expirySec, 60)
      ),
      confidence: gate.confidence,
      score: gate.score,
      agree: gate.agree,
      gate: "auto",
      sizingMode: sizing.mode,
      tradeAmount: sizing.amount,
      status: "OPEN",
      tradeSent: false,
      confirmedBy: null,
      ts: now(),
      reasons: signal.reasons || []
    };

    S.lastSizing = sizing;
    S.lastSignalTime = now();

    // بوق هنگام صدور سیگنال اتوترید
    beep(signal.dir, "SIGNAL");

    executeTrade(
      S.activeSignal,
      sizing
    );

    render();
  }

  function handleAnalysis(analysis) {
    S.lastAnalysis = analysis;

    if (
      analysis &&
      analysis.symbol
    ) {
      const incoming =
        normalizeSymbol(
          analysis.symbol
        );

      if (
        incoming &&
        incoming !==
          normalizeSymbol(S.symbol)
      ) {
        S.symbol = analysis.symbol;

        beginWarmup(
          "نماد عوض شد؛ در حال جمع‌آوری داده جدید",
          false
        );
      }
    }

    if (
      analysis &&
      fin(analysis.tfSeconds, 0) > 0
    ) {
      S.tfSeconds =
        analysis.tfSeconds;
    }

    if (
      analysis &&
      Array.isArray(analysis.candles)
    ) {
      S.candles = analysis.candles;
    }

    if (
      analysis &&
      analysis.status === "signal"
    ) {
      const marketTime = candleTime(
        lastMarket(S.candles)
      );

      if (
        marketTime !==
        S.lastAnalyzedCandle
      ) {
        S.lastAnalyzedCandle =
          marketTime;
      }

      S.lastValidSignalAt = now();

      const stats =
        getSymbolStats(S.symbol);

      stats.lastSignalAt = now();

      // بوق هشدار سیگنال حتی وقتی اتوترید خاموش است
      if (!S.autoTrade) {
        beep(analysis.dir, "SIGNAL");
      }

      if (
        S.autoTrade &&
        !S.activeSignal &&
        updateReadiness()
      ) {
        const gate =
          canAutoTrade(analysis);

        if (gate.ok) {
          const sizing =
            calculateAmount(analysis);

          const enriched =
            Object.assign(
              {},
              analysis,
              {
                tradeAmount:
                  sizing.amount,
                sizingMode:
                  sizing.mode,
                confidence:
                  gate.confidence
              }
            );

          openSignal(
            enriched,
            gate,
            sizing
          );
        } else {
          S.lastTradeResult = {
            ok: false,
            reason: gate.reason,
            fa: errorText(gate.reason),
            at: now()
          };
        }
      }
    }

    evaluateSwitch(analysis);

    render();
  }

  // ==================================================
  // دریافت کندل‌ها از bridge
  // ==================================================

  function onBridgeData(data) {
    if (
      !data ||
      typeof data !== "object"
    ) {
      return;
    }

    if (
      Array.isArray(data.candles)
    ) {
      const previousCount =
        closedCount(S.candles);

      S.candles = data.candles;

      if (
        fin(data.tfSeconds, 0) > 0
      ) {
        S.tfSeconds =
          data.tfSeconds;
      }

      if (data.symbol) {
        const incoming =
          normalizeSymbol(
            data.symbol
          );

        if (
          incoming &&
          incoming !==
            normalizeSymbol(S.symbol)
        ) {
          S.symbol = data.symbol;

          beginWarmup(
            "نماد عوض شد؛ گرم‌کردن مجدد",
            false
          );
        }
      }

      const newCount =
        closedCount(S.candles);

      if (newCount > previousCount) {
        S.autoSwitch.warmupClosedCandles +=
          newCount - previousCount;
      }

      updateReadiness();

      const marketCandle =
        lastMarket(S.candles);

      if (
        marketCandle &&
        S.activeSignal
      ) {
        S.activeSignal.price = fin(
          marketCandle.close,
          S.activeSignal.price
        );

        checkExpiry(marketCandle);
      }
    }

    if (data.analysis) {
      handleAnalysis(
        Object.assign(
          {},
          data.analysis,
          {
            symbol:
              data.symbol ||
              S.symbol,
            tfSeconds: fin(
              data.tfSeconds,
              S.tfSeconds
            ),
            candles:
              Array.isArray(
                data.candles
              )
                ? data.candles
                : S.candles
          }
        )
      );
    } else {
      render();
    }
  }

  window.addEventListener(
    "message",
    function (event) {
      if (
        event.source !== window ||
        !event.data
      ) {
        return;
      }

      if (
        event.data.__aspBridge === true
      ) {
        onBridgeData(event.data.data);
      }

      if (
        event.data.__aspSwitchResult === true
      ) {
        const result =
          event.data.result || {};

        S.autoSwitch.busy = false;
        S.autoSwitch.lastResult =
          result;

        if (result.ok) {
          S.autoSwitch.lastReason =
            "نماد به " +
            (
              result.symbol ||
              "نماد جدید"
            ) +
            " تغییر کرد";

          S.symbol =
            result.symbol ||
            S.symbol;

          beginWarmup(
            "نماد عوض شد؛ گرم‌کردن مجدد",
            false
          );
        } else {
          S.autoSwitch.lastReason =
            "تعویض نماد ناموفق: " +
            errorText(
              result.reason ||
              "SYMBOL_SWITCH_FAILED"
            );

          // اگر دلیل، نبودن نماد مناسب بود، چند دقیقه صبر کن
          if (
            result.reason ===
              "NO_ELIGIBLE_SYMBOL" ||
            result.reason ===
              "SYMBOL_LIST_NOT_FOUND"
          ) {
            S.autoSwitch.lastSwitchAt =
              now();
          }
        }

        render();
      }
    }
  );

  // ==================================================
  // تنظیمات از storage و popup
  // ==================================================

  function applySettings(values) {
    if (!values) {
      return;
    }

    if ("enabled" in values) {
      S.enabled = !!values.enabled;
    }

    if ("autoTrade" in values) {
      S.autoTrade = !!values.autoTrade;

      if (S.autoTrade) {
        S.dailyStopTriggered = false;
      }
    }

    if ("tradeAmount" in values) {
      S.tradeAmount = Math.max(
        1,
        fin(values.tradeAmount, 1)
      );
    }

    if ("sizingEnabled" in values) {
      S.sizingEnabled =
        !!values.sizingEnabled;
    }

    if ("sizeBalance" in values) {
      S.sizeBalance = Math.max(
        1,
        fin(
          values.sizeBalance,
          1000
        )
      );

      if (
        S.sessionStartBalance === null
      ) {
        S.sessionStartBalance =
          S.sizeBalance;
      }
    }

    if ("sizeMin" in values) {
      S.sizeMin = Math.max(
        1,
        fin(values.sizeMin, 1)
      );
    }

    if ("sizeMax" in values) {
      S.sizeMax = Math.max(
        S.sizeMin,
        fin(
          values.sizeMax,
          S.sizeMin
        )
      );
    }

    if ("sizeRisk" in values) {
      S.sizeRisk = clamp(
        fin(values.sizeRisk, 10),
        0.01,
        100
      );
    }

    if ("martinEnabled" in values) {
      const next =
        !!values.martinEnabled;

      if (
        S.martinEnabled &&
        !next
      ) {
        resetMartin(
          "MARTINGALE_TURNED_OFF"
        );
      }

      S.martinEnabled = next;
    }

    if ("martinMultiplier" in values) {
      S.martinMultiplier = Math.max(
        1.01,
        fin(
          values.martinMultiplier,
          2
        )
      );
    }

    if ("martinMaxSteps" in values) {
      S.martinMaxSteps = Math.max(
        1,
        Math.round(
          fin(
            values.martinMaxSteps,
            3
          )
        )
      );
    }

    if ("autoSwitchSymbol" in values) {
      S.autoSwitchSymbol =
        !!values.autoSwitchSymbol;
    }

    if ("autoSwitchMinPayout" in values) {
      S.autoSwitchMinPayout = Math.max(
        50,
        fin(
          values.autoSwitchMinPayout,
          75
        )
      );
    }

    if ("autoSwitchMinSeconds" in values) {
      S.autoSwitchMinSeconds = Math.max(
        10,
        fin(
          values.autoSwitchMinSeconds,
          90
        )
      );
    }

    if ("autoSwitchRejects" in values) {
      S.autoSwitchRejects = Math.max(
        1,
        Math.round(
          fin(
            values.autoSwitchRejects,
            8
          )
        )
      );
    }

    // بازگردانی وضعیت مارتینگل ذخیره‌شده
    if ("martinStep" in values) {
      S.martinStep = Math.max(
        0,
        fin(values.martinStep, 0)
      );
    }

    if ("martinCurrentAmount" in values) {
      S.martinCurrentAmount =
        values.martinCurrentAmount ===
        null
          ? null
          : fin(
              values.martinCurrentAmount,
              null
            );
    }

    if ("martinBaseAmount" in values) {
      S.martinBaseAmount =
        values.martinBaseAmount ===
        null
          ? null
          : fin(
              values.martinBaseAmount,
              null
            );
    }

    if ("symbolStats" in values &&
      values.symbolStats &&
      typeof values.symbolStats ===
        "object"
    ) {
      S.symbolStats =
        values.symbolStats;
    }

    if ("sessionPnL" in values) {
      S.sessionPnL = fin(
        values.sessionPnL,
        0
      );
    }

    if ("dailyStopTriggered" in values) {
      S.dailyStopTriggered =
        !!values.dailyStopTriggered;
    }

    if ("pauseUntil" in values) {
      S.pauseUntil = fin(
        values.pauseUntil,
        0
      );
    }

    if ("pauseReason" in values) {
      S.pauseReason =
        values.pauseReason || "";
    }

    render();
  }

  try {
    chrome.storage.local.get(
      null,
      function (values) {
        applySettings(values);
      }
    );

    chrome.storage.onChanged.addListener(
      function (changes, area) {
        if (area !== "local") {
          return;
        }

        const update = {};

        Object.keys(changes).forEach(
          function (key) {
            update[key] =
              changes[key].newValue;
          }
        );

        applySettings(update);
      }
    );
  } catch (error) {
    console.warn(
      "[SabzSignal] storage listener failed:",
      error
    );
  }

  // ==================================================
  // فرمان‌های popup
  // ==================================================

  try {
    chrome.runtime.onMessage.addListener(
      function (message) {
        if (
          !message ||
          !message.type
        ) {
          return;
        }

        if (
          message.type ===
          "ASP_RESET_STATS"
        ) {
          S.wins = 0;
          S.losses = 0;
          S.draws = 0;
          S.lossStreak = 0;
          S.winStreak = 0;
          S.sessionPnL = 0;
          S.dailyStopTriggered = false;
          S.pauseUntil = 0;
          S.pauseReason = "";
          S.symbolStats = {};
          S.autoSwitch.blacklist = {};

          save({
            aspWins: 0,
            aspLosses: 0,
            aspDraws: 0,
            lossStreak: 0,
            winStreak: 0,
            sessionPnL: 0,
            dailyStopTriggered: false,
            pauseUntil: 0,
            pauseReason: "",
            symbolStats: {},
            autoSwitchBlacklist: {}
          });

          render();
        }

        if (
          message.type ===
          "ASP_RESET_MARTIN"
        ) {
          resetMartin("MANUAL_RESET");
          render();
        }

        if (
          message.type ===
          "ASP_CLEAR_PAUSE"
        ) {
          S.pauseUntil = 0;
          S.pauseReason = "";
          S.dailyStopTriggered = false;

          save({
            pauseUntil: 0,
            pauseReason: "",
            dailyStopTriggered: false
          });

          S.autoSwitch.lastReason =
            "توقف به‌صورت دستی برداشته شد";

          render();
        }

        if (
          message.type ===
          "ASP_SWITCH_SYMBOL_NOW"
        ) {
          requestSwitch(true);
        }
      }
    );
  } catch (error) {}

  // ==================================================
  // حلقه اصلی
  // ==================================================

  setInterval(function () {
    if (
      S.autoTrade &&
      S.autoSwitchSymbol &&
      !S.activeSignal &&
      S.autoSwitch.ready
    ) {
      const reference =
        S.lastValidSignalAt ||
        S.autoSwitch.currentSymbolSince ||
        now();

      if (
        now() - reference >
        QUALITY.noSignalSwitchMinutes *
        60 *
        1000
      ) {
        S.autoSwitch.lastReason =
          "مدت طولانی سیگنال معتبری نیامد؛ درخواست تعویض نماد";

        requestSwitch(false);
      }
    }

    if (
      S.pauseUntil &&
      now() >= S.pauseUntil &&
      !S.dailyStopTriggered
    ) {
      S.pauseUntil = 0;
      S.pauseReason = "";
    }

    render();
  }, 1000);

  render();

  console.log(
    "[SabzSignal] inject v2.7.2 strategy-audio-switch-fix loaded"
  );
})();