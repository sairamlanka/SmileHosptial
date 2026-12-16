(() => {
  "use strict";

  const SPLASH_MS = 2000;
  const body = document.body;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- Splash: show the logo for 2 seconds ---------- */
  const splash = document.getElementById("splash");
  const start = performance.now();
  const hideSplash = () => {
    const wait = Math.max(0, SPLASH_MS - (performance.now() - start));
    setTimeout(() => {
      splash.classList.add("is-done");
      body.classList.remove("is-loading");
      body.classList.add("is-ready");
      setTimeout(() => splash.remove(), 1000);
    }, wait);
  };
  if (document.readyState === "complete") hideSplash();
  else window.addEventListener("load", hideSplash, { once: true });
  // Safety net: never trap the visitor behind the splash.
  setTimeout(() => !body.classList.contains("is-ready") && hideSplash(), SPLASH_MS + 3000);

  /* ---------- Year ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- Doctors (data lives in js/doctors.js) ---------- */
  const doctors = Array.isArray(window.SMILE_DOCTORS) ? window.SMILE_DOCTORS : [];
  const docGrid = document.getElementById("docGrid");
  const docFilter = document.getElementById("docFilter");
  const AVATAR =
    '<svg viewBox="0 0 120 150" aria-hidden="true"><circle cx="60" cy="52" r="26" fill="#5b9bff" opacity=".85"/><path d="M14 150c0-30 20-52 46-52s46 22 46 52Z" fill="#387df0" opacity=".85"/></svg>';
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const photoHTML = (d, cls) =>
    d.photo
      ? `<img class="${cls}" src="${esc(d.photo)}" alt="Photo of ${esc(d.name)}" loading="lazy" onerror="this.outerHTML=this.dataset.fallback" data-fallback="${esc('<div class="' + cls + ' doc-avatar">' + AVATAR + "</div>")}" />`
      : `<div class="${cls} doc-avatar">${AVATAR}</div>`;

  if (docGrid && doctors.length) {
    docGrid.innerHTML = doctors
      .map(
        (d, i) => `
      <article class="doc reveal tilt" data-delay="${i % 4}" data-dept="${esc(d.department)}" data-i="${i}" tabindex="0" role="button" aria-label="${esc(d.name)}, ${esc(d.department)}: view profile">
        <div class="doc__media">
          ${photoHTML(d, "doc__photo")}
          ${d.experience ? `<span class="doc__exp"><b>${esc(d.experience)}+</b> yrs exp.</span>` : ""}
        </div>
        <div class="doc__body">
          ${d.department ? `<span class="doc__dept">${esc(d.department)}</span>` : ""}
          <h3>${esc(d.name)}</h3>
          ${d.designation ? `<p class="doc__role">${esc(d.designation)}</p>` : ""}
          ${d.qualifications ? `<p class="doc__qual">${esc(d.qualifications)}</p>` : ""}
          <span class="dept__more">View profile <b>→</b></span>
        </div>
      </article>`
      )
      .join("");

    const depts = ["All", ...new Set(doctors.map((d) => d.department).filter(Boolean))];
    docFilter.innerHTML = depts
      .map((d, i) => `<button type="button" role="tab" aria-selected="${i === 0}" class="doc-filter__btn${i === 0 ? " is-active" : ""}" data-filter="${esc(d)}">${esc(d === "Gynecology & Obstetrics" ? "Gynecology" : d)}</button>`)
      .join("");
    docFilter.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      docFilter.querySelectorAll("button").forEach((b) => {
        const on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });
      const f = btn.dataset.filter;
      docGrid.querySelectorAll(".doc").forEach((card) => {
        const show = f === "All" || card.dataset.dept === f;
        card.classList.toggle("is-hidden", !show);
      });
    });
  } else if (docGrid) {
    document.getElementById("doctors").remove();
  }

  /* ---------- Mobile: doctor carousel progress + quick-action bar ---------- */
  const docProgress = document.getElementById("docProgress");
  if (docGrid && docProgress) {
    const upd = () => {
      const max = docGrid.scrollWidth - docGrid.clientWidth;
      const vis = docGrid.clientWidth / docGrid.scrollWidth;
      docProgress.style.width = Math.max(vis, 0.12) * 100 + "%";
      docProgress.style.transform = `translateX(${max > 0 ? (docGrid.scrollLeft / max) * ((1 / Math.max(vis, 0.12)) - 1) * 100 : 0}%)`;
    };
    docGrid.addEventListener("scroll", upd, { passive: true });
    window.addEventListener("resize", upd);
    upd();
    // Re-run when the filter changes the number of cards
    docFilter && docFilter.addEventListener("click", () => { docGrid.scrollLeft = 0; requestAnimationFrame(upd); });
  }
  const mbar = document.getElementById("mbar");
  const apptSection = document.getElementById("appointment");
  if (mbar) {
    const showBar = () => {
      const pastHero = window.scrollY > window.innerHeight * 0.6;
      const r = apptSection ? apptSection.getBoundingClientRect() : null;
      const atForm = r && r.top < window.innerHeight && r.bottom > 0;
      mbar.classList.toggle("is-show", pastHero && !atForm);
    };
    window.addEventListener("scroll", showBar, { passive: true });
    showBar();
  }

  /* ---------- Nav ---------- */
  const nav = document.getElementById("nav");
  const navLinks = document.getElementById("navLinks");
  const navToggle = document.getElementById("navToggle");
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 30);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const setMenu = (open) => {
    navLinks.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    body.style.overflow = open ? "hidden" : "";
    body.classList.toggle("menu-open", open);
  };
  navToggle.addEventListener("click", () => setMenu(!navLinks.classList.contains("is-open")));
  navLinks.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));

  // Active link on scroll
  const sectionLinks = [...navLinks.querySelectorAll('a[href^="#"]:not(.btn)')];
  const spy = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        sectionLinks.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === "#" + e.target.id));
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  sectionLinks.forEach((l) => {
    const s = document.querySelector(l.getAttribute("href"));
    if (s) spy.observe(s);
  });

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
  );
  document.querySelectorAll(".reveal, .journey").forEach((el) => io.observe(el));

  /* ---------- Hero background video ---------- */
  const heroVideo = document.getElementById("heroVideo");
  if (heroVideo && !reduceMotion) {
    heroVideo.src = heroVideo.dataset.src;
    heroVideo.muted = true;
    const play = () => heroVideo.play().catch(() => {});
    // Only play while the hero is on screen, to save battery and data.
    new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? play() : heroVideo.pause()));
    }).observe(heroVideo);
  }

  /* ---------- Counters ---------- */
  const countIO = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        const target = +el.dataset.count;
        const suffix = el.dataset.suffix || "";
        const dur = reduceMotion ? 1 : 1600;
        const t0 = performance.now();
        const tick = (t) => {
          const p = Math.min(1, (t - t0) / dur);
          const eased = 1 - Math.pow(1 - p, 4);
          el.textContent = Math.round(target * eased) + suffix;
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        countIO.unobserve(el);
      });
    },
    { threshold: 0.6 }
  );
  document.querySelectorAll("[data-count]").forEach((el) => countIO.observe(el));

  /* ---------- Tilt + spotlight ---------- */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".tilt").forEach((el) => {
      const max = el.classList.contains("hero__photo") ? 6 : 7;
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * max}deg) rotateY(${(x - 0.5) * max}deg) translateY(-4px)`;
        el.style.setProperty("--mx", x * 100 + "%");
        el.style.setProperty("--my", y * 100 + "%");
      });
      el.addEventListener("pointerleave", () => (el.style.transform = ""));
    });

    // Magnetic buttons
    document.querySelectorAll(".magnetic").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        btn.style.transform = `translate(${x * 0.18}px, ${y * 0.28}px)`;
      });
      btn.addEventListener("pointerleave", () => (btn.style.transform = ""));
    });

    // Cursor glow
    const glow = document.querySelector(".cursor-glow");
    let gx = 0, gy = 0, cx = 0, cy = 0;
    window.addEventListener("pointermove", (e) => { gx = e.clientX; gy = e.clientY; }, { passive: true });
    const loop = () => {
      cx += (gx - cx) * 0.12;
      cy += (gy - cy) * 0.12;
      glow.style.transform = `translate(${cx}px, ${cy}px)`;
      requestAnimationFrame(loop);
    };
    loop();
  }

  /* ---------- Hero particle network ---------- */
  const canvas = document.getElementById("heroCanvas");
  if (canvas && !reduceMotion) {
    const ctx = canvas.getContext("2d");
    let w, h, dpr, pts = [];
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.offsetWidth; h = canvas.offsetHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(70, (w * h) / 22000));
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3,
        r: Math.random() * 1.6 + 0.6,
      }));
    };
    resize();
    window.addEventListener("resize", resize);
    let visible = true;
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);
    const draw = () => {
      if (visible) {
        ctx.clearRect(0, 0, w, h);
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          p.x += p.vx; p.y += p.vy;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(91,155,255,0.7)";
          ctx.fill();
          for (let j = i + 1; j < pts.length; j++) {
            const q = pts[j];
            const d = Math.hypot(p.x - q.x, p.y - q.y);
            if (d < 130) {
              ctx.strokeStyle = `rgba(56,125,240,${(1 - d / 130) * 0.25})`;
              ctx.lineWidth = 1;
              ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
            }
          }
        }
      }
      requestAnimationFrame(draw);
    };
    draw();
  }

  /* ---------- Department details modal ---------- */
  const DEPTS = {
    ortho: {
      num: "01 · Department",
      title: "Orthopedics",
      intro: "Complete care for bones, joints, muscles and the spine, from emergency fracture management to planned joint surgery and rehabilitation.",
      conditions: ["Fractures & dislocations", "Knee, hip & shoulder pain", "Arthritis & joint stiffness", "Back & neck pain, slipped disc", "Sports & ligament injuries", "Osteoporosis"],
      services: ["Fracture fixation & plaster care", "Total knee & hip replacement", "Arthroscopic (keyhole) surgery", "Spine care", "Physiotherapy & rehabilitation", "Trauma care, 24/7"],
      book: "Orthopedics",
    },
    medicine: {
      num: "02 · Department",
      title: "General Medicine",
      intro: "Your first stop for diagnosis and long-term management of everyday and chronic illnesses, for adults of every age.",
      conditions: ["Fever, viral & seasonal infections", "Diabetes", "High blood pressure", "Thyroid disorders", "Asthma & breathing problems", "Stomach & digestion issues"],
      services: ["OPD consultations", "Health check-up packages", "Lab tests & diagnostics", "Chronic disease management", "In-patient care", "Vaccinations"],
      book: "General Medicine",
    },
    surgery: {
      num: "03 · Department",
      title: "General Surgery",
      intro: "Safe, modern surgical care with a focus on minimally invasive techniques for smaller scars, less pain and faster recovery.",
      conditions: ["Hernia", "Gallbladder stones", "Appendicitis", "Piles, fissure & fistula", "Lumps, cysts & abscesses", "Wounds & injuries"],
      services: ["Laparoscopic (keyhole) surgery", "Hernia repair", "Gallbladder removal", "Appendix surgery", "Day-care procedures", "Post-operative care"],
      book: "General Surgery",
    },
    gyno: {
      num: "04 · Department",
      title: "Gynecology & Obstetrics",
      intro: "Compassionate care for women through every stage of life, from adolescence and pregnancy to menopause.",
      conditions: ["Irregular or painful periods", "PCOD / PCOS", "Pregnancy care", "Infertility concerns", "Fibroids & ovarian cysts", "Menopause problems"],
      services: ["Antenatal & postnatal care", "Normal & C-section delivery", "Laparoscopic gynec surgery", "Family planning", "Pap smear & screening", "Adolescent health"],
      book: "Gynecology & Obstetrics",
    },
  };

  const modal = document.getElementById("modal");
  const $ = (id) => document.getElementById(id);
  let lastFocus = null;
  let currentDept = null;

  const fillList = (ul, items) => {
    ul.innerHTML = "";
    items.forEach((t) => {
      const li = document.createElement("li");
      li.textContent = t;
      ul.appendChild(li);
    });
  };

  const openModal = (key) => {
    const d = DEPTS[key];
    if (!d) return;
    currentDept = d;
    $("modalNum").textContent = d.num;
    $("modalTitle").textContent = d.title;
    $("modalIntro").textContent = d.intro;
    fillList($("modalConditions"), d.conditions);
    fillList($("modalServices"), d.services);
    lastFocus = document.activeElement;
    modal.hidden = false;
    body.style.overflow = "hidden";
    requestAnimationFrame(() => requestAnimationFrame(() => modal.classList.add("is-open")));
    modal.querySelector(".modal__close").focus();
  };

  const closeModal = () => {
    modal.classList.remove("is-open");
    body.style.overflow = "";
    setTimeout(() => (modal.hidden = true), 450);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  };

  document.querySelectorAll(".dept").forEach((card) => {
    card.addEventListener("click", () => openModal(card.dataset.dept));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openModal(card.dataset.dept); }
    });
  });
  modal.querySelectorAll("[data-close]").forEach((el) =>
    el.addEventListener("click", () => {
      if (el.hasAttribute("data-book") && currentDept) {
        const sel = $("f-dept");
        [...sel.options].forEach((o) => (o.selected = o.textContent === currentDept.book));
      }
      closeModal();
    })
  );
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) closeModal();
  });


  /* ---------- Doctor profile modal ---------- */
  const docModal = document.getElementById("docModal");
  let docLastFocus = null;
  let currentDoc = null;
  const openDoc = (i) => {
    const d = doctors[i];
    if (!d) return;
    currentDoc = d;
    $("docModalPhoto").innerHTML = photoHTML(d, "docp__img");
    $("docModalDept").textContent = d.department || "";
    $("docModalDept").hidden = !d.department;
    $("docModalName").textContent = d.name;
    $("docModalRole").textContent = d.designation || "";
    $("docModalRole").hidden = !d.designation;
    const fact = (id, val) => {
      $(id).textContent = val || "";
      $(id).parentElement.hidden = !val;
    };
    fact("docModalExp", d.experience ? `${d.experience}+ years` : "");
    fact("docModalQual", d.qualifications);
    fact("docModalOpd", d.opd);
    fact("docModalLang", (d.languages || []).join(", "));
    $("docModalAbout").textContent = d.about || "";
    const tags = d.expertise || [];
    $("docModalTags").innerHTML = tags.map((t) => `<span>${esc(t)}</span>`).join("");
    $("docModalTags").hidden = !tags.length;
    $("docModalTagsHead").hidden = !tags.length;
    docLastFocus = document.activeElement;
    docModal.hidden = false;
    body.style.overflow = "hidden";
    requestAnimationFrame(() => requestAnimationFrame(() => docModal.classList.add("is-open")));
    docModal.querySelector(".modal__close").focus();
  };
  const closeDoc = () => {
    docModal.classList.remove("is-open");
    body.style.overflow = "";
    setTimeout(() => (docModal.hidden = true), 450);
    if (docLastFocus) docLastFocus.focus({ preventScroll: true });
  };
  if (docGrid) {
    docGrid.addEventListener("click", (e) => {
      const card = e.target.closest(".doc");
      if (card) openDoc(+card.dataset.i);
    });
    docGrid.addEventListener("keydown", (e) => {
      const card = e.target.closest(".doc");
      if (card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openDoc(+card.dataset.i); }
    });
  }
  docModal.querySelectorAll("[data-close]").forEach((el) =>
    el.addEventListener("click", () => {
      if (el.hasAttribute("data-book-doc") && currentDoc) {
        [...$("f-dept").options].forEach((o) => (o.selected = o.textContent === currentDoc.department));
        $("f-msg").value = `Appointment with ${currentDoc.name}. `;
      }
      closeDoc();
    })
  );
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !docModal.hidden) closeDoc();
  });

  /* ---------- Appointment form (Netlify Forms) ---------- */
  const form = document.getElementById("apptForm");
  const dateInput = $("f-date");
  dateInput.min = new Date().toISOString().split("T")[0];
  const done = $("apptDone");
  const submitBtn = form.querySelector('button[type="submit"]');
  const submitLabel = submitBtn.querySelector(".btn__label");

  const toast = $("toast");
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add("is-show");
    clearTimeout(showToast.t);
    showToast.t = setTimeout(() => toast.classList.remove("is-show"), 4200);
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (form.classList.contains("is-sending")) return;
    let ok = true;
    form.querySelectorAll("[required]").forEach((input) => {
      const field = input.closest(".field");
      const valid = input.checkValidity();
      field.classList.toggle("is-invalid", !valid);
      if (!valid) ok = false;
    });
    if (!ok) {
      showToast("Please fill in your name, phone, department and date.");
      return;
    }
    const name = $("f-name").value.trim().split(" ")[0];
    form.classList.add("is-sending");
    submitLabel.textContent = "Sending…";
    try {
      const res = await fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(new FormData(form)).toString(),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      $("apptDoneTitle").textContent = `Thank you, ${name}!`;
      done.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => form.classList.add("is-sent")));
      $("apptAgain").focus({ preventScroll: true });
      form.reset();
    } catch (err) {
      showToast("Sorry, we couldn't send your request. Please try again or book on WhatsApp.");
    } finally {
      form.classList.remove("is-sending");
      submitLabel.textContent = "Request Appointment";
    }
  });
  $("apptAgain").addEventListener("click", () => {
    form.classList.remove("is-sent");
    setTimeout(() => (done.hidden = true), 500);
    $("f-name").focus({ preventScroll: true });
  });
  form.addEventListener("input", (e) => e.target.closest(".field")?.classList.remove("is-invalid"));
})();

/* ---------------- Insurance coverflow carousel ---------------- */
(() => {
  const list = window.SMILE_INSURERS || [];
  const root = document.getElementById("insCarousel");
  const stage = document.getElementById("insStage");
  const dotsEl = document.getElementById("insDots");
  const live = document.getElementById("insLive");
  if (!root || !stage || !list.length) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const n = list.length;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  stage.innerHTML = list.map((it, i) => `
    <article class="inscard" data-i="${i}" style="--c:${esc(it.color || "#387df0")}" aria-label="${esc(it.name)}">
      <div class="inscard__logo">
        ${it.logo
          ? `<img src="${esc(it.logo)}" alt="${esc(it.name)} logo" loading="lazy" draggable="false" />`
          : `<span class="inscard__mark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3Z" fill="currentColor"/><path d="m8.5 12 2.5 2.5 4.5-5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="inscard__word">${esc(it.short)}</span>`}
      </div>
      <div class="inscard__body">
        <span class="inscard__type">${esc(it.type)}</span>
        <h4>${esc(it.short)}</h4>
        <p>${esc(it.name)}</p>
      </div>
    </article>`).join("");
  dotsEl.innerHTML = list.map((it, i) => `<button type="button" aria-label="Show ${esc(it.short)}" data-i="${i}"></button>`).join("");

  const cards = [...stage.children];
  const dots = [...dotsEl.children];
  let pos = 0;          // fractional position (active index, can be mid-drag)
  let timer = null;

  const wrap = (d) => { d = ((d % n) + n) % n; return d > n / 2 ? d - n : d; };
  const metrics = () => {
    const w = root.clientWidth;
    const mobile = w < 640;
    const cardW = cards[0].offsetWidth;
    return { mobile, gap: mobile ? cardW * 0.68 : Math.min(cardW * 0.82, w / 5.4), range: mobile ? 1 : 2 };
  };

  const render = () => {
    const { gap, range } = metrics();
    const active = ((Math.round(pos) % n) + n) % n;
    cards.forEach((c, i) => {
      const d = wrap(i - pos);
      const a = Math.abs(d);
      const scale = Math.max(0.56, 1 - a * 0.22);
      const op = a > range + 0.5 ? 0 : a < 0.5 ? 1 : Math.max(0.22, 0.95 - a * 0.38);
      c.style.transform = `translate(-50%, -50%) translateX(${d * gap}px) scale(${scale}) rotateY(${Math.max(-1, Math.min(1, d)) * -10}deg)`;
      c.style.opacity = op;
      c.style.zIndex = String(100 - Math.round(a * 10));
      c.style.filter = a < 0.5 ? "none" : `grayscale(${Math.min(1, a)}) blur(${Math.min(2, a * 0.6)}px)`;
      c.classList.toggle("is-active", i === active);
      c.setAttribute("aria-hidden", i === active ? "false" : "true");
      c.style.pointerEvents = a > range + 0.5 ? "none" : "auto";
    });
    dots.forEach((d, i) => d.classList.toggle("is-on", i === active));
  };

  const go = (target, animate = true) => {
    stage.classList.toggle("is-snapping", animate);
    pos = target;
    render();
    const it = list[((Math.round(pos) % n) + n) % n];
    live.textContent = `${it.name}`;
  };
  const step = (k) => go(Math.round(pos) + k);

  const play = () => { if (reduce) return; stop(); timer = setInterval(() => step(1), 3200); };
  const stop = () => { clearInterval(timer); timer = null; };

  document.getElementById("insPrev").addEventListener("click", () => { step(-1); play(); });
  document.getElementById("insNext").addEventListener("click", () => { step(1); play(); });
  dotsEl.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const cur = ((Math.round(pos) % n) + n) % n;
    go(Math.round(pos) + wrap(+b.dataset.i - cur)); play();
  });

  // Drag / swipe (touch and mouse)
  let startX = 0, startPos = 0, dragging = false, moved = 0, lockY = false, startY = 0;
  stage.addEventListener("pointerdown", (e) => {
    dragging = true; moved = 0; lockY = false;
    startX = e.clientX; startY = e.clientY; startPos = pos;
    stage.classList.remove("is-snapping"); stop();
  });
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (!moved && Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) { lockY = true; }
    if (lockY) return;
    moved = Math.max(moved, Math.abs(dx));
    pos = startPos - dx / metrics().gap;
    render();
  });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    const delta = pos - startPos;
    // flick: a short swipe still moves one card
    const target = Math.abs(delta) > 0.15 && Math.abs(delta) < 0.5 ? startPos + Math.sign(delta) : Math.round(pos);
    go(Math.round(target)); play();
  };
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
  stage.addEventListener("click", (e) => {
    if (moved > 6) return;
    const c = e.target.closest(".inscard"); if (!c) return;
    const cur = ((Math.round(pos) % n) + n) % n;
    const d = wrap(+c.dataset.i - cur);
    if (d) { go(Math.round(pos) + d); play(); }
  });
  root.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { step(1); play(); }
    if (e.key === "ArrowLeft") { step(-1); play(); }
  });
  root.addEventListener("mouseenter", stop);
  root.addEventListener("mouseleave", play);
  window.addEventListener("resize", () => go(pos, false));

  // Only autoplay while visible
  new IntersectionObserver(([en]) => (en.isIntersecting ? play() : stop()), { threshold: 0.3 }).observe(root);
  go(0, false);
})();
