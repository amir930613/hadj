// ===== НАСТРОЙКИ: меняйте только этот блок =====
const CONFIG = {
  // Ссылки на оплату из Продамуса — по одной на каждый тариф
  pay: {
    m1: "",   // 1 месяц, 1 900 ₽
    m3: "",   // 3 месяца, 4 900 ₽
    m6: "",   // 6 месяцев, 9 900 ₽
    m12: ""   // 1 год, 19 900 ₽
  },
  contact: "",  // ник поддержки в Telegram без @
  botLink: "",  // ссылка на бота, например "https://t.me/arabic_khava_bot"
  defaultPlan: "m3"
};
// ================================================

const PLANS = [
  { id: "m1",  name: "1 месяц",   months: 1,  price: 1900 },
  { id: "m3",  name: "3 месяца",  months: 3,  price: 4900 },
  { id: "m6",  name: "6 месяцев", months: 6,  price: 9900 },
  { id: "m12", name: "1 год",     months: 12, price: 19900 }
];

const PHRASES = [
  { tag: "Обряды", ar: "لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ", tr: "Ляббайка Аллахумма ляббайк", ru: "Вот я перед Тобой, о Аллах, вот я перед Тобой" },
  { tag: "Дуа", ar: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ", tr: "Раббана атина фид-дунья хасанатан ва филь-ахырати хасанатан ва кына ‘азабан-нар", ru: "Господь наш, даруй нам благо в этом мире и благо в Последней жизни и защити нас от мучений Огня (2:201)" },
  { tag: "Обряды", ar: "بِسْمِ اللَّهِ، اللَّهُ أَكْبَرُ", tr: "Бисмилляхи, Аллаху акбар", ru: "С именем Аллаха, Аллах велик" },
  { tag: "Приветствие", ar: "السَّلَامُ عَلَيْكُمْ", tr: "Ас-саляму ‘алейкум", ru: "Мир вам" },
  { tag: "Вежливость", ar: "شُكْرًا جَزِيلًا", tr: "Шукран джазилян", ru: "Большое спасибо" },
  { tag: "В мечети", ar: "أَيْنَ بَابُ الْمَلِكِ فَهْد؟", tr: "Айна баб аль-Малик Фахд?", ru: "Где ворота короля Фахда?" },
  { tag: "На рынке", ar: "بِكَمْ هٰذَا؟", tr: "Бикам хаза?", ru: "Сколько это стоит?" },
  { tag: "Знакомство", ar: "أَنَا مِنْ رُوسِيَا", tr: "Ана мин Русия", ru: "Я из России" }
];

const tg = window.Telegram && window.Telegram.WebApp;
const inTelegram = !!(tg && tg.initData);
const money = n => n.toLocaleString("ru-RU").replace(/\u00a0/g, "\u202f") + " ₽";
const $ = s => document.querySelector(s);

/* ---------- Сообщения ---------- */
let toastTimer;
function toast(text) {
  const t = $("#toast");
  t.textContent = text; t.classList.add("is-on");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("is-on"), 2600);
}
function openLink(url) {
  if (inTelegram) {
    if (url.startsWith("https://t.me/")) tg.openTelegramLink(url); else tg.openLink(url);
  } else window.open(url, "_blank", "noopener");
}

/* ---------- Разделы ---------- */
function go(id, anchor) {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("is-active", s.id === id));
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("is-active", t.dataset.go === id));
  if (inTelegram) tg.HapticFeedback.selectionChanged();
  if (anchor) {
    const el = document.getElementById(anchor);
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    el.classList.add("is-flash"); setTimeout(() => el.classList.remove("is-flash"), 1400);
  } else window.scrollTo(0, 0);
}
document.querySelectorAll("[data-go]").forEach(b =>
  b.addEventListener("click", () => go(b.dataset.go, b.dataset.anchor)));

