"use strict";

const MAX_LEN = 1000;
const QR_ENDPOINTS = [
  "https://api.qrserver.com/v1/create-qr-code/?size=640x640&data=",
  "https://quickchart.io/qr?size=640&text=",
];

const messageInput = document.getElementById("messageInput");
const charCount = document.getElementById("charCount");
const statusText = document.getElementById("statusText");
const generateBtn = document.getElementById("generateBtn");
const clearBtn = document.getElementById("clearBtn");
const shareLink = document.getElementById("shareLink");
const copyBtn = document.getElementById("copyBtn");
const openBtn = document.getElementById("openBtn");
const qrImage = document.getElementById("qrImage");
const qrPlaceholder = document.getElementById("qrPlaceholder");
const qrOpenBtn = document.getElementById("qrOpenBtn");
const downloadBtn = document.getElementById("downloadBtn");
const previewBlock = document.querySelector(".preview");
const previewText = document.getElementById("previewText");
const previewToggle = document.getElementById("previewToggle");
const toast = document.getElementById("toast");
const viewerText = document.getElementById("viewerText");
const viewerMeta = document.getElementById("viewerMeta");
const newBtn = document.getElementById("newBtn");
const copyViewerBtn = document.getElementById("copyViewerBtn");
const baseUrlInput = document.getElementById("baseUrl");
const useCurrentBtn = document.getElementById("useCurrentBtn");
const baseHint = document.getElementById("baseHint");

let toastTimer = null;
let currentLink = "";
let qrEndpointIndex = 0;
let qrTargetLink = "";
let latestMessage = "";
let previewHidden = true;

async function loadImageFromBlob(blob) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image load failed"));
    };
    img.src = url;
  });
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  const safeRadius = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + safeRadius, y);
  ctx.arcTo(x + width, y, x + width, y + height, safeRadius);
  ctx.arcTo(x + width, y + height, x, y + height, safeRadius);
  ctx.arcTo(x, y + height, x, y, safeRadius);
  ctx.arcTo(x, y, x + width, y, safeRadius);
  ctx.closePath();
}

function drawHeart(ctx, x, y, size, color) {
  const topCurveHeight = size * 0.3;
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, topCurveHeight);
  ctx.bezierCurveTo(0, 0, -size / 2, 0, -size / 2, topCurveHeight);
  ctx.bezierCurveTo(-size / 2, size * 0.9, 0, size * 1.2, 0, size * 1.5);
  ctx.bezierCurveTo(0, size * 1.2, size / 2, size * 0.9, size / 2, topCurveHeight);
  ctx.bezierCurveTo(size / 2, 0, 0, 0, 0, topCurveHeight);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function loadImageFromUrl(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image load failed"));
    img.src = src;
  });
}

async function buildFramedQrBlob(qrSrc) {
  const qrImageObj = await loadImageFromUrl(qrSrc);

  const canvasSize = 900;
  const frameInset = 22;
  const contentPadding = 52;
  const radius = 28;
  const borderWidth = 6;
  const heartColor = "#e25b8e";

  const canvas = document.createElement("canvas");
  canvas.width = canvasSize;
  canvas.height = canvasSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas not available");
  }

  ctx.clearRect(0, 0, canvasSize, canvasSize);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvasSize, canvasSize);

  const frameX = frameInset;
  const frameY = frameInset;
  const frameSize = canvasSize - frameInset * 2;

  const qrSize = canvasSize - 2 * (frameInset + contentPadding);
  const qrX = (canvasSize - qrSize) / 2;
  const qrY = (canvasSize - qrSize) / 2;
  ctx.drawImage(qrImageObj, qrX, qrY, qrSize, qrSize);

  drawRoundedRect(ctx, frameX, frameY, frameSize, frameSize, radius);
  ctx.lineWidth = borderWidth;
  ctx.strokeStyle = "rgba(226, 91, 142, 0.65)";
  ctx.setLineDash([12, 10]);
  ctx.stroke();
  ctx.setLineDash([]);

  const heartSize = 26;
  drawHeart(ctx, frameX + 26, frameY + 18, heartSize, heartColor);
  drawHeart(ctx, frameX + frameSize - 26, frameY + 18, heartSize, heartColor);
  drawHeart(ctx, frameX + 26, frameY + frameSize - 52, heartSize, heartColor);
  drawHeart(ctx, frameX + frameSize - 26, frameY + frameSize - 52, heartSize, heartColor);

  const labelText = "PSITS";
  ctx.font = "700 20px \"Plus Jakarta Sans\", sans-serif";
  const labelPaddingX = 14;
  const textWidth = ctx.measureText(labelText).width;
  const labelWidth = textWidth + labelPaddingX * 2;
  const labelHeight = 28;
  const labelX = frameX + 18;
  const labelY = frameY + frameSize - labelHeight - 16;

  drawRoundedRect(ctx, labelX, labelY, labelWidth, labelHeight, 999);
  ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(226, 91, 142, 0.55)";
  ctx.stroke();
  ctx.fillStyle = "#7a1b42";
  ctx.textBaseline = "middle";
  ctx.fillText(labelText, labelX + labelPaddingX, labelY + labelHeight / 2);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Frame render failed"));
        return;
      }
      resolve(blob);
    }, "image/png");
  });
}

