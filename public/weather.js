const ticker = document.querySelector(".ticker");
const track = ticker.querySelector(".track");
const bar = ticker.parentElement;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const text = (zh, en) => document.documentElement.lang === "en" ? en : zh;
const cities = [
  ["北京", "Beijing", 39.90, 116.41],
  ["上海", "Shanghai", 31.23, 121.47],
  ["广州", "Guangzhou", 23.13, 113.26],
  ["成都", "Chengdu", 30.57, 104.07],
  ["杭州", "Hangzhou", 30.27, 120.15],
  ["武汉", "Wuhan", 30.59, 114.31],
  ["西安", "Xi’an", 34.27, 108.94],
  ["昆明", "Kunming", 25.04, 102.71],
  ["厦门", "Xiamen", 24.48, 118.09],
  ["哈尔滨", "Harbin", 45.76, 126.64]
];
const fortunes = [
  ["大吉", "宜挑战新纪录", "Great luck", "Go for a new high score"],
  ["小吉", "宜约好友开一局", "Good luck", "Play a round with a friend"],
  ["中吉", "宜探索隐藏路线", "Very lucky", "Look for a hidden path"],
  ["吉", "宜把灵感画下来", "Lucky", "Sketch out an idea"],
  ["大吉", "宜重试卡住的那一关", "Great luck", "Retry that tricky level"],
  ["小吉", "宜出门散步", "Good luck", "Take a walk"],
  ["吉", "宜听一张新专辑", "Lucky", "Try a new album"],
  ["中吉", "宜给老朋友发消息", "Very lucky", "Catch up with an old friend"],
  ["小吉", "宜放慢节奏", "Good luck", "Take it slow"],
  ["大吉", "宜开启新存档", "Great luck", "Start a new adventure"]
];

function dailyFortune() {
  const now = new Date();
  const day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
  const [luck, tip, luckEn, tipEn] = fortunes[day % fortunes.length];
  return [text("今日运势 " + luck, "Today's luck · " + luckEn), text(tip, tipEn)];
}

let local;
let reports = [];
let refreshTimer;
let loading = true;
let scrolling;

function updatePlayback() {
  if (!scrolling) return;
  scrolling.playbackRate = reducedMotion.matches ? 0.6 : 1;
  const hovered = matchMedia("(hover: hover)").matches && bar.matches(":hover");
  if (hovered || bar.querySelector(":focus-visible")) {
    scrolling.pause();
  } else {
    // Tabbing to an offscreen city can scroll the clipped container.
    ticker.scrollLeft = 0;
    scrolling.play();
  }
}

// A retry can replace the hovered button before it receives a mouseleave.
document.addEventListener("mouseover", updatePlayback);
bar.addEventListener("mouseleave", updatePlayback);
bar.addEventListener("focusin", updatePlayback);
bar.addEventListener("focusout", () => queueMicrotask(updatePlayback));
reducedMotion.addEventListener("change", updatePlayback);

function condition(code) {
  if (code === 0) return text("晴", "Clear");
  if (code === 1) return text("晴间少云", "Mostly clear");
  if (code === 2) return text("多云", "Partly cloudy");
  if (code === 3) return text("阴", "Overcast");
  if (code === 45 || code === 48) return text("雾", "Fog");
  if ([56, 57, 66, 67].includes(code)) return text("冻雨", "Freezing rain");
  if ([51, 53, 55].includes(code)) return text("毛毛雨", "Drizzle");
  if ([61, 63, 65].includes(code)) return text("雨", "Rain");
  if ([71, 73, 75, 77].includes(code)) return text("雪", "Snow");
  if ([80, 81, 82].includes(code)) return text("阵雨", "Showers");
  if ([85, 86].includes(code)) return text("阵雪", "Snow showers");
  if ([95, 96, 99].includes(code)) return text("雷暴", "Thunderstorm");
  return "";
}

function weatherMessage(index) {
  const { city, current } = reports[index] || { city: local };
  const message = document.createElement("div");
  message.className = "message";
  if (current) message.dataset.index = index;
  const name = city && (text(city[0], city[1]) || city[0] || city[1]);
  if (name) {
    const source = document.createElement("a");
    source.href = "https://open-meteo.com/";
    source.target = "_blank";
    source.rel = "noopener";
    source.title = text("天气数据来自 Open-Meteo", "Weather data by Open-Meteo");
    source.textContent = name;
    message.append(source);
  }
  const fields = [];
  if (current) {
    fields.push(
      condition(current.weather_code),
      current.temperature_2m + "°C",
      text("体感 ", "Feels like ") + current.apparent_temperature + "°C",
      text("湿度 ", "Humidity ") + current.relative_humidity_2m + "%",
      text("风速 ", "Wind ") + current.wind_speed_10m + " km/h",
      text("当地时间 ", "Local time ") + current.time.slice(11, 16)
    );
  }
  fields.push(...dailyFortune());
  for (const value of fields.filter(Boolean)) {
    const span = document.createElement("span");
    span.textContent = value;
    message.append(span);
  }
  if (!current && !loading) {
    const retry = document.createElement("button");
    retry.textContent = text("天气暂不可用，点击重试", "Weather unavailable. Retry");
    retry.addEventListener("click", loadWeather);
    message.append(retry);
  }
  return message;
}