/* ---------- Приветствие ---------- */
const user = inTelegram && tg.initDataUnsafe && tg.initDataUnsafe.user;
if (user && user.first_name) $("#hello").textContent = "Ассаляму алейкум, " + user.first_name + "!";

/* ---------- Фраза дня ---------- */
const day = Math.floor(Date.now() / 86400000);
const ph = PHRASES[day % PHRASES.length];
$("#ph-tag").textContent = ph.tag;
$("#ph-ar").textContent = ph.ar;
$("#ph-tr").textContent = ph.tr;
$("#ph-ru").textContent = ph.ru;
$("#ph-play").addEventListener("click", () => {
  if (!("speechSynthesis" in window)) { toast("Аудио недоступно на этом устройстве"); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(ph.ar);
  u.lang = "ar-SA"; u.rate = .8;
  const v = speechSynthesis.getVoices().find(x => x.lang && x.lang.startsWith("ar"));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
  toast("Голос синтезированный. В канале все фразы озвучены живым голосом");
});

/* ---------- Тарифы ---------- */
const base = PLANS[0].price;
let current = CONFIG.defaultPlan;

function renderPlans() {
  $("#plan-list").innerHTML = PLANS.map(p => {
    const perMonth = Math.round(p.price / p.months);
    const save = base * p.months - p.price;
    const sub = p.months === 1 ? "Попробовать" : money(perMonth) + " в месяц";
    return `<button class="plan" type="button" role="radio" aria-checked="${p.id === current}" data-plan="${p.id}">
      <span class="plan__radio" aria-hidden="true"></span>
      <span><span class="plan__name">${p.name}</span><span class="plan__sub">${sub}</span>
      ${save > 0 ? `<span class="plan__save">Экономия ${money(save)}</span>` : ""}</span>
      <span class="plan__price">${money(p.price)}</span>
    </button>`;
  }).join("");
  document.querySelectorAll(".plan").forEach(b => b.addEventListener("click", () => {
    current = b.dataset.plan; renderPlans(); updatePay();
    if (inTelegram) tg.HapticFeedback.selectionChanged();
  }));
}
function updatePay() {
  const p = PLANS.find(x => x.id === current);
  $("#pay-name").textContent = p.name;
  $("#pay-price").textContent = money(p.price);
  $("#pay-btn").textContent = "Оплатить " + money(p.price);
}
$("#pay-btn").addEventListener("click", () => {
  const url = CONFIG.pay[current];
  if (!url) { toast("Ссылка на оплату этого тарифа ещё не добавлена"); return; }
  if (inTelegram) tg.HapticFeedback.impactOccurred("light");
  openLink(url);
});
renderPlans(); updatePay();

/* ---------- Пригласить ---------- */
const shareText = "Учу арабский с Хавой: чтение, аяты с переводом, дуа, намаз. Присоединяйся!";
$("#share-btn").addEventListener("click", () => {
  if (!CONFIG.botLink) { toast("Ссылка на бота ещё не добавлена"); return; }
  openLink("https://t.me/share/url?url=" + encodeURIComponent(CONFIG.botLink) + "&text=" + encodeURIComponent(shareText));
});
$("#copy-btn").addEventListener("click", async () => {
  if (!CONFIG.botLink) { toast("Ссылка на бота ещё не добавлена"); return; }
  try { await navigator.clipboard.writeText(CONFIG.botLink); toast("Ссылка скопирована"); }
  catch (e) { toast(CONFIG.botLink); }
});

/* ---------- Поддержка ---------- */
$("#support-btn").addEventListener("click", () => {
  if (!CONFIG.contact) { toast("Контакт поддержки ещё не добавлен"); return; }
  openLink("https://t.me/" + CONFIG.contact);
});

/* ---------- Telegram ---------- */
if (inTelegram) {
  tg.ready(); tg.expand();
  try { tg.setHeaderColor("#F5EFE4"); tg.setBackgroundColor("#F5EFE4"); tg.setBottomBarColor("#F5EFE4"); } catch (e) {}
}
