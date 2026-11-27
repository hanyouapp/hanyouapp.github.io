const switches = document.querySelector(".switches");
const screenButtons = Array.from(switches.querySelectorAll("button"));
const heroCaption = document.querySelector(".hero-caption");
switches.hidden = false;
screenButtons.forEach((button) => {
  button.addEventListener("click", () => {
    screenButtons.forEach((option) => {
      const selected = option === button;
      option.setAttribute("aria-pressed", String(selected));
      const slide = document.getElementById(option.getAttribute("aria-controls"));
      slide.hidden = !selected;
      if (selected) heroCaption.textContent = slide.dataset.caption;
    });
  });
});

const gallery = Array.from(document.querySelectorAll(".screen-link, .news-enlarge, .chapter-shot-link"));
const dialog = document.querySelector("dialog");
if (typeof dialog.showModal === "function") {
  const image = dialog.querySelector(".full-shot");
  const imageFrame = dialog.querySelector(".dialog-image");
  const original = dialog.querySelector(".original-image");
  const title = dialog.querySelector("h2");
  const caption = dialog.querySelector(".dialog-caption");
  const counter = dialog.querySelector(".counter");
  let current = 0;

  function showImage(index) {
    current = (index + gallery.length) % gallery.length;
    const link = gallery[current];
    image.src = link.href;
    original.href = link.href;
    imageFrame.scrollTop = 0;
    image.alt = link.querySelector("img").alt;
    title.textContent = link.dataset.title;
    const description = document.getElementById(link.getAttribute("aria-describedby"));
    caption.textContent = description.querySelector("p")?.textContent || description.textContent.trim();
    counter.textContent = (current + 1) + " of " + gallery.length;
  }

  gallery.forEach((link, index) => {
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      showImage(index);
      dialog.showModal();
    });
  });

  dialog.querySelector(".close").addEventListener("click", () => dialog.close());
  dialog.querySelectorAll("[data-step]").forEach((button) => {
    button.addEventListener("click", () => showImage(current + Number(button.dataset.step)));
  });
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      showImage(current + (event.key === "ArrowLeft" ? -1 : 1));
    }
  });
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
}

const rankPicker = document.querySelector(".rank-picker");
const rankArt = document.getElementById("rank-art");
const rankCaption = document.getElementById("rank-caption");

function displayCompanion(option) {
  rankArt.src = option.labels[0].querySelector("img").src;
  rankArt.alt = option.dataset.rank + " study companion";
  rankCaption.querySelector("strong").textContent = option.dataset.rank;
  rankCaption.querySelector("span").textContent = "Level " + option.dataset.level;
}

rankPicker.addEventListener("change", (event) => {
  if (event.target.matches('input[name="study-rank"]')) displayCompanion(event.target);
});
displayCompanion(rankPicker.querySelector("input:checked"));
rankPicker.hidden = false;

const demoPreview = document.querySelector(".demo-preview");
demoPreview?.addEventListener("click", (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const player = document.getElementById("demo-embed").content.firstElementChild.cloneNode(true);
  demoPreview.replaceWith(player);
  player.focus();
});
