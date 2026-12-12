// ===== НАСТРОЙКИ: меняйте только этот блок =====
const CONFIG = {
  api: "https://5-129-220-104.sslip.io",  // адрес сервера бота (PUBLIC_URL из .env)
  docs: {       // ссылки на опубликованные документы
    offer: "https://amir930613.github.io/hadj/kanal/offer.html",
    privacy: "https://amir930613.github.io/hadj/kanal/privacy.html",
    consent: "https://amir930613.github.io/hadj/kanal/consent.html"
  },
  contact: "arabia_sahla_support",  // ник поддержки в Telegram без @
  botLink: "https://t.me/arabia_sahla_bot",  // ссылка на бота
  defaultPlan: "m3"
};
// ================================================

// Должны совпадать с PLANS в боте (bot/plans.py) и с тарифами в оферте
const PLANS = [
  { id: "m1",  name: "1 месяц",   months: 1,  price: 1490,  every: "каждые 30 дней" },
  { id: "m3",  name: "3 месяца",  months: 3,  price: 3990,  every: "каждые 90 дней" },
  { id: "m6",  name: "6 месяцев", months: 6,  price: 7490,  every: "каждые 180 дней" },
  { id: "m12", name: "1 год",     months: 12, price: 13990, every: "каждые 365 дней" }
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
  $("#auto-text").textContent = "Списывать " + money(p.price) + " " + p.every;
  $("#pay-how").textContent = wantsAuto()
    ? "Оплатите картой через сервис «Продамус»: карта сохранится для автопродления. После оплаты пришлём ссылку " +
      "на закрытый канал. За день до каждого списания бот напомнит о нём."
    : payHowDefault;
  updatePayButton();
}
function updatePayButton() {
  $("#pay-btn").disabled = !($("#c-offer").checked && $("#c-pd").checked);
}
["#c-offer", "#c-pd"].forEach(id => $(id).addEventListener("change", updatePayButton));

/* ---------- Автопродление ---------- */
// Галочка автопродления появляется, только когда сервер бота сообщил, что умеет
// автосписания (поле autorenew_available в /api/me). Пока не умеет, оплата разовая.
const payHowDefault = $("#pay-how").textContent;
let me = null;  // последний ответ /api/me
const autoAvailable = () => !!(me && me.autorenew_available);
const wantsAuto = () => autoAvailable() && !me.autorenew && $("#c-auto").checked;
$("#c-auto").addEventListener("change", () => {
  updatePay();
  if (inTelegram) tg.HapticFeedback.selectionChanged();
});

function autoLine(s) {
  if (!s.autorenew) return "Автопродление выключено: за день до конца срока бот напомнит о продлении.";
  const sum = s.next_sum ? money(s.next_sum) : "оплату по тарифу";
  const when = s.next_charge || s.until;
  return "Автопродление включено: " + when + " спишем " + sum + ". За день до списания бот напомнит.";
}
function renderAuto() {
  const on = !!(me && me.active && me.autorenew);
  // если автопродление уже включено, второе не оформляем, чтобы не было двойных списаний
  $("#auto-row").hidden = !autoAvailable() || on;
  if ($("#auto-row").hidden) $("#c-auto").checked = false;
  $("#auto-box").hidden = !on;
  if (on) $("#auto-box-text").textContent = "Следующее списание: " +
    (me.next_sum ? money(me.next_sum) + ", " : "") + (me.next_charge || me.until) +
    ". За день до него бот напомнит. Доступ оплачен до " + me.until + ".";
  updatePay();
}
function cancelAuto() {
  if (!canUseApi()) { toast("Откройте приложение через бота в Telegram"); return; }
  const until = me && me.until ? " до " + me.until : " до конца оплаченного срока";
  tg.showConfirm("Отменить автопродление? Деньги больше списываться не будут, доступ к каналу останется" + until +
    ". Включить снова можно при следующей оплате.", async ok => {
    if (!ok) return;
    try {
      await api("/api/cancel");
      tg.HapticFeedback.notificationOccurred("success");
      toast("Автопродление отменено");
    } catch (e) {
      if (e instanceof NetError) { toast("Отменим в боте"); openBot("status"); }
      else toast(e.message);
    }
    loadStatus();
  });
}
document.querySelectorAll("[data-cancel-auto]").forEach(b => b.addEventListener("click", cancelAuto));

/* ---------- Сервер бота ---------- */
// Сервер может быть недоступен, например у человека включён VPN. Тогда помечаем ошибку
// как сетевую, и приложение отправляет человека в бота: бот работает через Telegram.
class NetError extends Error {}
async function api(path, body = {}) {
  let r;
  try {
    r = await fetch(CONFIG.api.replace(/\/+$/, "") + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.assign({}, body, { initData: tg.initData })),
      signal: AbortSignal.timeout ? AbortSignal.timeout(10000) : undefined
    });
  } catch (e) { throw new NetError("Нет связи с сервером"); }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "Сервер не отвечает, попробуйте позже");
  return data;
}
const canUseApi = () => inTelegram && !!CONFIG.api;
const openBot = start => tg.openTelegramLink(CONFIG.botLink + "?start=" + start);

