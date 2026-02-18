const openBtn = document.getElementById("openBtn");
const openHint = document.getElementById("openHint");
const letterLines = document.querySelectorAll(".line, .signature");
const flowersRoot = document.getElementById("flowers");
const bgMusic = document.getElementById("bgMusic");
const messageLine = document.getElementById("messageLine");

let isOpen = false;
const MUSIC_VOLUME = 0.45;

if (bgMusic) {
  bgMusic.volume = MUSIC_VOLUME;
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

function applyMessageFromUrl() {
  const message = getMessageFromUrl();
  if (messageLine) {
    messageLine.textContent = message
      ? message
      : "Scan a QR from the generator to see the message here.";
  }
  if (message) {
    document.title = "You have a message";
    if (!isOpen) {
      isOpen = true;
      document.body.classList.add("open");
      openBtn.textContent = "Keep this in your heart";
      if (openHint) {
        openHint.textContent = "Scroll softly and read it slowly.";
      }
      revealText();
    }
  }
}

function revealText() {
  letterLines.forEach((line, index) => {
    line.classList.remove("show");
    window.setTimeout(() => {
      line.classList.add("show");
    }, 450 + index * 350);
  });
}

function hideText() {
  letterLines.forEach((line) => {
    line.classList.remove("show");
  });
}

async function playLetterMusic() {
  if (!bgMusic) return;

  try {
    await bgMusic.play();
  } catch (error) {
    // Ignore playback errors so the letter interaction still works.
  }
}

function stopLetterMusic() {
  if (!bgMusic) return;
  bgMusic.pause();
  bgMusic.currentTime = 0;
}

openBtn.addEventListener("click", () => {
  isOpen = !isOpen;
  document.body.classList.toggle("open", isOpen);
  openBtn.textContent = isOpen ? "Keep this in your heart" : "Open my letter";
  if (openHint) {
    openHint.textContent = isOpen
      ? "Scroll softly and read it slowly."
      : "Tap and open this letter with care.";
  }

  if (isOpen) {
    revealText();
    playLetterMusic();
    return;
  }

  hideText();
  stopLetterMusic();
});

function createFlower(index, total) {
  const flower = document.createElement("div");
  flower.className = "flower";

  const spread = ((index + 0.5) / total) * 100;
  const jitter = (Math.random() - 0.5) * 4;
  const stemHeight = 95 + Math.random() * 155;
  const hue = 344 + Math.random() * 12;
  const delay = Math.random() * 8 + index * 0.35;
  const growTime = 24 + Math.random() * 14;
  const swayTime = 4.5 + Math.random() * 2.4;

  flower.style.setProperty("--x", `${Math.max(1, Math.min(98, spread + jitter))}%`);
  flower.style.setProperty("--stem-height", `${stemHeight.toFixed(0)}px`);
  flower.style.setProperty("--hue", `${hue.toFixed(0)}`);
  flower.style.setProperty("--delay", `${delay.toFixed(2.5)}s`);
  flower.style.setProperty("--grow-time", `${growTime.toFixed(2.5)}s`);
  flower.style.setProperty("--sway-time", `${swayTime.toFixed(2.5)}s`);

  flower.innerHTML = `
    <div class="stem"></div>
    <div class="leaf leaf-left"></div>
    <div class="leaf leaf-right"></div>
    <div class="rose-bloom">
      <span class="petal petal-1"></span>
      <span class="petal petal-2"></span>
      <span class="petal petal-3"></span>
      <span class="petal petal-4"></span>
      <span class="petal petal-5"></span>
      <span class="petal petal-core"></span>
    </div>
  `;

  return flower;
}

function getFlowerCount() {
  const width = window.innerWidth;
  if (width <= 599) return 10;
  if (width <= 1023) return 14;
  return 18;
}

function seedFlowers() {
  const count = getFlowerCount();
  flowersRoot.innerHTML = "";
  for (let i = 0; i < count; i += 1) {
    flowersRoot.appendChild(createFlower(i, count));
  }
}

seedFlowers();

let resizeTimer;
window.addEventListener("resize", () => {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(seedFlowers, 220);
});

window.addEventListener("hashchange", applyMessageFromUrl);
window.addEventListener("popstate", applyMessageFromUrl);

applyMessageFromUrl();
