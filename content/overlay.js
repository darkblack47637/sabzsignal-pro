// پنل روی صفحه SabzSignal Pro v2.7.2 | sabztraders
// نمایش کامل ماژول‌ها، استراتژی، انقضا، توقف‌ها، آمار و تعویض نماد
(function () {
  "use strict";

  if (window.__SABZSIGNAL_OVERLAY_272__) {
    return;
  }

  window.__SABZSIGNAL_OVERLAY_272__ = true;

  const MODULE_FA = {
    levels: "سطوح S/R",
    channel: "کانال",
    ichimoku: "ایچیموکو",
    ma: "میانگین‌ها",
    fibo: "فیبوناچی",
    osc: "RSI / استوک",
    momentum: "MACD / مومنتوم",
    candle: "الگوی کندل"
  };

  const MODULE_ORDER = [
    "levels",
    "channel",
    "ichimoku",
    "ma",
    "fibo",
    "osc",
    "momentum",
    "candle"
  ];

  const SETUP_FA = {
    TREND: "ادامه روند",
    MOMENTUM_CONTINUATION: "ادامه مومنتوم",
    PULLBACK: "پولبک روندی",
    TREND_PULLBACK: "پولبک روندی",
    BREAKOUT: "شکست سطح",
    BREAKOUT_RETEST: "شکست و پولبک",
    LEVEL_REACTION: "واکنش به حمایت/مقاومت",
    LEVEL_REJECTION: "رد قیمت از سطح",
    RSI_MACD_REVERSAL: "برگشت RSI و MACD",
    FIBO_PULLBACK: "پولبک فیبوناچی",
    ICHIMOKU_BREAK: "شکست ایچیموکو",
    RANGE_EDGE_REVERSAL: "برگشت از لبه رنج",
    RANGE_REVERSAL: "برگشت در بازار رنج",
    SUPPORT_REACTION: "واکنش به حمایت",
    RESISTANCE_REACTION: "واکنش به مقاومت",
    TREND_CONTINUATION: "ادامه روند",
    COUNTER_TREND: "خلاف روند",
    NONE: "بدون استراتژی"
  };

  const REGIME_FA = {
    trend: "رونددار",
    trending: "رونددار",
    emerging: "روند در حال شکل‌گیری",
    range: "رنج",
    ranging: "رنج",
    squeeze: "فشردگی",
    breakout: "شکست",
    pullback: "پولبک",
    chop: "نامنظم",
    noise: "پرنویز",
    low_volatility: "کم‌نوسان",
    high_volatility: "پرنوسان",
    neutral: "خنثی"
  };

  const BLOCK_FA = {
    LOW_VOLATILITY: "نوسان بازار کافی نیست",
    HIGH_VOLATILITY: "نوسان بیش از حد است",
    LOW_AGREEMENT: "تعداد ماژول‌های موافق کافی نیست",
    LOW_SCORE: "امتیاز سیگنال کافی نیست",
    MODULE_CONFLICT: "ماژول‌ها با یکدیگر تعارض دارند",
    RANGE_MIDDLE: "قیمت در میانه بازار رنج قرار دارد",
    TREND_INTO_RESISTANCE: "مسیر خرید به مقاومت نزدیک است",
    TREND_INTO_SUPPORT: "مسیر فروش به حمایت نزدیک است",
    SQUEEZE_WAIT: "بازار در فشردگی است",
    BAD_SIGNAL_QUALITY: "کیفیت سیگنال کافی نیست",
    DATA_QUALITY: "کیفیت داده کافی نیست",
    CHOP: "حرکت بازار نامنظم است",
    NOISE: "نویز بازار زیاد است",
    BREAKOUT_PENDING: "شکست هنوز تأیید نشده است",
    BREAKDOWN_PENDING: "شکست نزولی هنوز تأیید نشده است",
    AT_RESISTANCE_WAIT: "قیمت روی مقاومت است؛ منتظر تأیید",
    AT_SUPPORT_WAIT: "قیمت روی حمایت است؛ منتظر تأیید",
    GENERAL_COOLDOWN: "فاصله ایمنی بین سیگنال‌ها",
    SAME_DIRECTION_COOLDOWN: "فاصله سیگنال هم‌جهت کامل نشده است",
    OPPOSITE_DIRECTION_COOLDOWN: "تغییر جهت هنوز مجاز نیست",
    OPPOSITE_SIGNAL_SAME_PRICE_ZONE: "سیگنال مخالف در همان محدوده قیمت رد شد",
    NO_SIGNAL_TOO_LONG: "مدت زیادی سیگنال معتبر صادر نشده است",
    LOW_PAYOUT: "پرداخت نماد کمتر از حد مجاز است"
  };

  let box = null;
  let body = null;
  let versionLabel = null;
  let bigBox = null;
  let bigTimer = null;
  let resultTimer = null;
  let minimized = false;

  let dragging = false;
  let dragX = 0;
  let dragY = 0;

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function fin(value, fallback) {
    const number = Number(value);

    if (Number.isFinite(number)) {
      return number;
    }

    return fallback !== undefined
      ? fallback
      : 0;
  }

  function clamp(value, minimum, maximum) {
    return Math.max(
      minimum,
      Math.min(maximum, value)
    );
  }

  function fmt(value, digits) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
      return "—";
    }

    if (Math.abs(number) >= 100) {
      return number.toFixed(
        digits !== undefined ? digits : 2
      );
    }

    if (Math.abs(number) >= 1) {
      return number.toFixed(
        digits !== undefined ? digits : 5
      );
    }

    return number.toPrecision(6);
  }

  function fmtMoney(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
      return "—";
    }

    return number.toFixed(2);
  }

  function pct(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
      return "—";
    }

    const percent =
      Math.abs(number) <= 1
        ? number * 100
        : number;

    return percent.toFixed(4) + "٪";
  }

  function duration(seconds) {
    const value = Math.max(
      0,
      Math.round(fin(seconds, 0))
    );

    if (value <= 0) {
      return "—";
    }

    if (value < 60) {
      return value + " ثانیه";
    }

    if (value % 3600 === 0) {
      return value / 3600 + " ساعت";
    }

    if (value % 60 === 0) {
      return value / 60 + " دقیقه";
    }

    return (
      Math.floor(value / 60) +
      " دقیقه و " +
      value % 60 +
      " ثانیه"
    );
  }

  function remainingDuration(timestamp) {
    const remaining = Math.max(
      0,
      Math.ceil(
        (
          fin(timestamp, 0) -
          Date.now()
        ) / 1000
      )
    );

    return remaining > 0
      ? duration(remaining)
      : "پایان‌یافته";
  }

  function dirFa(direction) {
    const dir = normalizeDirection(direction);

    if (dir === "BUY") {
      return "خرید / CALL";
    }

    if (dir === "PUT") {
      return "فروش / PUT";
    }

    return "خنثی";
  }

  function dirShort(direction) {
    const dir = normalizeDirection(direction);

    if (dir === "BUY") {
      return "CALL";
    }

    if (dir === "PUT") {
      return "PUT";
    }

    return "—";
  }

  function normalizeDirection(direction) {
    if (
      direction === 1 ||
      direction === "1"
    ) {
      return "BUY";
    }

    if (
      direction === -1 ||
      direction === "-1"
    ) {
      return "PUT";
    }

    const value = String(
      direction ?? ""
    )
      .trim()
      .toUpperCase();

    if (
      value === "BUY" ||
      value === "CALL" ||
      value === "UP" ||
      value === "LONG" ||
      value === "BULL" ||
      value === "BULLISH"
    ) {
      return "BUY";
    }

    if (
      value === "PUT" ||
      value === "SELL" ||
      value === "DOWN" ||
      value === "SHORT" ||
      value === "BEAR" ||
      value === "BEARISH"
    ) {
      return "PUT";
    }

    return "NONE";
  }

  function dirColor(direction) {
    const dir = normalizeDirection(direction);

    if (dir === "BUY") {
      return "#17c784";
    }

    if (dir === "PUT") {
      return "#ef5466";
    }

    return "#8c9bad";
  }

  function statusColor(status) {
    const value = String(
      status || ""
    ).toUpperCase();

    if (value === "OPEN") {
      return "#4d9cff";
    }

    if (
      value === "WIN" ||
      value === "TARGET"
    ) {
      return "#17c784";
    }

    if (
      value === "LOSS" ||
      value === "STOP"
    ) {
      return "#ef5466";
    }

    if (value === "DRAW") {
      return "#f4b942";
    }

    return "#8c9bad";
  }

  function statusFa(status) {
    const value = String(
      status || ""
    ).toUpperCase();

    if (value === "OPEN") {
      return "باز";
    }

    if (
      value === "WIN" ||
      value === "TARGET"
    ) {
      return "برد";
    }

    if (
      value === "LOSS" ||
      value === "STOP"
    ) {
      return "باخت";
    }

    if (value === "DRAW") {
      return "مساوی";
    }

    if (value === "ABORTED") {
      return "لغو شد";
    }

    return "—";
  }

  function setupFa(setup) {
    const key = String(
      setup || "NONE"
    ).toUpperCase();

    return SETUP_FA[key] || key || "—";
  }

  function regimeFa(analysis) {
    if (!analysis) {
      return "—";
    }

    if (analysis.regimeFa) {
      return String(analysis.regimeFa);
    }

    const key = String(
      analysis.regime || ""
    ).toLowerCase();

    return REGIME_FA[key] || key || "—";
  }

  function blockFa(code) {
    const key = String(
      code || ""
    ).toUpperCase();

    return BLOCK_FA[key] || key || "—";
  }

  function smallBadge(text, color) {
    return (
      "<span style='display:inline-block;padding:2px 6px;" +
      "border-radius:999px;background:" +
      color +
      "22;color:" +
      color +
      ";border:1px solid " +
      color +
      "55;font-size:10px;font-weight:800;white-space:nowrap'>" +
      escapeHtml(text) +
      "</span>"
    );
  }

  function row(label, value, color) {
    return (
      "<div style='display:flex;justify-content:space-between;" +
      "align-items:center;gap:8px;padding:5px 0;" +
      "border-bottom:1px dashed rgba(140,155,173,.16)'>" +
      "<span style='color:#8c9bad'>" +
      escapeHtml(label) +
      "</span>" +
      "<b style='color:" +
      (color || "#edf4fb") +
      ";text-align:left;direction:ltr'>" +
      value +
      "</b>" +
      "</div>"
    );
  }

  function line(label, value) {
    return (
      "<div style='display:flex;justify-content:space-between;" +
      "align-items:flex-start;gap:8px;margin:4px 0'>" +
      "<span style='color:#8c9bad;white-space:nowrap'>" +
      escapeHtml(label) +
      "</span>" +
      "<span style='color:#edf4fb;text-align:left'>" +
      value +
      "</span>" +
      "</div>"
    );
  }

  function sectionStart(title, badge) {
    return (
      "<div style='margin-top:9px;padding:9px;" +
      "border:1px solid rgba(38,54,74,.85);" +
      "border-radius:12px;background:rgba(18,27,39,.65)'>" +
      "<div style='display:flex;justify-content:space-between;" +
      "align-items:center;gap:6px;margin-bottom:6px'>" +
      "<b style='color:#c9d7e7'>" +
      escapeHtml(title) +
      "</b>" +
      (badge || "") +
      "</div>"
    );
  }

  function ensure() {
    if (
      box &&
      document.body &&
      document.body.contains(box)
    ) {
      return;
    }

    if (!document.body) {
      return;
    }

    box = document.createElement("div");
    box.id = "sabzsignal-box";

    box.style.cssText = [
      "position:fixed",
      "top:82px",
      "right:16px",
      "z-index:2147483647",
      "width:326px",
      "font-family:system-ui,Tahoma,Arial,sans-serif",
      "direction:rtl",
      "color:#edf4fb",
      "background:#0b1119",
      "border:1px solid #26364a",
      "border-radius:14px",
      "box-shadow:0 14px 45px rgba(0,0,0,.65)",
      "overflow:hidden",
      "user-select:none",
      "font-size:12px"
    ].join(";");

    const header =
      document.createElement("div");

    header.style.cssText = [
      "display:flex",
      "align-items:center",
      "justify-content:space-between",
      "gap:8px",
      "padding:10px 12px",
      "background:linear-gradient(135deg,#122033,#172332)",
      "border-bottom:1px solid #26364a",
      "cursor:grab"
    ].join(";");

    header.innerHTML =
      "<div style='display:flex;align-items:center;gap:8px'>" +
      "<div style='display:grid;place-items:center;width:28px;height:28px;" +
      "border-radius:9px;background:#17c784;color:#04140e;font-weight:900'>س</div>" +
      "<div>" +
      "<div style='font-weight:900;font-size:13px'>SabzSignal Pro</div>" +
      "<div id='sabzsignal-version' style='color:#8c9bad;font-size:9px'>" +
      "v2.7.2 · sabztraders</div>" +
      "</div>" +
      "</div>" +
      "<button id='sabzsignal-min' type='button' " +
      "style='width:26px;height:24px;border:1px solid #26364a;" +
      "background:#101a26;color:#8c9bad;border-radius:7px;cursor:pointer'>−</button>";

    body = document.createElement("div");
    body.id = "sabzsignal-body";

    body.style.cssText = [
      "padding:10px 12px",
      "max-height:76vh",
      "overflow-y:auto",
      "background:radial-gradient(circle at top right,rgba(23,199,132,.08),transparent 34%),#0b1119",
      "scrollbar-width:thin",
      "scrollbar-color:#26364a #0b1119"
    ].join(";");

    box.appendChild(header);
    box.appendChild(body);
    document.body.appendChild(box);

    versionLabel =
      header.querySelector(
        "#sabzsignal-version"
      );

    try {
      const savedX =
        localStorage.getItem(
          "sabzsignalPosX"
        );

      const savedY =
        localStorage.getItem(
          "sabzsignalPosY"
        );

      if (
        savedX !== null &&
        savedY !== null
      ) {
        box.style.left =
          savedX + "px";

        box.style.top =
          savedY + "px";

        box.style.right = "auto";
      }
    } catch (error) {}

    header.addEventListener(
      "mousedown",
      function (event) {
        if (
          event.target &&
          event.target.id ===
            "sabzsignal-min"
        ) {
          return;
        }

        dragging = true;
        header.style.cursor = "grabbing";

        const rect =
          box.getBoundingClientRect();

        dragX =
          event.clientX - rect.left;

        dragY =
          event.clientY - rect.top;

        event.preventDefault();
      }
    );

    document.addEventListener(
      "mousemove",
      function (event) {
        if (
          !dragging ||
          !box
        ) {
          return;
        }

        const x = Math.max(
          0,
          Math.min(
            window.innerWidth -
              box.offsetWidth,
            event.clientX - dragX
          )
        );

        const y = Math.max(
          0,
          Math.min(
            window.innerHeight -
              box.offsetHeight,
            event.clientY - dragY
          )
        );

        box.style.left = x + "px";
        box.style.top = y + "px";
        box.style.right = "auto";

        try {
          localStorage.setItem(
            "sabzsignalPosX",
            String(x)
          );

          localStorage.setItem(
            "sabzsignalPosY",
            String(y)
          );
        } catch (error) {}
      }
    );

    document.addEventListener(
      "mouseup",
      function () {
        dragging = false;
        header.style.cursor = "grab";
      }
    );

    const minButton =
      header.querySelector(
        "#sabzsignal-min"
      );

    minButton.addEventListener(
      "click",
      function () {
        minimized = !minimized;

        body.style.display =
          minimized
            ? "none"
            : "block";

        minButton.textContent =
          minimized
            ? "+"
            : "−";
      }
    );

    /*
      این رویداد برای فعال‌شدن AudioContext در inject.js کافی است.
      کاربر فقط یک‌بار روی پنل کلیک می‌کند.
    */
    box.addEventListener(
      "pointerdown",
      function () {
        box.dataset.audioTouched = "1";
      },
      true
    );
  }

  function renderWaiting(
    state,
    analysis
  ) {
    const need =
      fin(
        analysis && analysis.need,
        0
      ) ||
      (
        window.ASP_ENGINE &&
        typeof window.ASP_ENGINE.minCandles ===
          "function"
          ? window.ASP_ENGINE.minCandles()
          : 60
      );

    const have =
      fin(
        analysis && analysis.have,
        0
      ) ||
      Math.max(
        0,
        Array.isArray(state.candles)
          ? state.candles.length - 1
          : 0
      );

    const percent = need
      ? Math.min(
          100,
          Math.round(
            have * 100 / need
          )
        )
      : 0;

    return (
      "<div style='padding:10px;border:1px solid rgba(77,156,255,.25);" +
      "background:rgba(77,156,255,.08);border-radius:12px;margin-bottom:9px'>" +
      "<div style='display:flex;justify-content:space-between;" +
      "align-items:center;margin-bottom:7px'>" +
      "<b style='color:#4d9cff'>در حال تکمیل کندل‌ها</b>" +
      "<span style='direction:ltr;color:#edf4fb;font-weight:900'>" +
      have +
      " / " +
      need +
      "</span>" +
      "</div>" +
      "<div style='height:7px;border-radius:999px;background:#111b27;overflow:hidden'>" +
      "<div style='width:" +
      percent +
      "%;height:100%;background:linear-gradient(90deg,#4d9cff,#17c784);" +
      "border-radius:999px'></div>" +
      "</div>" +
      "<div style='margin-top:7px;color:#8c9bad;font-size:10px;line-height:1.7'>" +
      "تا قبل از کامل‌شدن داده، بازار رد نمی‌شود و تعویض خودکار نیز صبر می‌کند." +
      "</div>" +
      "</div>"
    );
  }

  function renderAnalysis(analysis) {
    if (!analysis) {
      return (
        "<div style='padding:10px;border:1px solid rgba(140,155,173,.2);" +
        "background:rgba(140,155,173,.06);border-radius:12px;" +
        "margin-bottom:9px;color:#8c9bad;line-height:1.7'>" +
        "هنوز داده‌ای از بازار دریافت نشده است." +
        "</div>"
      );
    }

    if (
      analysis.status === "waiting" ||
      analysis.warmup === true
    ) {
      return renderWaiting(
        window.ASP_STATE || {},
        analysis
      );
    }

    if (
      analysis.status === "signal"
    ) {
      const color =
        dirColor(analysis.dir);

      const confidence =
        analysis.confidence !==
          undefined
          ? analysis.confidence
          : analysis.confidencePct;

      const setup =
        setupFa(analysis.setup);

      let details = "";

      details += line(
        "استراتژی",
        "<b style='color:#edf4fb'>" +
        escapeHtml(setup) +
        "</b>"
      );

      details += line(
        "رژیم بازار",
        escapeHtml(regimeFa(analysis))
      );

      details += line(
        "همگرایی",
        "<span style='direction:ltr'>" +
        escapeHtml(
          analysis.agree !==
            undefined
            ? analysis.agree
            : "—"
        ) +
        " ماژول</span>"
      );

      if (
        confidence !== undefined
      ) {
        details += line(
          "اطمینان",
          "<span style='direction:ltr'>" +
          escapeHtml(confidence) +
          "٪</span>"
        );
      }

      details += line(
        "انقضای پیشنهادی",
        escapeHtml(
          duration(
            analysis.expirySec ||
            analysis.expiration ||
            analysis.expiry
          )
        )
      );

      return (
        "<div style='padding:10px;border:1px solid " +
        color +
        "66;background:" +
        color +
        "12;border-radius:12px;margin-bottom:9px'>" +
        "<div style='display:flex;justify-content:space-between;align-items:center'>" +
        "<b style='color:" +
        color +
        "'>" +
        escapeHtml(
          dirFa(analysis.dir)
        ) +
        "</b>" +
        smallBadge(
          "امتیاز " +
          fin(analysis.score, 0),
          color
        ) +
        "</div>" +
        "<div style='margin-top:7px;color:#c9d7e7;line-height:1.7'>" +
        escapeHtml(
          analysis.reason ||
          "سیگنال معتبر"
        ) +
        "</div>" +
        "<div style='margin-top:7px;padding-top:5px;border-top:1px dashed " +
        color +
        "44'>" +
        details +
        "</div>" +
        renderExpiryReason(analysis) +
        "</div>"
      );
    }

    const code = String(
      analysis.blockCode ||
      analysis.reasonCode ||
      ""
    ).toUpperCase();

    let title =
      blockFa(code) || "بدون سیگنال";

    let color = "#8c9bad";

    if (
      code === "LOW_VOLATILITY" ||
      code === "SQUEEZE_WAIT" ||
      code === "LOW_AGREEMENT" ||
      code === "LOW_SCORE"
    ) {
      color = "#f4b942";
    } else if (
      code === "HIGH_VOLATILITY" ||
      code === "BAD_SIGNAL_QUALITY" ||
      code === "DATA_QUALITY"
    ) {
      color = "#ef5466";
    } else if (
      code === "BREAKOUT_PENDING" ||
      code === "BREAKDOWN_PENDING" ||
      code === "AT_RESISTANCE_WAIT" ||
      code === "AT_SUPPORT_WAIT" ||
      code.includes("COOLDOWN")
    ) {
      color = "#4d9cff";
    }

    if (
      !code ||
      title === "—"
    ) {
      title = "بدون سیگنال";
    }

    return (
      "<div style='padding:10px;border:1px solid " +
      color +
      "44;background:" +
      color +
      "12;border-radius:12px;margin-bottom:9px'>" +
      "<div style='display:flex;justify-content:space-between;align-items:center;gap:8px'>" +
      "<b style='color:" +
      color +
      "'>" +
      escapeHtml(title) +
      "</b>" +
      "<span style='color:#8c9bad;font-size:9px;direction:ltr'>" +
      escapeHtml(code || "NONE") +
      "</span>" +
      "</div>" +
      "<div style='margin-top:7px;color:#c9d7e7;line-height:1.7'>" +
      escapeHtml(
        analysis.reason ||
        "شرایط ورود کامل نیست"
      ) +
      "</div>" +
      "</div>"
    );
  }

  function renderExpiryReason(analysis) {
    if (!analysis) {
      return "";
    }

    const text =
      analysis.expiryReason ||
      analysis.expirationReason ||
      (
        analysis.expiryInfo &&
        (
          analysis.expiryInfo.reason ||
          analysis.expiryInfo.text
        )
      );

    const bars =
      analysis.expiryBars ||
      analysis.expirationBars ||
      (
        analysis.expiryInfo &&
        analysis.expiryInfo.bars
      );

    if (
      !text &&
      !bars
    ) {
      return "";
    }

    let content = "";

    if (text) {
      content += escapeHtml(text);
    }

    if (bars) {
      if (content) {
        content += " · ";
      }

      content +=
        escapeHtml(bars) +
        " کندل";
    }

    return (
      "<div style='margin-top:7px;padding:6px 7px;border-radius:8px;" +
      "background:rgba(77,156,255,.08);color:#8faed0;font-size:10px;line-height:1.6'>" +
      "دلیل انقضا: " +
      content +
      "</div>"
    );
  }

  function getModules(analysis) {
    if (!analysis) {
      return null;
    }

    if (
      analysis.modules &&
      typeof analysis.modules ===
        "object"
    ) {
      return analysis.modules;
    }

    if (
      analysis.votes &&
      typeof analysis.votes ===
        "object"
    ) {
      return analysis.votes;
    }

    return null;
  }

  function getModuleItem(
    modules,
    key
  ) {
    if (!modules) {
      return {};
    }

    const value = modules[key];

    if (
      value === undefined ||
      value === null
    ) {
      return {};
    }

    if (
      typeof value === "number" ||
      typeof value === "string"
    ) {
      return {
        dir: value,
        strength:
          Math.abs(fin(value, 0)),
        text: ""
      };
    }

    if (
      Array.isArray(value)
    ) {
      return {
        dir: value[0],
        strength:
          value.length > 1
            ? value[1]
            : Math.abs(
                fin(value[0], 0)
              ),
        text:
          value.length > 2
            ? value[2]
            : ""
      };
    }

    if (
      typeof value === "object"
    ) {
      return value;
    }

    return {};
  }

  function moduleDirection(item) {
    return normalizeDirection(
      item.dir !== undefined
        ? item.dir
        : item.direction !== undefined
          ? item.direction
          : item.vote !== undefined
            ? item.vote
            : item.signal !== undefined
              ? item.signal
              : item.side
    );
  }

  function moduleStrength(item) {
    let value = fin(
      item.strength !== undefined
        ? item.strength
        : item.confidence !== undefined
          ? item.confidence
          : item.weight !== undefined
            ? item.weight
            : item.score !== undefined
              ? item.score
              : item.power,
      0
    );

    value = Math.abs(value);

    if (value <= 1) {
      value *= 100;
    } else if (value <= 10) {
      value *= 10;
    }

    return clamp(
      Math.round(value),
      0,
      100
    );
  }

  function moduleText(item) {
    return (
      item.text ||
      item.reason ||
      item.note ||
      item.description ||
      ""
    );
  }

  function renderModules(analysis) {
    const modules =
      getModules(analysis);

    if (
      !modules ||
      typeof modules !== "object"
    ) {
      return (
        sectionStart(
          "هشت ماژول تحلیلی",
          smallBadge(
            "در انتظار خروجی موتور",
            "#8c9bad"
          )
        ) +
        "<div style='color:#8c9bad;font-size:10px;line-height:1.7'>" +
        "موتور هنوز جزئیات رأی ماژول‌ها را ارسال نکرده است." +
        "</div></div>"
      );
    }

    let detected = 0;

    let html =
      sectionStart(
        "هشت ماژول تحلیلی",
        smallBadge(
          "همگرایی: " +
          escapeHtml(
            analysis &&
            analysis.agree !==
              undefined
              ? analysis.agree
              : "—"
          ),
          "#4d9cff"
        )
      );

    for (
      const key of MODULE_ORDER
    ) {
      const item =
        getModuleItem(
          modules,
          key
        );

      const direction =
        moduleDirection(item);

      const color =
        dirColor(direction);

      const label =
        MODULE_FA[key] || key;

      const strength =
        moduleStrength(item);

      const text =
        moduleText(item);

      if (
        direction !== "NONE" ||
        strength > 0 ||
        text
      ) {
        detected += 1;
      }

      html +=
        "<div style='display:grid;grid-template-columns:90px 43px 1fr 34px;" +
        "gap:5px;align-items:center;padding:5px 0;" +
        "border-top:1px dashed rgba(140,155,173,.12)'>" +
        "<span style='color:#a7b5c6;font-size:10px'>" +
        escapeHtml(label) +
        "</span>" +
        "<span style='color:" +
        color +
        ";font-weight:900;text-align:center;font-size:10px'>" +
        escapeHtml(
          dirShort(direction)
        ) +
        "</span>" +
        "<div style='height:6px;background:#101a26;border-radius:999px;overflow:hidden'>" +
        "<div style='width:" +
        strength +
        "%;height:100%;background:" +
        color +
        ";border-radius:999px'></div>" +
        "</div>" +
        "<span style='direction:ltr;text-align:left;color:" +
        color +
        ";font-size:9px'>" +
        strength +
        "%</span>" +
        "</div>";

      if (text) {
        html +=
          "<div style='margin:-1px 95px 5px 0;color:#718399;" +
          "font-size:9px;line-height:1.55'>" +
          escapeHtml(text) +
          "</div>";
      }
    }

    if (!detected) {
      html +=
        "<div style='padding-top:7px;color:#8c9bad;font-size:10px;line-height:1.7'>" +
        "خروجی ماژول‌ها دریافت شده، اما هنوز رأی قابل‌نمایشی ندارد." +
        "</div>";
    }

    html += "</div>";

    return html;
  }

  function renderSignal(signal) {
    if (!signal) {
      return "";
    }

    const color =
      dirColor(signal.dir);

    const status =
      signal.status || "OPEN";

    let html =
      "<div style='padding:10px;border:1px solid " +
      color +
      "55;background:" +
      color +
      "10;border-radius:12px;margin-bottom:9px'>" +
      "<div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:7px'>" +
      "<b style='color:" +
      color +
      "'>سیگنال فعال</b>" +
      smallBadge(
        statusFa(status),
        statusColor(status)
      ) +
      "</div>";

    html += line(
      "جهت",
      "<b style='color:" +
      color +
      "'>" +
      escapeHtml(
        dirFa(signal.dir)
      ) +
      "</b>"
    );

    html += line(
      "استراتژی",
      escapeHtml(
        setupFa(signal.setup)
      )
    );

    html += line(
      "رژیم",
      escapeHtml(
        signal.regimeFa ||
        REGIME_FA[
          String(
            signal.regime || ""
          ).toLowerCase()
        ] ||
        signal.regime ||
        "—"
      )
    );

    html += line(
      "ورود",
      "<span style='direction:ltr'>" +
      fmt(
        signal.entry !== undefined
          ? signal.entry
          : signal.price
      ) +
      "</span>"
    );

    html += line(
      "انقضا",
      escapeHtml(
        duration(
          signal.expirySec || 0
        )
      )
    );

    if (
      signal.expiryReason
    ) {
      html += line(
        "دلیل انقضا",
        escapeHtml(
          signal.expiryReason
        )
      );
    }

    html += line(
      "مبلغ",
      "<span style='direction:ltr'>" +
      fmtMoney(
        signal.tradeAmount
      ) +
      "</span>"
    );

    html += line(
      "اطمینان",
      "<span style='direction:ltr'>" +
      escapeHtml(
        signal.confidence !==
          undefined
          ? signal.confidence + "٪"
          : "—"
      ) +
      "</span>"
    );

    html += line(
      "ثبت واقعی",
      signal.tradeSent === true
        ? "<b style='color:#17c784'>تأیید شد</b>"
        : "<span style='color:#f4b942'>در انتظار تأیید</span>"
    );

    if (signal.confirmedBy) {
      html += line(
        "روش تأیید",
        escapeHtml(
          signal.confirmedBy
        )
      );
    }

    html += "</div>";

    return html;
  }

  function renderProtection(state) {
    const paused =
      fin(state.pauseUntil, 0) >
      Date.now();

    const dailyStop =
      state.dailyStopTriggered ===
        true;

    const hasProtection =
      paused ||
      dailyStop ||
      fin(state.lossStreak, 0) > 0 ||
      fin(state.sessionPnL, 0) !== 0;

    if (!hasProtection) {
      return "";
    }

    let color = "#4d9cff";
    let status = "عادی";

    if (dailyStop) {
      color = "#ef5466";
      status = "استاپ روزانه فعال";
    } else if (paused) {
      color = "#f4b942";
      status = "توقف موقت";
    }

    let html =
      sectionStart(
        "محافظت سرمایه",
        smallBadge(status, color)
      );

    html += line(
      "سود/زیان جلسه",
      "<span style='direction:ltr;color:" +
      (
        fin(state.sessionPnL, 0) >= 0
          ? "#17c784"
          : "#ef5466"
      ) +
      "'>" +
      fmtMoney(
        state.sessionPnL
      ) +
      "</span>"
    );

    html += line(
      "باخت پشت‌سرهم",
      "<span style='direction:ltr'>" +
      fin(state.lossStreak, 0) +
      "</span>"
    );

    if (paused) {
      html += line(
        "زمان باقی‌مانده",
        "<b style='color:#f4b942'>" +
        escapeHtml(
          remainingDuration(
            state.pauseUntil
          )
        ) +
        "</b>"
      );
    }

    if (
      state.pauseReason
    ) {
      html +=
        "<div style='margin-top:6px;padding:6px 7px;border-radius:8px;" +
        "background:" +
        color +
        "12;color:#c9d7e7;font-size:10px;line-height:1.7'>" +
        escapeHtml(
          state.pauseReason
        ) +
        "</div>";
    }

    html += "</div>";

    return html;
  }

  function renderAutoSwitch(state) {
    const sw =
      state.autoSwitch || {};

    const rejectsMaximum =
      Math.max(
        1,
        fin(
          state.autoSwitchRejects,
          8
        )
      );

    let statusText =
      state.autoSwitchSymbol
        ? "روشن"
        : "خاموش";

    let statusColorValue =
      state.autoSwitchSymbol
        ? "#17c784"
        : "#8c9bad";

    if (sw.busy) {
      statusText = "در حال تعویض";
      statusColorValue = "#4d9cff";
    }

    let html =
      sectionStart(
        "تعویض خودکار نماد",
        smallBadge(
          statusText,
          statusColorValue
        )
      );

    html += line(
      "آمادگی موتور",
      sw.ready
        ? "<b style='color:#17c784'>آماده</b>"
        : "<b style='color:#f4b942'>در انتظار داده</b>"
    );

    html += line(
      "حداقل Payout",
      "<span style='direction:ltr'>" +
      fin(
        state.autoSwitchMinPayout,
        75
      ) +
      "٪</span>"
    );

    html += line(
      "ردهای واقعی",
      "<span style='direction:ltr'>" +
      fin(sw.rejectStreak, 0) +
      " / " +
      rejectsMaximum +
      "</span>"
    );

    html += line(
      "کندل بی‌کیفیت",
      "<span style='direction:ltr'>" +
      fin(sw.badCandles, 0) +
      "</span>"
    );

    if (
      sw.stagnantCode
    ) {
      html += line(
        "وضعیت رکود",
        escapeHtml(
          blockFa(
            sw.stagnantCode
          )
        )
      );
    }

    html +=
      "<div style='margin-top:6px;color:#8c9bad;line-height:1.7;font-size:10px'>" +
      escapeHtml(
        sw.lastReason || "—"
      ) +
      "</div>";

    if (
      sw.lastResult &&
      sw.lastResult.ok === false
    ) {
      html +=
        "<div style='margin-top:6px;color:#ef8290;font-size:10px;line-height:1.7'>" +
        "آخرین خطای تعویض: " +
        escapeHtml(
          sw.lastResult.fa ||
          sw.lastResult.reason ||
          "نامشخص"
        ) +
        "</div>";
    }

    html += "</div>";

    return html;
  }

  function renderTradeSettings(state) {
    let html =
      sectionStart(
        "تنظیمات معامله",
        smallBadge(
          state.autoTrade
            ? "اتوترید روشن"
            : "اتوترید خاموش",
          state.autoTrade
            ? "#17c784"
            : "#8c9bad"
        )
      );

    html += line(
      "مبلغ ثابت",
      "<span style='direction:ltr'>" +
      fmtMoney(
        state.tradeAmount
      ) +
      "</span>"
    );

    html += line(
      "مبلغ پویا",
      state.sizingEnabled
        ? "<b style='color:#17c784'>روشن</b>"
        : "<span style='color:#8c9bad'>خاموش</span>"
    );

    if (state.sizingEnabled) {
      html += line(
        "بازه مبلغ",
        "<span style='direction:ltr'>" +
        fmtMoney(state.sizeMin) +
        " تا " +
        fmtMoney(state.sizeMax) +
        "</span>"
      );

      html += line(
        "ریسک",
        "<span style='direction:ltr'>" +
        fin(state.sizeRisk, 0) +
        "٪</span>"
      );
    }

    html += line(
      "مارتینگل",
      state.martinEnabled
        ? "<b style='color:#f4b942'>مرحله " +
          fin(state.martinStep, 0) +
          "</b>"
        : "<span style='color:#8c9bad'>خاموش</span>"
    );

    if (
      state.martinEnabled &&
      fin(
        state.martinCurrentAmount,
        0
      ) > 0
    ) {
      html += line(
        "مبلغ مرحله بعد",
        "<span style='direction:ltr;color:#f4b942'>" +
        fmtMoney(
          state.martinCurrentAmount
        ) +
        "</span>"
      );
    }

    html += "</div>";

    return html;
  }

  function renderStats(state) {
    const wins =
      fin(state.wins, 0);

    const losses =
      fin(state.losses, 0);

    const draws =
      fin(state.draws, 0);

    /*
      معاملات مساوی در وین‌ریت وارد نمی‌شوند.
    */
    const decided =
      wins + losses;

    const winRate =
      decided > 0
        ? Math.round(
            wins * 100 / decided
          )
        : 0;

    return (
      "<div style='display:grid;grid-template-columns:repeat(4,1fr);" +
      "gap:6px;margin-top:9px'>" +
      statBox(
        "برد",
        wins,
        "#17c784"
      ) +
      statBox(
        "باخت",
        losses,
        "#ef5466"
      ) +
      statBox(
        "مساوی",
        draws,
        "#f4b942"
      ) +
      statBox(
        "وین‌ریت",
        winRate + "٪",
        "#4d9cff"
      ) +
      "</div>"
    );
  }

  function statBox(
    label,
    value,
    color
  ) {
    return (
      "<div style='padding:7px 5px;text-align:center;" +
      "background:rgba(18,27,39,.75);border:1px solid rgba(38,54,74,.9);" +
      "border-radius:10px'>" +
      "<div style='color:" +
      color +
      ";font-weight:900;font-size:14px'>" +
      escapeHtml(value) +
      "</div>" +
      "<div style='color:#8c9bad;font-size:9px;margin-top:2px'>" +
      escapeHtml(label) +
      "</div>" +
      "</div>"
    );
  }

  function renderLastTrade(state) {
    const result =
      state.lastTradeResult;

    if (!result) {
      return "";
    }

    const success =
      result.ok === true;

    const color =
      success
        ? "#17c784"
        : "#ef5466";

    let text;

    if (success) {
      text =
        "معامله توسط سایت تأیید شد";

      if (result.amount) {
        text +=
          " · مبلغ " +
          fmtMoney(result.amount);
      }

      if (result.confirmedBy) {
        text +=
          " · تأیید: " +
          result.confirmedBy;
      }
    } else {
      text =
        result.fa ||
        result.reason ||
        "معامله ثبت نشد";
    }

    return (
      "<div style='margin-top:9px;padding:9px;border:1px solid " +
      color +
      "44;background:" +
      color +
      "10;border-radius:12px;color:#c9d7e7;line-height:1.7'>" +
      "<b style='color:" +
      color +
      "'>آخرین وضعیت معامله:</b> " +
      escapeHtml(text) +
      "</div>"
    );
  }

  function renderMarketDetails(
    state,
    analysis
  ) {
    const candles =
      Array.isArray(state.candles)
        ? state.candles
        : [];

    const closed =
      Math.max(
        0,
        candles.length - 1
      );

    let html =
      "<div style='padding:9px;border:1px solid rgba(38,54,74,.85);" +
      "border-radius:12px;background:rgba(18,27,39,.65)'>";

    html += row(
      "کندل بسته‌شده",
      "<span>" +
      closed +
      "</span>"
    );

    html += row(
      "رژیم بازار",
      "<span style='direction:rtl'>" +
      escapeHtml(
        regimeFa(analysis)
      ) +
      "</span>"
    );

    html += row(
      "استراتژی",
      "<span style='direction:rtl'>" +
      escapeHtml(
        analysis
          ? setupFa(
              analysis.setup
            )
          : "—"
      ) +
      "</span>"
    );

    html += row(
      "ATR",
      "<span>" +
      fmt(
        analysis &&
        analysis.atr
      ) +
      "</span>"
    );

    html += row(
      "ATR%",
      "<span>" +
      pct(
        analysis &&
        analysis.atrPct
      ) +
      "</span>"
    );

    html += row(
      "ADX",
      "<span>" +
      fmt(
        analysis &&
        analysis.adx,
        2
      ) +
      "</span>"
    );

    html += row(
      "امتیاز",
      "<span>" +
      escapeHtml(
        analysis &&
        analysis.score !==
          undefined
          ? analysis.score
          : "—"
      ) +
      "</span>"
    );

    html += row(
      "همگرایی",
      "<span>" +
      escapeHtml(
        analysis &&
        analysis.agree !==
          undefined
          ? analysis.agree
          : "—"
      ) +
      "</span>"
    );

    html += "</div>";

    return html;
  }

  function refresh(state) {
    ensure();

    if (!body) {
      return;
    }

    state =
      state ||
      window.ASP_STATE ||
      {};

    const analysis =
      state.lastAnalysis || null;

    if (versionLabel) {
      versionLabel.textContent =
        "v" +
        escapeHtml(
          state.version || "2.7.2"
        ) +
        " · sabztraders";
    }

    let html = "";

    html +=
      "<div style='display:flex;justify-content:space-between;" +
      "align-items:center;margin-bottom:9px;gap:8px'>" +
      "<div>" +
      "<div style='color:#edf4fb;font-weight:900'>" +
      escapeHtml(
        state.symbol ||
        "بدون نماد"
      ) +
      "</div>" +
      "<div style='color:#8c9bad;font-size:10px;margin-top:2px'>" +
      "تایم‌فریم: " +
      escapeHtml(
        duration(
          state.tfSeconds || 60
        )
      ) +
      "</div>" +
      "</div>" +
      smallBadge(
        state.enabled
          ? "سیگنال فعال"
          : "سیگنال خاموش",
        state.enabled
          ? "#17c784"
          : "#8c9bad"
      ) +
      "</div>";

    html += renderAnalysis(
      analysis
    );

    if (state.activeSignal) {
      html += renderSignal(
        state.activeSignal
      );
    }

    html += renderMarketDetails(
      state,
      analysis
    );

    html += renderModules(
      analysis
    );

    html += renderTradeSettings(
      state
    );

    html += renderProtection(
      state
    );

    html += renderAutoSwitch(
      state
    );

    html += renderStats(
      state
    );

    html += renderLastTrade(
      state
    );

    html +=
      "<div style='margin-top:8px;text-align:center;color:#52657a;" +
      "font-size:9px;line-height:1.6'>" +
      "برای فعال‌شدن صدا در Edge یک‌بار روی پنل یا صفحه کلیک کن." +
      "</div>";

    body.innerHTML = html;
  }

  function closeBig() {
    if (bigTimer) {
      clearTimeout(bigTimer);
      bigTimer = null;
    }

    if (bigBox) {
      try {
        bigBox.remove();
      } catch (error) {}

      bigBox = null;
    }
  }

  function bigAlert(signal) {
    closeBig();

    if (!document.body) {
      return;
    }

    const color =
      dirColor(
        signal && signal.dir
      );

    bigBox =
      document.createElement("div");

    bigBox.style.cssText = [
      "position:fixed",
      "left:50%",
      "top:18%",
      "transform:translateX(-50%)",
      "z-index:2147483647",
      "min-width:320px",
      "max-width:90vw",
      "padding:18px 22px",
      "direction:rtl",
      "font-family:system-ui,Tahoma,Arial,sans-serif",
      "background:#0b1119",
      "color:#edf4fb",
      "border:2px solid " + color,
      "border-radius:18px",
      "box-shadow:0 18px 60px rgba(0,0,0,.75)",
      "text-align:center"
    ].join(";");

    bigBox.innerHTML =
      "<div style='font-size:13px;color:#8c9bad;margin-bottom:5px'>" +
      "SabzSignal Pro · " +
      escapeHtml(
        setupFa(
          signal && signal.setup
        )
      ) +
      "</div>" +
      "<div style='font-size:32px;font-weight:1000;color:" +
      color +
      ";margin-bottom:8px'>" +
      escapeHtml(
        dirFa(
          signal && signal.dir
        )
      ) +
      "</div>" +
      "<div style='font-size:13px;line-height:1.8;color:#c9d7e7'>" +
      "ورود: <b style='direction:ltr;color:#fff'>" +
      fmt(
        signal &&
        (
          signal.entry !==
            undefined
            ? signal.entry
            : signal.price
        )
      ) +
      "</b><br>" +
      "انقضا: <b style='color:#fff'>" +
      escapeHtml(
        duration(
          signal &&
          signal.expirySec
        )
      ) +
      "</b> · امتیاز: <b style='color:#fff'>" +
      escapeHtml(
        signal &&
        signal.score !== undefined
          ? signal.score
          : "—"
      ) +
      "</b>" +
      "</div>";

    document.body.appendChild(
      bigBox
    );

    bigTimer =
      setTimeout(
        closeBig,
        4500
      );
  }

  function flashResult(signal) {
    if (!document.body) {
      return;
    }

    if (resultTimer) {
      clearTimeout(resultTimer);
      resultTimer = null;
    }

    const status =
      signal && signal.status;

    const color =
      statusColor(status);

    const resultBox =
      document.createElement("div");

    resultBox.style.cssText = [
      "position:fixed",
      "left:50%",
      "bottom:34px",
      "transform:translateX(-50%)",
      "z-index:2147483647",
      "min-width:230px",
      "padding:13px 16px",
      "direction:rtl",
      "font-family:system-ui,Tahoma,Arial,sans-serif",
      "background:#0b1119",
      "color:#edf4fb",
      "border:1px solid " + color,
      "border-radius:14px",
      "box-shadow:0 14px 45px rgba(0,0,0,.65)",
      "text-align:center"
    ].join(";");

    resultBox.innerHTML =
      "<div style='font-size:11px;color:#8c9bad;margin-bottom:4px'>" +
      (
        signal &&
        signal.tradeSent === true
          ? "نتیجه معامله ثبت‌شده"
          : "نتیجه سیگنال نمایشی"
      ) +
      "</div>" +
      "<div style='font-size:22px;font-weight:1000;color:" +
      color +
      "'>" +
      escapeHtml(
        statusFa(status)
      ) +
      "</div>" +
      "<div style='margin-top:4px;font-size:11px;color:#c9d7e7'>" +
      escapeHtml(
        dirFa(
          signal && signal.dir
        )
      ) +
      " · خروج: <span style='direction:ltr'>" +
      fmt(
        signal &&
        signal.closePrice
      ) +
      "</span></div>";

    document.body.appendChild(
      resultBox
    );

    resultTimer =
      setTimeout(
        function () {
          try {
            resultBox.remove();
          } catch (error) {}
        },
        3500
      );
  }

  window.ASP_OVERLAY = {
    version: "2.7.2",
    refresh,
    bigAlert,
    flashResult
  };

  function boot() {
    ensure();

    refresh(
      window.ASP_STATE || {}
    );
  }

  if (document.body) {
    boot();
  } else {
    document.addEventListener(
      "DOMContentLoaded",
      boot,
      {
        once: true
      }
    );
  }

  setInterval(
    function () {
      if (window.ASP_STATE) {
        refresh(
          window.ASP_STATE
        );
      }
    },
    1500
  );

  console.log(
    "[SabzSignal] overlay v2.7.2 full-analysis-panel loaded"
  );
})();