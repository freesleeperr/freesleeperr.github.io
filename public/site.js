const menu = document.querySelector(".menu");
const summary = menu.querySelector("summary");
document.addEventListener("click", event => {
  if (!summary.contains(event.target)) menu.open = false;
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.open) {
    menu.open = false;
    summary.focus();
  }
});

const closeTemplate = document.querySelector("#close");
for (const dialog of document.querySelectorAll("dialog")) {
  const close = closeTemplate.content.firstElementChild.cloneNode(true);
  dialog.append(close);
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right ||
        event.clientY < top || event.clientY > bottom) dialog.close();
  });
}
for (const trigger of document.querySelectorAll("[data-panel]")) {
  trigger.setAttribute("aria-haspopup", "dialog");
  trigger.addEventListener("click", () => {
    if (menu.contains(trigger)) summary.focus();
    document.getElementById(trigger.dataset.panel).showModal();
  });
}

const languages = document.querySelectorAll(".languages button");
const copy = document.querySelectorAll("[data-en]");
for (const label of copy) label.dataset.zh = label.textContent;

function setLanguage(lang) {
  document.documentElement.lang = lang;
  const english = lang === "en";
  for (const label of copy) label.textContent = english ? label.dataset.en : label.dataset.zh;
  for (const button of languages) button.setAttribute("aria-pressed", String(lang === button.lang));
  renderWeather();
}
for (const button of languages) {
  button.addEventListener("click", () => setLanguage(button.lang));
}