function setMode(mode) {
  document.body.dataset.mode = mode;
}

function getMessageFromUrl() {
  const url = new URL(window.location.href);
  const fromQuery = url.searchParams.get("m");
  if (fromQuery) {
    return fromQuery;
  }
  if (!url.hash) {
    return "";
  }
  const hash = url.hash.startsWith("#") ? url.hash.slice(1) : url.hash;
  const params = new URLSearchParams(hash);
  return params.get("m") || "";
}

function isLocalHostName(hostname) {
  return hostname === "localhost" || hostname === "127.0.0.1";
}

function normalizeUrlInput(rawValue) {
  const raw = rawValue.trim();
  if (!raw) {
    return "";
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw)) {
    return raw;
  }
  if (raw.startsWith("//")) {
    return `${window.location.protocol}${raw}`;
  }
  if (raw.startsWith("/")) {
    return `${window.location.origin}${raw}`;
  }
  const protocol = window.location.protocol === "https:" ? "https://" : "http://";
  return `${protocol}${raw}`;
}

function toWrapperUrl(urlValue) {
  const url = new URL(urlValue);
  if (url.pathname.endsWith("/RequestMes/main.html")) {
    url.pathname = url.pathname.replace(/\/RequestMes\/main\.html$/, "/wrapper/index.html");
  } else if (url.pathname.endsWith("/RequestMes/index.html")) {
    url.pathname = url.pathname.replace(/\/RequestMes\/index\.html$/, "/wrapper/index.html");
  } else if (url.pathname.endsWith("/RequestMes/")) {
    url.pathname = url.pathname.replace(/\/RequestMes\/$/, "/wrapper/index.html");
  } else if (url.pathname.endsWith("/wrapper/")) {
    url.pathname = `${url.pathname}index.html`;
  } else if (!url.pathname.endsWith("/wrapper/index.html")) {
    if (url.pathname.endsWith("/")) {
      url.pathname = `${url.pathname}wrapper/index.html`;
    } else {
      url.pathname = `${url.pathname.replace(/\/?$/, "")}/wrapper/index.html`;
    }
  }
  url.hash = "";
  url.searchParams.delete("m");
  return url;
}

function resolveWrapperUrl() {
  let raw = baseUrlInput ? normalizeUrlInput(baseUrlInput.value) : "";
  let url;
  try {
    url = raw ? new URL(raw) : new URL(window.location.href);
  } catch (error) {
    showToast("Base URL is not valid.");
    return null;
  }
  return toWrapperUrl(url.toString());
}