// Queue enough full reports to keep the right edge filled during each pass.
function scrollNext() {
  scrolling?.cancel();
  if (!ticker.clientWidth) return;
  const first = track.firstElementChild;
  const width = first.getBoundingClientRect().width;
  if (!width) return;
  while (track.offsetWidth < ticker.clientWidth + width) {
    const last = Number(track.lastElementChild.dataset.index);
    const choices = Math.max(0, reports.length - 1);
    let index = Math.floor(Math.random() * choices);
    if (choices && index >= last) index++;
    track.append(weatherMessage(index));
  }
  // Advance one column at a time, like the lights on a station display.
  const pitch = parseFloat(getComputedStyle(track).getPropertyValue("--pitch"));
  const columns = Math.max(1, Math.round(width / pitch));
  scrolling = track.animate(
    [{ transform: "translateX(0)" }, { transform: `translateX(-${width}px)` }],
    { duration: columns * 1000 / 18, easing: `steps(${columns})`, fill: "forwards" }
  );
  updatePlayback();
  scrolling.onfinish = () => {
    if (first !== track.firstElementChild) return;
    first.remove();
    scrollNext();
  };
}

function renderWeather() {
  scrolling?.cancel();
  if (local) translateCity(local);
  const previous = Number(track.firstElementChild?.dataset.index);
  const index = reports[previous] ? previous : Math.floor(Math.random() * reports.length);
  ticker.scrollLeft = 0;
  track.replaceChildren(weatherMessage(index));
  scrollNext();
}

new ResizeObserver(scrollNext).observe(ticker);
document.fonts.ready.then(scrollNext);

async function translateCity(city) {
  const index = text(0, 1);
  if (city[index] !== undefined) return;
  city[index] = ""; // Keep a second render from starting the same lookup.
  const params = new URLSearchParams({
    latitude: city[2],
    longitude: city[3],
    localityLanguage: text("zh", "en")
  });
  try {
    const response = await fetch("https://api.bigdatacloud.net/data/reverse-geocode-client?" + params, {
      signal: AbortSignal.timeout(4500),
      referrerPolicy: "no-referrer",
      credentials: "omit"
    });
    if (!response.ok) throw new Error("City lookup unavailable");
    const data = await response.json();
    city[index] = data.city || data.locality || undefined;
    if (city[index] && city === local && index === text(0, 1)) renderWeather();
  } catch {
    // Retry the name on the next render without changing the forecast location.
    city[index] = undefined;
  }
}

async function fetchReports(places) {
  const fields = ["temperature_2m", "apparent_temperature", "relative_humidity_2m", "weather_code", "wind_speed_10m"];
  const params = new URLSearchParams({
    latitude: places.map(city => city[2]).join(","),
    longitude: places.map(city => city[3]).join(","),
    current: fields.join(","),
    timezone: "auto"
  });
  const response = await fetch("https://api.open-meteo.com/v1/forecast?" + params, {
    signal: AbortSignal.timeout(12000),
    referrerPolicy: "no-referrer",
    credentials: "omit"
  });
  if (!response.ok) throw new Error("Weather service unavailable");
  const data = await response.json();
  const rows = Array.isArray(data) ? data : [data];
  const valid = rows.map((row, i) => ({ city: places[i], current: row?.current }))
    .filter(({ city, current }) => city && current?.time && fields.every(key => Number.isFinite(current[key])));
  if (!valid.length) throw new Error("Incomplete weather data");
  return valid;
}

async function loadWeather() {
  const requested = local;
  clearTimeout(refreshTimer);
  loading = true;
  // Start both requests together, but let the city name lead the first forecast.
  const cityReady = requested && translateCity(requested);
  if (!reports.length) renderWeather();
  try {
    const fresh = await fetchReports(requested ? [requested] : cities);
    await cityReady;
    if (requested !== local) return;
    reports = fresh;
  } catch {
    if (requested !== local) return;
    reports = [];
  }
  loading = false;
  renderWeather();
  refreshTimer = setTimeout(loadWeather, reports.length ? 900000 : 60000);
}

renderWeather();
if (navigator.geolocation) {
  // A browser may leave its permission prompt unanswered indefinitely.
  let started = false;
  function fallback() {
    if (started) return;
    started = true;
    loadWeather();
  }
  const pending = setTimeout(fallback, 5000);
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    clearTimeout(pending);
    // Coordinates alone are enough to switch from random cities to local weather.
    local = [undefined, undefined, coords.latitude.toFixed(1), coords.longitude.toFixed(1)];
    reports = [];
    loadWeather();
  }, () => {
    clearTimeout(pending);
    fallback();
  }, { timeout: 10000, maximumAge: 300000 });
} else {
  loadWeather();
}
