// رهگیر WebSocket برای SabzSignal Pro v2.7.0 | sabztraders
// این فایل در MAIN world و document_start اجرا می‌شود.
(function () {
  "use strict";

  if (window.__SABZSIGNAL_WS_HOOK_270__) {
    return;
  }

  window.__SABZSIGNAL_WS_HOOK_270__ = true;

  const NativeWebSocket = window.WebSocket;
  const MAX_RECENT = 1000;

  let sequence = 0;
  const recent = new Map();

  function hashText(text) {
    const value = String(text || "");
    let hash = 2166136261;

    for (let index = 0; index < value.length; index += 1) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }

    return (hash >>> 0).toString(36) + ":" + value.length;
  }

  function remember(key) {
    const now = Date.now();

    if (recent.has(key) && now - recent.get(key) < 30) {
      return false;
    }

    recent.set(key, now);

    if (recent.size > MAX_RECENT) {
      const entries = Array.from(recent.entries())
        .sort((a, b) => a[1] - b[1])
        .slice(0, recent.size - MAX_RECENT);

      for (const entry of entries) {
        recent.delete(entry[0]);
      }
    }

    return true;
  }

  function post(direction, data, url) {
    const text = typeof data === "string"
      ? data
      : JSON.stringify(data);

    const key = direction + "|" + hashText(text);

    if (!remember(key)) {
      return;
    }

    sequence += 1;

    window.postMessage(
      {
        __asp: true,
        source: "sabzsignal-ws-hook",
        version: "2.7.0",
        seq: sequence,
        direction,
        url: String(url || ""),
        data
      },
      "*"
    );
  }

  async function serialize(data) {
    if (typeof data === "string") {
      return {
        kind: "text",
        value: data
      };
    }

    if (data instanceof Blob) {
      try {
        return {
          kind: "text",
          value: await data.text()
        };
      } catch (error) {
        return {
          kind: "blob",
          value: ""
        };
      }
    }

    if (data instanceof ArrayBuffer) {
      try {
        const bytes = new Uint8Array(data);

        return {
          kind: "binary",
          value: Array.from(bytes)
        };
      } catch (error) {
        return {
          kind: "binary",
          value: []
        };
      }
    }

    if (ArrayBuffer.isView(data)) {
      try {
        const bytes = new Uint8Array(
          data.buffer,
          data.byteOffset,
          data.byteLength
        );

        return {
          kind: "binary",
          value: Array.from(bytes)
        };
      } catch (error) {
        return {
          kind: "binary",
          value: []
        };
      }
    }

    return {
      kind: "unknown",
      value: String(data || "")
    };
  }

  function SabzWebSocket(url, protocols) {
    const socket = protocols === undefined
      ? new NativeWebSocket(url)
      : new NativeWebSocket(url, protocols);

    socket.addEventListener("message", (event) => {
      serialize(event.data).then((payload) => {
        post("in", payload, socket.url || url);
      });
    });

    const nativeSend = socket.send;

    socket.send = function (data) {
      serialize(data).then((payload) => {
        post("out", payload, socket.url || url);
      });

      return nativeSend.call(socket, data);
    };

    return socket;
  }

  SabzWebSocket.prototype = NativeWebSocket.prototype;

  try {
    Object.defineProperties(SabzWebSocket, {
      CONNECTING: {
        value: NativeWebSocket.CONNECTING
      },
      OPEN: {
        value: NativeWebSocket.OPEN
      },
      CLOSING: {
        value: NativeWebSocket.CLOSING
      },
      CLOSED: {
        value: NativeWebSocket.CLOSED
      }
    });
  } catch (error) {}

  window.WebSocket = SabzWebSocket;

  console.log("[SabzSignal] WebSocket hook v2.7.0 loaded");
})();