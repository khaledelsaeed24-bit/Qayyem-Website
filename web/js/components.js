"use strict";
// الهيكل المشترك: القايمة، كارت المكان، آراء تجريبية توضيحية، وحالات فاضية.

// بنجهّز الهيكل من الـ template اللي في index.html، وبنعلّم على الصفحة الحالية
function shell(route, inner) {
  const root = TPL("tpl-shell").firstElementChild;
  root.querySelectorAll(".nav-d a, .bottom a").forEach(a => {
    if (a.getAttribute("href") === route) {
      a.classList.add("on");
      a.setAttribute("aria-current", "page");
    }
  });
  const main = root.querySelector("main");
  if (typeof inner === "string") {
    const box = document.createElement("div");
    box.innerHTML = inner;
    while (box.firstChild) main.append(box.firstChild);
  } else if (inner) {
    main.append(inner);
  }
  return root;
}

function mount(node) {
  const app = $("#app");
  if (typeof node === "string") app.innerHTML = node;
  else app.replaceChildren(node);
  const btn = $("#themeBtn");
  if (btn) btn.onclick = toggleTheme;
  window.scrollTo(0, 0);
  const top = document.querySelector(".top");
  if (top) {
    const onScroll = () => top.classList.toggle("scrolled", window.scrollY > 8);
    window.onscroll = onScroll;
    onScroll();
  }
  const on = document.querySelector("#cc .chip.on");
  if (on && on.parentElement.scrollTo) {
    const box = on.parentElement;
    box.scrollLeft += on.getBoundingClientRect().left - box.getBoundingClientRect().left - box.clientWidth / 2 + on.clientWidth / 2;
  }
}

// أزرار المدن، وبتتحط جوه #cc (محفوظة كما هي)
function cityChips(active, attr = "data-city") {
  return S.meta.cities.map(c => `<button class="chip ${c.id === active ? "on" : ""}" ${attr}="${c.id}">${esc(c.name)}</button>`).join("");
}

const IMGERR = "this.onerror=null;(this.closest('.pc')||this.closest('.li')||this).remove()";

function photo(p, cls = "") {
  if (p.image) return `<img loading="lazy" alt="${esc(p.name)}" src="${esc(p.image)}" onerror="${IMGERR}">`;
  return `<span class="ph-empty">${ICON.pin}</span>`;
}

// عدد التقييمات: بتاعة قيم الأول، ولو مفيش بنعرض عدد تقييمات جوجل
function reviewCount(p) {
  if (p.reviews > 0) return `${p.reviews} تقييم`;
  if (p.google_reviews > 0) return `${p.google_reviews} تقييم على جوجل`;
  return "لسه مفيش تقييم";
}

// شارة تميّز صغيرة بناءً على بيانات التقييم الموجودة بالفعل
function placeHighlight(p) {
  const r = Number(p.rating || 0);
  const total = (Number(p.reviews || 0)) + (Number(p.google_reviews || 0));
  if (r >= 4.6 && total >= 40) return { text: "أعلى تقييماً", cls: "pop-top", icon: "★" };
  if (total >= 100) return { text: "مشهور", cls: "pop-hot", icon: "🔥" };
  if (r >= 4.4) return { text: "مميز", cls: "pop-star", icon: "✦" };
  if (!r) return { text: "جديد", cls: "pop-new", icon: "•" };
  return null;
}

function card(p, idx = 0) {
  const isCafe = p.type === "cafe";
  const pop = placeHighlight(p);
  const delayIdx = Math.min(idx, 8);
  return `<a class="pc ${isCafe ? "pc-cafe" : "pc-rest"}" href="#/place/${p.id}" style="--i:${delayIdx}">
  <div class="ph">
    ${photo(p)}
    <div class="ph-scrim" aria-hidden="true"></div>
    <span class="pc-rating-float">${rt(p)}</span>
    ${pop ? `<span class="pc-pop ${pop.cls}"><i>${pop.icon}</i>${pop.text}</span>` : ""}
    <span class="kind ${isCafe ? "kind-cafe" : "kind-rest"}">${esc(p.type_ar)} · ${esc(p.city_ar)}</span>
  </div>
  <div class="bd">
    <div class="pc-head">
      <h3>${esc(p.name)}</h3>
    </div>
    <div class="ad">${ICON.pin}<span>${esc(p.address)}</span></div>
    ${p.tags && p.tags.length ? `<div class="row pc-tags">${p.tags.slice(0, 3).map((t, ti) => `<span class="tag tag-c${ti % 3}">${esc(t)}</span>`).join("")}</div>` : `<div class="pc-tags-spacer"></div>`}
    <div class="pc-foot">
      <span class="pc-rev">${reviewCount(p)}</span>
      <span class="pc-cta">عرض التفاصيل <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="transform:scaleX(-1)"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
    </div>
  </div></a>`;
}