function updateBaseHint() {
  if (!baseHint) {
    return;
  }
  let raw = baseUrlInput ? normalizeUrlInput(baseUrlInput.value) : "";
  let url;
  try {
    url = raw ? new URL(raw) : new URL(window.location.href);
  } catch (error) {
    baseHint.textContent = "Enter a valid URL.";
    baseHint.classList.add("warning");
    return;
  }
  if (url.protocol === "file:") {
    baseHint.textContent =
      "Hosting required. Use a LAN IP like http://192.168.1.5:5500/wrapper/index.html.";
    baseHint.classList.add("warning");
    return;
  }
  if (isLocalHostName(url.hostname)) {
    baseHint.textContent =
      "Replace localhost with your LAN IP, e.g. http://192.168.1.5:5500/wrapper/index.html.";
    baseHint.classList.add("warning");
    return;
  }
  baseHint.textContent = "Use a hosted URL or LAN IP so phones can open the QR.";
  baseHint.classList.remove("warning");
}

function updateCounter() {
  charCount.textContent = `${messageInput.value.length}/${MAX_LEN}`;
}

function updatePreview(message) {
  latestMessage = message;
  renderPreview();
}

function renderPreview() {
  // if (!previewText || !previewBlock) {
  //   return;
  // }
  // if (!latestMessage) {
  //   previewText.textContent = "Your message will preview here after you generate the QR.";
  //   previewBlock.classList.add("is-empty");
  //   previewBlock.classList.remove("is-secret");
  //   if (previewToggle) {
  //     previewToggle.disabled = true;
  //     previewToggle.textContent = "Reveal";
  //   }
  //   return;
  // }
  previewBlock.classList.remove("is-empty");
  if (previewHidden) {
    previewText.textContent = "Hidden for privacy message.";
    previewBlock.classList.add("is-secret");
    if (previewToggle) {
      previewToggle.disabled = false;
      previewToggle.textContent = "Secret Ngani";
    }
    return;
  }
  previewText.textContent = latestMessage;
  previewBlock.classList.remove("is-secret");
  if (previewToggle) {
    previewToggle.disabled = false;
    previewToggle.textContent = "Hide";
  }
}

function updateQr(link) {
  if (!link) {
    qrImage.removeAttribute("src");
    qrImage.classList.remove("is-ready");
    qrPlaceholder.classList.remove("hidden");
    qrOpenBtn.disabled = true;
    if (downloadBtn) {
      downloadBtn.disabled = true;
    }
    return;
  }
  qrTargetLink = link;
  qrEndpointIndex = 0;
  qrImage.classList.remove("is-ready");
  qrPlaceholder.classList.remove("hidden");
  qrImage.src = `${QR_ENDPOINTS[qrEndpointIndex]}${encodeURIComponent(link)}`;
  qrOpenBtn.disabled = false;
  if (downloadBtn) {
    downloadBtn.disabled = false;
  }
}

function showToast(message) {
  toast.textContent = message;
  if (toastTimer) {
    clearTimeout(toastTimer);
  }
  toastTimer = setTimeout(() => {
    toast.textContent = "";
  }, 2400);
}

async function copyText(value) {
  if (!value) {
    return false;
  }
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(value);
    return true;
  }
  const temp = document.createElement("textarea");
  temp.value = value;
  temp.style.position = "fixed";
  temp.style.opacity = "0";
  document.body.appendChild(temp);
  temp.focus();
  temp.select();
  let success = false;
  try {
    success = document.execCommand("copy");
  } catch (error) {
    success = false;
  }
  document.body.removeChild(temp);
  return success;
}

function resetComposer() {
  messageInput.value = "";
  updateCounter();
  updatePreview("");
  statusText.textContent = "Ready to create";
  shareLink.value = "";
  currentLink = "";
  copyBtn.disabled = true;
  openBtn.disabled = true;
  updateQr("");
}

