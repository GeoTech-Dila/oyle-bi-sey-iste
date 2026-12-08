const comicPages = [
  "pages/cover.jpg",
  ...Array.from({ length: 22 }, (_, index) =>
    `pages/${String(index + 1).padStart(2, "0")}.jpg`),
];

const comicSoundtrack = "media/feelin-good.mp3";