// كارت تحميل Skeleton بنفس مقاس كارت المكان لتجنب اهتزاز الصفحة
function skeleton(n = 3) {
  const one = `<div class="skel-card" aria-hidden="true">
    <div class="skel-ph shimmer"></div>
    <div class="skel-bd">
      <div class="skel-line w-70 shimmer"></div>
      <div class="skel-line w-90 shimmer"></div>
      <div class="skel-pills"><span class="skel-pill shimmer"></span><span class="skel-pill shimmer"></span></div>
      <div class="skel-foot"><span class="skel-line w-35 shimmer"></span><span class="skel-line w-25 shimmer"></span></div>
    </div>
  </div>`;
  return `<div class="grid">${one.repeat(n)}</div>`;
}

function emptyBox(t, e = "compass") { return `<div class="empty">${ICON[e] || ICON.compass}<span>${esc(t)}</span></div>`; }

// ---------- ألوان الحروف الأولى لصور المعلقين ----------
const AV_PALETTES = ["av-coral", "av-teal", "av-amber", "av-violet", "av-rose", "av-emerald"];
function avatarClass(seed) {
  const s = String(seed || "");
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return AV_PALETTES[h % AV_PALETTES.length];
}

// ---------- آراء تجريبية توضيحية (للعرض فقط، منفصلة عن تقييمات المستخدمين الحقيقية) ----------
const DEMO_CAFE_REVIEWS = [
  { name: "أحمد طارق", initials: "أط", stars: 5, date: "منذ 3 أيام", comment: "القهوة مظبوطة جداً والديكور هادي ومريح، قعدت أذاكر ساعتين ومحدش ضايقني. أكيد هرجع تاني." },
  { name: "سارة محمود", initials: "سم", stars: 5, date: "منذ أسبوع", comment: "الخدمة سريعة والناس ذوق أوي، والأيس لاتيه والديزرت ممتازين والأسعار معقولة مقارنة بالمكان." },
  { name: "يوسف عادل", initials: "يع", stars: 4, date: "14 ديسمبر 2026", comment: "القعدة لطيفة والموسيقى هادية، بس بالليل بيبقى زحمة شوية. أنصح تيجي بدري لو عايز تركز." },
  { name: "ندى حسن", initials: "نح", stars: 5, date: "6 ديسمبر 2026", comment: "الإضاءة والتفاصيل حلوة جداً للتصوير والقعدة مع الصحاب. تجربة تستاهل الزيارة فعلاً." },
  { name: "كريم سمير", initials: "كس", stars: 4, date: "28 نوفمبر 2026", comment: "مكان نضيف جداً وطعم الكابتشينو ممتاز، التكييف والواي فاي شغالين كويس طول الوقت." },
  { name: "مريم أشرف", initials: "مأ", stars: 5, date: "19 نوفمبر 2026", comment: "أحلى كافيه جربته قريب، الحلو طازة والقعدة الخارجية في الجو الحلو تحفة." },
];

