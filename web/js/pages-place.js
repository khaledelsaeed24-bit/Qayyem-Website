"use strict";
// صفحة المكان: الصورة والبيانات، ملخص التقييم، التقييم الحقيقي، وآراء الناس (+ آراء تجريبية توضيحية).

pages.place = async (qs, id) => {
  mount(shell("#/search", skeleton(1)));
  let place;
  try {
    place = await api("/places/" + id);
  } catch (x) {
    mount(shell("#/search", emptyBox(x.message, "compass") + `<p style="text-align:center"><a class="btn" href="#/">الرئيسية</a></p>`));
    return;
  }

  let chosen = place.my_review ? place.my_review.stars : 0;

  const draw = () => {
    const isCafe = place.type === "cafe";
    const pop = placeHighlight(place);
    const node = TPL("tpl-place");

    node.querySelector('[data-fill="gmain"]').innerHTML = place.image
      ? `<img alt="${esc(place.name)}" src="${esc(place.image)}" onerror="${IMGERR}"><div class="ph-scrim" aria-hidden="true"></div><span class="gmain-badge">${rt(place)}</span>`
      : `<span class="ph-empty">${ICON.pin}</span>`;

    const eyebrow = node.querySelector('[data-fill="kind"]');
    eyebrow.textContent = `${place.type_ar} · ${place.city_ar}`;
    eyebrow.classList.add(isCafe ? "eyebrow-cafe" : "eyebrow-rest");

    node.querySelector('[data-fill="popbadge"]').innerHTML = pop
      ? `<span class="pc-pop inline-pop ${pop.cls}"><i>${pop.icon}</i>${pop.text}</span>`
      : "";

    node.querySelector('[data-fill="name"]').textContent = place.name;
    node.querySelector('[data-fill="address"]').innerHTML = `${ICON.pin}<span>${esc(place.address)}</span>`;
    node.querySelector('[data-fill="rating"]').innerHTML = `${rt(place)}<span class="mute">${reviewCount(place)}</span>`;
    node.querySelector('[data-fill="tags"]').innerHTML = place.tags.map((t, i) => `<span class="tag tag-c${i % 3}">${esc(t)}</span>`).join("");
    node.querySelector('[data-fill="actions"]').innerHTML = `${place.maps_url ? `<a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(place.maps_url)}">${ICON.pin}افتح في خرائط جوجل</a>` : ""}<button class="btn ghost" id="sh">${ICON.edit}مشاركة</button>`;
    node.querySelector('[data-fill="summary"]').innerHTML = ratingSummaryHtml(place);
    node.querySelector('[data-fill="formtitle"]').textContent = place.my_review ? "تقييمك" : "أضف تقييمك";
    node.querySelector('[data-fill="revcount"]').textContent = place.review_list.length;

    if (S.token) {
      node.querySelector("#guestmsg").remove();
      node.querySelector("#guestlogin").remove();
      node.querySelector("#tx").value = place.my_review ? place.my_review.comment : "";
      node.querySelectorAll("#st button").forEach(b => b.classList.toggle("on", Number(b.dataset.n) <= chosen));
      node.querySelector("#sv").textContent = place.my_review ? "تعديل التقييم" : "نشر التقييم";
    } else {
      node.querySelector("#st").remove();
      node.querySelector('[data-fill="commentfield"]').remove();
      node.querySelector("#e").remove();
      node.querySelector("#sv").remove();
    }

    // تقييمات المستخدمين الحقيقية من الباك إند (تظهر أولاً ولا يتم تعديلها)
    const reviews = place.review_list.length
      ? place.review_list.map((r, i) => reviewCardHtml(r, false, i)).join("")
      : emptyBox("لسه مفيش تقييمات موثقة على قيّم. كن أول واحد يقيّم المكان ده.", "edit");
    node.querySelector('[data-fill="reviews"]').innerHTML = reviews;

    // آراء مقترحة للعرض التوضيحي فقط (منفصلة عن تقييمات المستخدمين الحقيقية)
    const demos = demoReviewsForPlace(place);
    node.querySelector('[data-fill="demo-section"]').innerHTML = `
      <h2 class="sec demo-sec-head">
        <span class="sec-title"><i class="sec-dot dot-teal"></i>تعليقات مقترحة (${demos.length})</span>
      </h2>
      <div class="demo-notice" role="note">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/></svg>
        <span>تعليقات مقترحة للعرض التوضيحي فقط وليست تقييمات حقيقية موثّقة من عملاء.</span>
      </div>
      <div class="reviews-stack">
        ${demos.map((d, i) => reviewCardHtml(d, true, i)).join("")}
      </div>`;

    mount(shell("#/search", node));

    $("#sh").onclick = async () => {
      try {
        if (navigator.share) await navigator.share({ title: place.name, url: location.href });
        else { await navigator.clipboard.writeText(location.href); toast("اتنسخ الرابط"); }
      } catch (e) { }
    };

    const st = $("#st");
    if (st) st.onclick = e => {
      const b = e.target.closest("[data-n]");
      if (!b) return;
      chosen = Number(b.dataset.n);
      st.querySelectorAll("button").forEach(x => {
        const isOn = Number(x.dataset.n) <= chosen;
        x.classList.toggle("on", isOn);
        x.classList.remove("pop");
        if (isOn) {
          void x.offsetWidth;
          x.classList.add("pop");
        }
      });
    };

    const sv = $("#sv");
    if (sv) sv.onclick = async () => {
      if (!chosen) { $("#e").textContent = "اختار عدد النجوم الأول"; return; }
      sv.disabled = true;
      try {
        place = await api(`/places/${place.id}/reviews`, { method: "POST", body: { stars: chosen, comment: $("#tx").value } });
        toast("اتحفظ تقييمك");
        draw();
      } catch (x) {
        $("#e").textContent = x.message;
        sv.disabled = false;
      }
    };
  };

  draw();
};
