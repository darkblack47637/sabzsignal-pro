// پل TradingView برای SabzSignal Pro v2.7.0 | sabztraders
(function () {
  "use strict";

  if (window.__SABZSIGNAL_TV_BRIDGE_270__) {
    return;
  }

  window.__SABZSIGNAL_TV_BRIDGE_270__ = true;

  const TV = window.ASP_CONFIG && window.ASP_CONFIG.tradingView
    ? window.ASP_CONFIG.tradingView
    : {};

  const candles = new Map();
  const processedSequences = new Set();

  let currentSymbol = "";
  let currentTF = 60;
  let pushTimer = null;

  function fin(value, fallback) {
    const number = Number(value);
    return Number.isFinite(number) ? number : (fallback || 0);
  }

  function normalizeTime(value) {
    let time = Number(value);

    if (!Number.isFinite(time) || time <= 0) {
      return null;
    }

    if (time > 1e12) {
      time /= 1000;
    }

    return time;
  }

  function visible(element) {
    if (!element) {
      return false;
    }

    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();

    return (
      style.display !== "none" &&
      style.visibility !== "hidden" &&
      rect.width > 0 &&
      rect.height > 0
    );
  }

  function detectSymbol() {
    for (const selector of TV.symbolSelectors || []) {
      const elements = Array.from(document.querySelectorAll(selector));

      for (const element of elements) {
        if (!visible(element)) {
          continue;
        }

        const text = String(element.textContent || "").trim();

        if (
          text &&
          text.length < 60 &&
          /[A-Z0-9]/i.test(text)
        ) {
          return text;
        }
      }
    }

    const title = document.title.split(" ")[0];

    return title || currentSymbol || "TradingView";
  }

  function parseTF(value) {
    const text = String(value || "")
      .trim()
      .toUpperCase();

    if (/^\d+$/.test(text)) {
      return Number(text) * 60;
    }

    let match = text.match(/^(\d+)\s*S$/);

    if (match) {
      return Number(match[1]);
    }

    match = text.match(/^(\d+)\s*M$/);

    if (match) {
      return Number(match[1]) * 60;
    }

    match = text.match(/^(\d+)\s*H$/);

    if (match) {
      return Number(match[1]) * 3600;
    }

    match = text.match(/^(\d+)\s*D$/);

    if (match) {
      return Number(match[1]) * 86400;
    }

    match = text.match(/^(\d+)\s*W$/);

    if (match) {
      return Number(match[1]) * 604800;
    }

    return null;
  }

  function detectTimeframe() {
    for (const selector of TV.timeframeSelectors || []) {
      const elements = Array.from(document.querySelectorAll(selector));

      for (const element of elements) {
        if (!visible(element)) {
          continue;
        }

        const value =
          element.getAttribute("data-value") ||
          element.textContent;

        const parsed = parseTF(value);

        if (parsed) {
          return parsed;
        }
      }
    }

    return currentTF || 60;
  }

  function addCandle(value) {
    const time = normalizeTime(
      value.time ??
      value.timestamp ??
      value.t
    );

    const open = Number(value.open ?? value.o);
    const high = Number(value.high ?? value.h);
    const low = Number(value.low ?? value.l);
    const close = Number(value.close ?? value.c);

    if (
      !time ||
      !Number.isFinite(open) ||
      !Number.isFinite(high) ||
      !Number.isFinite(low) ||
      !Number.isFinite(close)
    ) {
      return false;
    }

    candles.set(time, {
      time,
      open,
      high: Math.max(high, open, close),
      low: Math.min(low, open, close),
      close
    });

    const maximum = Math.max(100, fin(TV.maxCachedCandles, 1000));

    if (candles.size > maximum) {
      const times = Array.from(candles.keys()).sort((a, b) => a - b);

      while (candles.size > maximum && times.length) {
        candles.delete(times.shift());
      }
    }

    schedulePush();
    return true;
  }

  function parseTradingViewPoint(point) {
    if (!point) {
      return;
    }

    if (Array.isArray(point.v) && point.v.length >= 6) {
      const values = point.v;

      addCandle({
        time: values[0],
        open: values[1],
        high: values[2],
        low: values[3],
        close: values[4]
      });

      return;
    }

    if (Array.isArray(point) && point.length >= 5) {
      addCandle({
        time: point[0],
        open: point[1],
        high: point[2],
        low: point[3],
        close: point[4]
      });
    }
  }

  function walk(value, depth) {
    if (depth > 15 || value === null || value === undefined) {
      return;
    }

    if (Array.isArray(value)) {
      parseTradingViewPoint(value);

      for (const item of value) {
        walk(item, depth + 1);
      }

      return;
    }

    if (typeof value !== "object") {
      return;
    }

    if (value.v) {
      parseTradingViewPoint(value);
    }

    addCandle(value);

    for (const child of Object.values(value)) {
      if (child && typeof child === "object") {
        walk(child, depth + 1);
      }
    }
  }

  function extractMessages(text) {
    const source = String(text || "");
    const output = [];

    if (source.includes("~m~")) {
      const parts = source.split(/~m~\d+~m~/);

      for (const part of parts) {
        const value = part.trim();

        if (value) {
          output.push(value);
        }
      }
    } else {
      output.push(source);
    }

    return output;
  }

  function decodePayload(payload) {
    if (!payload) {
      return "";
    }

    if (payload.kind === "text") {
      return String(payload.value || "");
    }

    if (payload.kind === "binary" && Array.isArray(payload.value)) {
      try {
        return new TextDecoder().decode(new Uint8Array(payload.value));
      } catch (error) {
        return "";
      }
    }

    return typeof payload === "string"
      ? payload
      : "";
  }

  window.addEventListener("message", (event) => {
    if (
      event.source !== window ||
      !event.data ||
      event.data.__asp !== true
    ) {
      return;
    }

    const sequence = event.data.seq;

    if (sequence && processedSequences.has(sequence)) {
      return;
    }

    if (sequence) {
      processedSequences.add(sequence);

      if (processedSequences.size > 2000) {
        processedSequences.clear();
      }
    }

    const text = decodePayload(event.data.data);

    for (const message of extractMessages(text)) {
      try {
        const parsed = JSON.parse(message);
        walk(parsed, 0);
      } catch (error) {}
    }
  });

  function schedulePush() {
    if (pushTimer) {
      return;
    }

    pushTimer = setTimeout(
      push,
      Math.max(50, fin(TV.pushIntervalMs, 300))
    );
  }

  function push() {
    pushTimer = null;

    currentSymbol = detectSymbol();
    currentTF = detectTimeframe();

    const output = Array.from(candles.values())
      .sort((a, b) => a.time - b.time);

    if (
      output.length &&
      typeof window.ASP_ONDATA === "function"
    ) {
      window.ASP_ONDATA(
        output,
        currentTF,
        currentSymbol
      );
    }
  }

  setInterval(() => {
    const symbol = detectSymbol();
    const timeframe = detectTimeframe();

    if (
      symbol !== currentSymbol ||
      timeframe !== currentTF
    ) {
      currentSymbol = symbol;
      currentTF = timeframe;
      schedulePush();
    }
  }, 750);

  setInterval(push, 1500);

  currentSymbol = detectSymbol();
  currentTF = detectTimeframe();

  window.ASP_TV_DEBUG = {
    version: "2.7.0",
    candles,
    push,
    detectSymbol,
    detectTimeframe
  };

  console.log("[SabzSignal] TradingView bridge v2.7.0 loaded");
})();