const DEMO_REST_REVIEWS = [
  { name: "محمد الشافعي", initials: "مش", stars: 5, date: "منذ يومين", comment: "الأكل سخن وطازة والكميات ممتازة، التتبيلة مظبوطة والخدمة سريعة رغم الزحمة." },
  { name: "منة الله سعيد", initials: "مس", stars: 4, date: "منذ 6 أيام", comment: "الطعم جميل جداً والمكان نضيف ومرتب، مناسب للعائلات والخروجات الحلوة." },
  { name: "عمر خالد", initials: "عخ", stars: 5, date: "12 ديسمبر 2026", comment: "أكتر حاجة عجبتني إن الطلب وصل بسرعة وبالظبط زي ما طلبنا، والقيمة مقابل السعر ممتازة." },
  { name: "ريم إبراهيم", initials: "رإ", stars: 5, date: "4 ديسمبر 2026", comment: "جربناه أول مرة بالصدفة وبقى من الأماكن المفضلة عندنا، خصوصاً المقبلات والأطباق الرئيسية." },
  { name: "حسام نبيل", initials: "حن", stars: 4, date: "25 نوفمبر 2026", comment: "تجربة لطيفة جداً وأجواء المطعم مريحة، الويترز متعاونين وبيساعدوا في اختيار الأكل." },
  { name: "ياسمين فؤاد", initials: "يف", stars: 5, date: "16 نوفمبر 2026", comment: "الأكل رائع والنضافة باينة من أول ما تدخل، أكيد مش آخر زيارة لينا." },
];

function demoReviewsForPlace(place) {
  const pool = place.type === "cafe" ? DEMO_CAFE_REVIEWS : DEMO_REST_REVIEWS;
  const seed = Number(place.id) || String(place.name || "").length || 1;
  const count = 4; // بين 3 و5 تقييمات توضيحية لكل مكان
  const start = seed % pool.length;
  const out = [];
  for (let i = 0; i < count; i++) {
    const item = pool[(start + i) % pool.length];
    out.push({ ...item });
  }
  return out;
}

function reviewCardHtml(r, isDemo = false, idx = 0) {
  const name = r.username || r.name || "زائر";
  const initials = r.initials || name.trim().slice(0, 2).toUpperCase();
  const avCls = avatarClass(name);
  const badge = isDemo
    ? ""
    : `<span class="rev-badge rev-badge-real">✓ مستخدم قيّم</span>`;
  const dateText = r.date || (isDemo ? "" : "تقييم مسجّل");
  return `<article class="rev-card ${isDemo ? "rev-demo" : "rev-real"}" style="--i:${Math.min(idx, 6)}">
    <div class="rev-top">
      <span class="av ${avCls}">${esc(initials)}</span>
      <div class="rev-who">
        <div class="rev-name-row">
          <b>${esc(name)}</b>
          ${badge}
        </div>
        <div class="rev-meta-row">
          ${stars(r.stars)}
          ${dateText ? `<span class="rev-date">${esc(dateText)}</span>` : ""}
        </div>
      </div>
    </div>
    ${r.comment ? `<p class="rev-body">${esc(r.comment)}</p>` : ""}
  </article>`;
}

function ratingSummaryHtml(place) {
  const score = place.rating ? Number(place.rating) : 0;
  const displayScore = score ? score.toFixed(1) : "—";
  const totalReal = Number(place.reviews || 0);
  const totalGoogle = Number(place.google_reviews || 0);
  const subText = totalReal > 0
    ? `بناءً على ${totalReal} تقييم على قيّم`
    : (totalGoogle > 0 ? `بناءً على ${totalGoogle} تقييم على خرائط جوجل` : "لسه مفيش تقييمات موثقة — كن الأول!");

  // توزيع تقريبي مرئي للعرض فقط عند وجود تقييم للمكان
  const bars = score >= 4.5
    ? [78, 15, 4, 2, 1]
    : score >= 4.0
      ? [58, 26, 10, 4, 2]
      : score > 0
        ? [35, 30, 20, 10, 5]
        : [0, 0, 0, 0, 0];

  return `<div class="rs-grid">
    <div class="rs-score-box">
      <div class="rs-big">${displayScore}</div>
      <div class="rs-stars">${stars(score || 5)}</div>
      <div class="rs-sub">${subText}</div>
    </div>
    <div class="rs-bars">
      ${[5, 4, 3, 2, 1].map((n, i) => `
        <div class="rs-bar-row">
          <span class="rs-bar-lbl">${n} نجوم</span>
          <div class="rs-track"><div class="rs-fill" style="--w:${bars[i]}%"></div></div>
          <span class="rs-pct">${bars[i]}%</span>
        </div>`).join("")}
      ${score ? `<div class="rs-note">* نسب التوزيع تقريبية للعرض التوضيحي</div>` : ""}
    </div>
  </div>`;
}