function handleGenerate() {
  const message = messageInput.value.trim();
  if (!message) {
    showToast("Write a message first.");
    messageInput.focus();
    return;
  }
  const wrapperUrl = resolveWrapperUrl();
  if (!wrapperUrl) {
    return;
  }
  if (wrapperUrl.protocol === "file:") {
    showToast("Host this page and use a LAN IP (not file://).");
    updateBaseHint();
    return;
  }
  if (isLocalHostName(wrapperUrl.hostname)) {
    showToast("QR generated. For phone scans, use your LAN IP.");
  }
  wrapperUrl.searchParams.set("m", message);
  currentLink = wrapperUrl.toString();
  shareLink.value = currentLink;
  statusText.textContent = "QR ready to share";
  updatePreview(message);
  updateQr(currentLink);
  copyBtn.disabled = false;
  openBtn.disabled = false;
  if (!isLocalHostName(wrapperUrl.hostname)) {
    showToast("QR generated. Share it.");
  }
}

function openLink(link) {
  if (!link) {
    showToast("Generate a link first.");
    return;
  }
  window.open(link, "_blank", "noopener");
}

function applyFromUrl() {
  const message = getMessageFromUrl();
  if (message) {
    setMode("viewer");
    viewerText.textContent = message;
    viewerMeta.textContent = `${message.length} characters`;
  } else {
    setMode("compose");
  }
}

messageInput.addEventListener("input", () => {
  updateCounter();
  updatePreview(messageInput.value.trim());
  statusText.textContent = messageInput.value.trim()
    ? "Message ready"
    : "Ready to create";
});

if (previewToggle) {
  previewToggle.addEventListener("click", () => {
    if (!latestMessage) {
      return;
    }
    previewHidden = !previewHidden;
    renderPreview();
  });
}

if (baseUrlInput) {
  baseUrlInput.addEventListener("input", updateBaseHint);
}

if (useCurrentBtn && baseUrlInput) {
  useCurrentBtn.addEventListener("click", () => {
    const url = toWrapperUrl(window.location.href);
    baseUrlInput.value = url.toString();
    updateBaseHint();
  });
}

generateBtn.addEventListener("click", handleGenerate);
clearBtn.addEventListener("click", resetComposer);

copyBtn.addEventListener("click", async () => {
  const success = await copyText(currentLink);
  showToast(success ? "Link copied." : "Copy failed.");
});

openBtn.addEventListener("click", () => openLink(currentLink));

qrOpenBtn.addEventListener("click", () => {
  const src = qrImage.getAttribute("src") || "";
  openLink(src);
});

qrImage.addEventListener("load", () => {
  qrImage.classList.add("is-ready");
  qrPlaceholder.classList.add("hidden");
});

qrImage.addEventListener("error", () => {
  if (!qrTargetLink) {
    return;
  }
  if (qrEndpointIndex < QR_ENDPOINTS.length - 1) {
    qrEndpointIndex += 1;
    qrImage.src = `${QR_ENDPOINTS[qrEndpointIndex]}${encodeURIComponent(qrTargetLink)}`;
    return;
  }
  showToast("QR service blocked. Check internet or allow the QR image.");
});

if (downloadBtn) {
  downloadBtn.addEventListener("click", async () => {
    const src = qrImage.getAttribute("src") || "";
    if (!src) {
      showToast("Generate a QR first.");
      return;
    }
    try {
      const framedBlob = await buildFramedQrBlob(src);
      const url = URL.createObjectURL(framedBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "ngl-message-qr.png";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast("QR downloaded with frame.");
    } catch (error) {
      showToast("Download blocked. Opening QR image instead.");
      openLink(src);
    }
  });
}

newBtn.addEventListener("click", () => {
  const url = new URL(window.location.href);
  url.searchParams.delete("m");
  url.hash = "";
  window.history.replaceState(null, "", url.toString());
  setMode("compose");
  messageInput.focus();
});

copyViewerBtn.addEventListener("click", async () => {
  const success = await copyText(viewerText.textContent);
  showToast(success ? "Message copied." : "Copy failed.");
});

window.addEventListener("hashchange", applyFromUrl);
window.addEventListener("popstate", applyFromUrl);

updateCounter();
updatePreview("");
updateQr("");
applyFromUrl();

if (window.location.protocol === "file:") {
  showToast("QR links only work after hosting this page.");
}

if (baseUrlInput && !baseUrlInput.value.trim()) {
  baseUrlInput.value = toWrapperUrl(window.location.href).toString();
}

updateBaseHint();
