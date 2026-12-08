// سرویس‌ورکر SabzSignal Pro v2.7.0 | sabztraders
"use strict";

const VERSION = "2.7.0";

const DEFAULTS = {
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
  autoSwitchMinPayout: 70,
  autoSwitchMinSeconds: 60,
  autoSwitchRejects: 8,
  aspWins: 0,
  aspLosses: 0,
  aspDraws: 0,
  autoSwitchLastAt: 0,
  autoSwitchHistory: [],
  autoSwitchBlacklist: {},

  aspInstalledVersion: VERSION
};

function initializeSettings() {
  chrome.storage.local.get(null, (stored) => {
    const updates = {};
    for (const [key, value] of Object.entries(DEFAULTS)) {
      if (!(key in stored)) {
        updates[key] = value;
      }
    }
    if (Object.keys(updates).length) {
      chrome.storage.local.set(updates);
    }
  });
}

chrome.runtime.onInstalled.addListener(initializeSettings);
chrome.runtime.onStartup.addListener(initializeSettings);

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) return;

  if (message.type === "ASP_BACKGROUND_PING") {
    sendResponse({ ok: true, version: VERSION });
    return;
  }

  if (message.type === "ASP_GET_DEFAULTS") {
    sendResponse({ ok: true, defaults: DEFAULTS });
    return;
  }

  if (message.type === "ASP_RESET_ALL_SETTINGS") {
    chrome.storage.local.set(DEFAULTS, () => {
      sendResponse({ ok: true });
    });
    return true;
  }

  // ریست مارتینگل بعد از برد
  if (message.type === "ASP_MARTIN_WIN") {
    chrome.storage.local.set({
      martinStep: 0,
      martinCurrentAmount: null,
      martinChainId: 0
    }, () => {
      sendResponse({ ok: true });
    });
    return true;
  }

  // پیشروی مارتینگل بعد از باخت
  if (message.type === "ASP_MARTIN_LOSS") {
    chrome.storage.local.get(
      ["martinStep", "martinMaxSteps", "martinMultiplier", "martinBaseAmount", "martinCurrentAmount", "martinChainId", "sizeMin", "sizeMax"],
      (s) => {
        const step = Number(s.martinStep || 0);
        const maxSteps = Number(s.martinMaxSteps || 3);
        const multiplier = Number(s.martinMultiplier || 2);
        const base = Number(s.martinBaseAmount || message.baseAmount || s.sizeMin || 1);
        const min = Number(s.sizeMin || 1);
        const max = Number(s.sizeMax || 100);

        if (step >= maxSteps) {
          // رسیده به سقف مارتینگل، ریست کن
          chrome.storage.local.set({
            martinStep: 0,
            martinCurrentAmount: null,
            martinChainId: 0
          }, () => sendResponse({ ok: true, reset: true }));
          return;
        }

        const nextStep = step + 1;
        const nextAmount = Math.min(max, Math.max(min, base * Math.pow(multiplier, nextStep)));

        chrome.storage.local.set({
          martinStep: nextStep,
          martinCurrentAmount: Math.round(nextAmount * 100) / 100,
          martinBaseAmount: base
        }, () => sendResponse({ ok: true, step: nextStep, amount: nextAmount }));
      }
    );
    return true;
  }
});