$("#pay-btn").addEventListener("click", async () => {
  if (!inTelegram) { toast("Откройте приложение через бота в Telegram"); return; }
  if (!CONFIG.api) { toast("Оплата ещё не подключена"); return; }
  if (!$("#c-offer").checked || !$("#c-pd").checked) { toast("Отметьте согласие с офертой и на обработку данных"); return; }
  const btn = $("#pay-btn");
  const label = btn.textContent;
  btn.disabled = true; btn.textContent = "Создаём платёж…";
  tg.HapticFeedback.impactOccurred("light");
  const autorenew = wantsAuto();
  try {
    const consents = { offer: true, pd: true };
    if (autorenew) consents.recurrent = true;  // отдельное согласие на автосписания
    const { url } = await api("/api/pay", { plan: current, autorenew, consents });
    tg.openLink(url);
    waitForPayment();
  } catch (e) {
    if (e instanceof NetError) {
      toast("Продолжим оплату в боте");
      openBot("pay_" + current + (autorenew ? "_auto" : ""));
    } else toast(e.message);
  } finally {
    btn.textContent = label; updatePayButton();
  }
});
renderPlans(); updatePay();

/* ---------- Статус подписки ---------- */
const stDefaultText = $("#st-text").textContent;
const stBtnDefault = $("#st-btn").textContent;
async function loadStatus() {
  if (!canUseApi()) return false;
  let s;
  try { s = await api("/api/me"); } catch (e) {
    if (e instanceof NetError) {
      $("#st-label").textContent = "Не удалось проверить подписку";
      $("#st-text").textContent = "Нет связи с сервером. Если включён VPN, выключите его и откройте приложение заново, " +
        "или посмотрите подписку в боте.";
      $("#st-cancel").textContent = "Открыть подписку в боте";
      $("#st-cancel").dataset.mode = "bot";
      $("#st-cancel").hidden = false;
    }
    return false;
  }
  me = s;
  renderAuto();
  $("#st-cancel").textContent = "Отменить автопродление";
  $("#st-cancel").dataset.mode = "";
  $("#st-cancel").hidden = !(s.active && s.autorenew);
  if (!s.active) {
    $("#st-label").textContent = "Подписка не оформлена";
    $("#st-text").textContent = stDefaultText;
    $("#st-btn").textContent = stBtnDefault;
    return false;
  }
  $("#st-label").textContent = "Подписка активна";
  $("#st-text").textContent = "Тариф «" + s.plan + "», доступ до " + s.until + ". " + autoLine(s);
  $("#st-btn").textContent = "Продлить заранее";
  return true;
}
// После перехода на оплату приложение остаётся открытым в фоне, и на Android
// оно не узнаёт о возвращении пользователя. Поэтому несколько минут спрашиваем сервер сами.
// Оплата прошла, когда подписка активна и изменился срок или автопродление:
// иначе при продлении заранее «успех» показывался бы сразу, до оплаты.
const snapshot = () => me ? me.active + "|" + me.until + "|" + me.autorenew : "";
let payWatch;
function waitForPayment() {
  clearInterval(payWatch);
  const started = Date.now();
  const before = snapshot();
  payWatch = setInterval(async () => {
    if (Date.now() - started > 5 * 60 * 1000) { clearInterval(payWatch); return; }
    if (await loadStatus() && snapshot() !== before) {
      clearInterval(payWatch); go("home"); toast("Оплата прошла, подписка активна");
    }
  }, 4000);
}
$("#st-cancel").addEventListener("click", () => {
  if ($("#st-cancel").dataset.mode === "bot") { openBot("status"); return; }
  cancelAuto();
});
document.addEventListener("visibilitychange", () => { if (!document.hidden) loadStatus(); });
if (inTelegram) { try { tg.onEvent("activated", loadStatus); } catch (e) {} }
loadStatus();

/* ---------- Промокод и подарок — в боте ---------- */
document.querySelectorAll("[data-bot]").forEach(a => a.addEventListener("click", e => {
  e.preventDefault();
  if (!inTelegram) { toast("Откройте приложение через бота в Telegram"); return; }
  openBot(a.dataset.bot);
}));

/* ---------- Документы ---------- */
document.querySelectorAll("[data-doc]").forEach(a => a.addEventListener("click", e => {
  e.preventDefault();
  const url = CONFIG.docs[a.dataset.doc];
  if (!url) { toast("Документ ещё не опубликован"); return; }
  openLink(url);
}));

/* ---------- Пригласить ---------- */
const shareText = "Учу арабский с Хавой: чтение, аяты с переводом, дуа, намаз. Присоединяйся!";
// личная ссылка: за друга, который оплатит подписку, бот добавит +7 дней
const myLink = () => CONFIG.botLink + (user && user.id ? "?start=ref_" + user.id : "");
$("#share-btn").addEventListener("click", () => {
  if (!CONFIG.botLink) { toast("Ссылка на бота ещё не добавлена"); return; }
  openLink("https://t.me/share/url?url=" + encodeURIComponent(myLink()) + "&text=" + encodeURIComponent(shareText));
});
$("#copy-btn").addEventListener("click", async () => {
  if (!CONFIG.botLink) { toast("Ссылка на бота ещё не добавлена"); return; }
  try { await navigator.clipboard.writeText(myLink()); toast("Ссылка скопирована"); }
  catch (e) { toast(myLink()); }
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
