const examples = document.querySelector(".examples-grid");
const cards = [...examples.children];
const controls = document.querySelector(".examples-controls");
const previous = controls.querySelector('[data-example-step="-1"]');
const next = controls.querySelector('[data-example-step="1"]');
let destination = null;

function updateControls() {
  const end = examples.scrollWidth - examples.clientWidth;
  const left = examples.scrollLeft;
  if (destination !== null && Math.abs(destination - left) <= 1) destination = null;

  const position = destination ?? left;
  controls.hidden = end <= 1;
  previous.disabled = position <= 1;
  next.disabled = position >= end - 1;
}

function resetDestination() {
  destination = null;
  updateControls();
}

function moveByCard(direction) {
  if (cards.length < 2) return;

  const width = cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
  const index = Math.round((destination ?? examples.scrollLeft) / width);
  const end = examples.scrollWidth - examples.clientWidth;
  destination = Math.min(end, Math.max(0, (index + direction) * width));
  examples.scrollTo({ left: destination });
  updateControls();
}

previous.addEventListener("click", () => moveByCard(-1));
next.addEventListener("click", () => moveByCard(1));
examples.addEventListener("scroll", updateControls, { passive: true });
examples.addEventListener("scrollend", resetDestination);
examples.addEventListener("pointerdown", resetDestination, { passive: true });
examples.addEventListener("wheel", resetDestination, { passive: true });
new ResizeObserver(resetDestination).observe(examples);
updateControls();

examples.addEventListener("keydown", event => {
  if (event.target !== examples || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  moveByCard(event.key === "ArrowRight" ? 1 : -1);
});

const cardVisibility = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) {
      entry.target.querySelectorAll("video").forEach(video => video.pause());
    }
  }
}, { root: examples });
cards.forEach(card => cardVisibility.observe(card));

const gallery = document.querySelector("#examples");
gallery.addEventListener("play", event => {
  const active = event.target;
  if (!(active instanceof HTMLVideoElement)) return;

  for (const video of gallery.querySelectorAll("video")) {
    if (video !== active && !video.paused) video.pause();
  }
}, true);

const videoWindow = document.querySelector("#video-window");
const videoTitle = document.querySelector("#video-title");
const expandTemplate = document.querySelector("#expand-example");

// Keep the same player, including its position, volume and selected captions.
function movePlayer(video, parent) {
  if (parent.moveBefore) {
    parent.moveBefore(video, null);
  } else {
    const playing = !video.paused;
    parent.append(video);
    if (playing && video.paused) video.play().catch(() => {});
  }
}

for (const video of examples.querySelectorAll("video")) {
  const figure = video.closest("figure");
  const caption = figure.querySelector("figcaption");
  const title = figure.closest("article").querySelector("h3").textContent;
  const version = caption.textContent.trim();
  const expand = expandTemplate.content.firstElementChild.cloneNode(true);
  expand.setAttribute("aria-label", `Увеличить видео — ${video.getAttribute("aria-label")}`);
  caption.prepend(expand);
  expand.addEventListener("click", () => {
    videoTitle.textContent = `${version} — ${title}`;
    const cover = new Image();
    cover.alt = "";
    cover.className = "example-player";
    if (video.poster) cover.src = video.poster;
    videoWindow.showModal();
    movePlayer(video, videoWindow);
    figure.append(cover);
    videoWindow.addEventListener("close", () => {
      cover.remove();
      movePlayer(video, figure);
      expand.focus({ preventScroll: true });
    }, { once: true });
  });
}

videoWindow.querySelector("button").addEventListener("click", () => videoWindow.close());
videoWindow.addEventListener("click", event => {
  if (event.target === videoWindow) videoWindow.close();
});

const address = document.querySelector(".contact-link");
const copyButton = document.querySelector(".copy-email");
const copyMessage = document.querySelector(".copy-message");
let messageTimer;

copyButton.hidden = false;
copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(address.textContent.trim());
    copyButton.classList.add("copied");
    copyMessage.textContent = "Адрес скопирован";
  } catch {
    // Local files and some browsers can restrict clipboard access.
    copyButton.classList.remove("copied");
    window.getSelection()?.selectAllChildren(address);
    copyMessage.textContent = "Скопируйте адрес вручную";
  }
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => {
    copyButton.classList.remove("copied");
    copyMessage.textContent = "";
  }, 3000);
});
