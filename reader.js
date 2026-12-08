const book = document.querySelector("#book");
const left = document.querySelector("#left");
const right = document.querySelector("#right");
const leaf = document.querySelector("#leaf");
const front = leaf.querySelector(".front img");
const back = leaf.querySelector(".back img");
const previous = document.querySelector("#previous");
const next = document.querySelector("#next");
const counter = document.querySelector("#counter");
const soundtrack = document.querySelector("#soundtrack");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const spreads = [[null, 0]];
for (let index = 1; index < comicPages.length; index += 2) {
  spreads.push([index, index + 1 < comicPages.length ? index + 1 : null]);
}

let current = 0;
let turn = null;
let soundtrackStarted = false;

if (comicSoundtrack) soundtrack.src = comicSoundtrack;

function startSoundtrack() {
  if (!comicSoundtrack || soundtrackStarted) return;
  soundtrackStarted = true;
  document.querySelector("#music").hidden = false;
  soundtrack.volume = .45;
  soundtrack.play().catch(() => {
    // The visible player also supports starting playback manually.
  });
}

function setImage(image, index) {
  image.hidden = index === null;
  if (index === null) {
    image.removeAttribute("src");
    image.alt = "";
    return;
  }
  image.src = comicPages[index];
  image.alt = index === 0 ? "Kapak" : `Çizgi roman, sayfa ${index}`;
}

function showSpread(spread) {
  setImage(left.firstElementChild, spread[0]);
  setImage(right.firstElementChild, spread[1]);
}

function updateNavigation() {
  const [first, last] = spreads[current];
  previous.disabled = current === 0;
  next.disabled = current === spreads.length - 1;
  counter.textContent = current === 0 ? "Kapak" : `${first}–${last} / ${comicPages.length - 1}`;
  for (const spread of [spreads[current - 1], spreads[current + 1]]) {
    spread?.filter((index) => index !== null).forEach((index) => {
      new Image().src = comicPages[index];
    });
  }
}

function startTurn(direction) {
  const target = current + direction;
  if (turn || !spreads[target]) return false;
  const forward = direction === 1;
  const [oldLeft, oldRight] = spreads[current];
  const [newLeft, newRight] = spreads[target];
  turn = { direction, target, progress: 0 };
  setImage(front, forward ? oldRight : oldLeft);
  setImage(back, forward ? newLeft : newRight);
  showSpread(forward ? [oldLeft, newRight] : [newLeft, oldRight]);
  leaf.classList.toggle("forward", forward);
  book.classList.add("turning");
  leaf.hidden = false;
  draw(0);
  return true;
}

function rotation(progress) {
  return `rotateY(${-turn.direction * progress * 180}deg)`;
}

function bookOffset(progress) {
  if (current === 0) return `translateX(${-25 * (1 - progress)}%)`;
  if (turn.target === 0) return `translateX(${-25 * progress}%)`;
  return "translateX(0%)";
}

function draw(progress) {
  leaf.style.transform = rotation(progress);
  book.style.transform = bookOffset(progress);
}

async function settle(commit) {
  if (!turn || turn.settling) return;
  turn.settling = true;
  if (commit && current === 0 && turn.direction === 1) startSoundtrack();
  const end = commit ? 1 : 0;
  if (!reducedMotion.matches) {
    const options = { duration: 300 * Math.abs(end - turn.progress) + 90, easing: "ease-out", fill: "forwards" };
    const animations = [
      leaf.animate([{transform: rotation(turn.progress)}, {transform: rotation(end)}], options),
      book.animate([{transform: bookOffset(turn.progress)}, {transform: bookOffset(end)}], options),
    ];
    await Promise.allSettled(animations.map((animation) => animation.finished));
    draw(end);
    animations.forEach((animation) => animation.cancel());
  }
  if (commit) current = turn.target;
  showSpread(spreads[current]);
  leaf.hidden = true;
  book.classList.toggle("closed", current === 0);
  book.classList.remove("turning", "dragging");
  book.style.removeProperty("transform");
  turn = null;
  updateNavigation();
}

function go(direction) {
  if (startTurn(direction)) void settle(true);
}

book.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0 || turn) return;
  const sheet = event.target.closest(".sheet");
  if (!sheet) return;
  const width = sheet.getBoundingClientRect().width;
  if (!startTurn(sheet === right ? 1 : -1)) return;
  Object.assign(turn, { pointer: event.pointerId, startX: event.clientX, width });
  book.setPointerCapture(event.pointerId);
  book.classList.add("dragging");
});

book.addEventListener("pointermove", (event) => {
  if (!turn || turn.pointer !== event.pointerId || turn.settling) return;
  const distance = (turn.startX - event.clientX) * turn.direction;
  turn.progress = Math.max(0, Math.min(1, distance / turn.width));
  if (!reducedMotion.matches) draw(turn.progress);
});

book.addEventListener("pointerup", (event) => {
  if (turn?.pointer === event.pointerId) void settle(turn.progress >= .3);
});

for (const type of ["pointercancel", "lostpointercapture"]) {
  book.addEventListener(type, (event) => {
    if (turn?.pointer === event.pointerId) void settle(false);
  });
}

previous.addEventListener("click", () => go(-1));
next.addEventListener("click", () => go(1));
document.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.repeat) return;
  if (event.key === "ArrowLeft") go(-1);
  if (event.key === "ArrowRight") go(1);
});

updateNavigation();
