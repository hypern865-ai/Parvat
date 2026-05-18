(function () {
  const PRODUCTS = {
    "1.5kg": {
      id: "1.5kg",
      name: "Starter",
      label: "1.5 kg — Starter",
      weight: "1.5 kg",
      price: 478,
      perKg: 319,
    },
    "5kg": {
      id: "5kg",
      name: "Family",
      label: "5 kg — Family",
      weight: "5 kg",
      price: 825,
      perKg: 165,
    },
    "10kg": {
      id: "10kg",
      name: "Pantry",
      label: "10 kg — Pantry",
      weight: "10 kg",
      price: 1650,
      perKg: 165,
    },
  };

  const WAITLIST_KEY = "parvat_waitlist";
  const CART_KEY = "parvat_cart";
  const ORDERS_KEY = "parvat_orders";

  const waitlistModal = document.getElementById("waitlist-modal");
  const waitlistForm = document.getElementById("waitlist-form");
  const waitlistSuccess = document.getElementById("waitlist-success");
  const successMessage = document.getElementById("success-message");

  const cartDrawer = document.getElementById("cart-drawer");
  const cartOverlay = document.getElementById("cart-overlay");
  const cartItemsEl = document.getElementById("cart-items");
  const cartEmptyEl = document.getElementById("cart-empty");
  const cartFooterEl = document.getElementById("cart-footer");
  const cartSubtotalEl = document.getElementById("cart-subtotal");

  const checkoutModal = document.getElementById("checkout-modal");
  const checkoutForm = document.getElementById("checkout-form");
  const checkoutSuccess = document.getElementById("checkout-success");
  const orderSummaryEl = document.getElementById("checkout-order-summary");

  const mobileMenu = document.getElementById("mobile-menu");
  const navToggle = document.querySelector(".nav-toggle");

  function formatINR(n) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(n);
  }

  function getCart() {
    return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
  }

  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartUI();
  }

  function cartTotals(cart) {
    let count = 0;
    let subtotal = 0;
    cart.forEach((line) => {
      count += line.qty;
      subtotal += PRODUCTS[line.id].price * line.qty;
    });
    return { count, subtotal };
  }

  function updateCartUI() {
    const cart = getCart();
    const { count, subtotal } = cartTotals(cart);

    document.querySelectorAll("[data-cart-count]").forEach((el) => {
      el.textContent = String(count);
      el.hidden = count === 0;
    });
    document.querySelectorAll("[data-cart-total]").forEach((el) => {
      el.textContent = formatINR(subtotal);
    });

    if (!cartItemsEl) return;

    if (cart.length === 0) {
      cartItemsEl.innerHTML = "";
      cartEmptyEl.hidden = false;
      cartFooterEl.hidden = true;
      return;
    }

    cartEmptyEl.hidden = true;
    cartFooterEl.hidden = false;
    cartSubtotalEl.textContent = formatINR(subtotal);

    cartItemsEl.innerHTML = cart
      .map((line) => {
        const p = PRODUCTS[line.id];
        const lineTotal = p.price * line.qty;
        return `
          <li class="cart-line" data-line-id="${line.id}">
            <div class="cart-line__info">
              <strong>${p.name}</strong>
              <span>${p.weight} · ${formatINR(p.price)} each</span>
            </div>
            <div class="cart-line__qty">
              <button type="button" class="qty-btn" data-qty-change="${line.id}" data-delta="-1" aria-label="Decrease">−</button>
              <span>${line.qty}</span>
              <button type="button" class="qty-btn" data-qty-change="${line.id}" data-delta="1" aria-label="Increase">+</button>
            </div>
            <span class="cart-line__total">${formatINR(lineTotal)}</span>
            <button type="button" class="cart-line__remove" data-remove="${line.id}" aria-label="Remove">×</button>
          </li>
        `;
      })
      .join("");
  }

  function addToCart(packId, qty = 1) {
    if (!PRODUCTS[packId]) return;
    const cart = getCart();
    const existing = cart.find((l) => l.id === packId);
    if (existing) existing.qty += qty;
    else cart.push({ id: packId, qty });
    saveCart(cart);
    openCart();
  }

  function changeQty(packId, delta) {
    const cart = getCart();
    const line = cart.find((l) => l.id === packId);
    if (!line) return;
    line.qty += delta;
    if (line.qty <= 0) {
      saveCart(cart.filter((l) => l.id !== packId));
    } else {
      saveCart(cart);
    }
  }

  function removeFromCart(packId) {
    saveCart(getCart().filter((l) => l.id !== packId));
  }

  function openCart() {
    cartDrawer.classList.add("is-open");
    cartOverlay.classList.add("is-open");
    cartDrawer.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
  }

  function closeCart() {
    cartDrawer.classList.remove("is-open");
    cartOverlay.classList.remove("is-open");
    cartDrawer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
  }

  function openWaitlist(pack) {
    if (pack) {
      const radio = waitlistForm.querySelector(`input[name="pack"][value="${pack}"]`);
      if (radio) radio.checked = true;
    }
    waitlistForm.hidden = false;
    waitlistSuccess.hidden = true;
    waitlistModal.showModal();
  }

  function closeWaitlist() {
    waitlistModal.close();
    if (mobileMenu) {
      mobileMenu.hidden = true;
      if (navToggle) navToggle.setAttribute("aria-expanded", "false");
    }
  }

  function openCheckout() {
    const cart = getCart();
    if (!cart.length) return;
    closeCart();
    const { subtotal } = cartTotals(cart);
    orderSummaryEl.innerHTML = cart
      .map((line) => {
        const p = PRODUCTS[line.id];
        return `<p>${line.qty}× ${p.label} — ${formatINR(p.price * line.qty)}</p>`;
      })
      .join("");
    orderSummaryEl.innerHTML += `<p class="checkout-summary__total"><strong>Total: ${formatINR(subtotal)}</strong></p>`;
    checkoutForm.hidden = false;
    checkoutSuccess.hidden = true;
    checkoutModal.showModal();
  }

  document.querySelectorAll("[data-open-waitlist]").forEach((el) => {
    el.addEventListener("click", () => openWaitlist());
  });

  document.querySelectorAll("[data-select-pack]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      openWaitlist(el.getAttribute("data-select-pack"));
    });
  });

  document.querySelectorAll("[data-add-cart]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      addToCart(el.getAttribute("data-add-cart"), 1);
    });
  });

  document.querySelectorAll("[data-close-waitlist]").forEach((el) => {
    el.addEventListener("click", closeWaitlist);
  });

  waitlistModal.addEventListener("click", (e) => {
    if (e.target === waitlistModal) closeWaitlist();
  });

  document.querySelectorAll("[data-open-cart]").forEach((el) => {
    el.addEventListener("click", openCart);
  });

  document.querySelectorAll("[data-close-cart]").forEach((el) => {
    el.addEventListener("click", closeCart);
  });

  cartOverlay.addEventListener("click", closeCart);

  cartItemsEl.addEventListener("click", (e) => {
    const qtyBtn = e.target.closest("[data-qty-change]");
    if (qtyBtn) {
      changeQty(
        qtyBtn.getAttribute("data-qty-change"),
        Number(qtyBtn.getAttribute("data-delta"))
      );
      return;
    }
    const removeBtn = e.target.closest("[data-remove]");
    if (removeBtn) removeFromCart(removeBtn.getAttribute("data-remove"));
  });

  document.querySelector("[data-checkout]")?.addEventListener("click", openCheckout);

  checkoutModal.addEventListener("click", (e) => {
    if (e.target === checkoutModal) checkoutModal.close();
  });

  document.querySelectorAll("[data-close-checkout]").forEach((el) => {
    el.addEventListener("click", () => checkoutModal.close());
  });

  checkoutForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(checkoutForm));
    const cart = getCart();
    const { subtotal } = cartTotals(cart);
    const order = {
      ...data,
      cart,
      subtotal,
      placedAt: new Date().toISOString(),
    };
    const orders = JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]");
    orders.push(order);
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    localStorage.setItem(CART_KEY, "[]");
    updateCartUI();
    checkoutForm.hidden = true;
    checkoutSuccess.hidden = false;
    document.getElementById("checkout-success-msg").textContent =
      `Order ${orders.length} placed for ${formatINR(subtotal)}. We will call ${data.phone} to confirm delivery.`;
    checkoutForm.reset();
  });

  waitlistForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(waitlistForm));
    data.submittedAt = new Date().toISOString();
    const existing = JSON.parse(localStorage.getItem(WAITLIST_KEY) || "[]");
    existing.push(data);
    localStorage.setItem(WAITLIST_KEY, JSON.stringify(existing));
    const packLabel = PRODUCTS[data.pack]?.label || data.pack;
    successMessage.textContent = `Thanks, ${data.name}. We have you on the waitlist for ${data.quantity}× ${packLabel} in ${data.city}.`;
    waitlistForm.hidden = true;
    waitlistSuccess.hidden = false;
    waitlistForm.reset();
    waitlistForm.querySelector('input[name="pack"][value="5kg"]').checked = true;
  });

  if (navToggle && mobileMenu) {
    navToggle.addEventListener("click", () => {
      const open = mobileMenu.hidden;
      mobileMenu.hidden = !open;
      navToggle.setAttribute("aria-expanded", String(open));
    });
    mobileMenu.querySelectorAll("a, [data-open-waitlist], [data-open-cart]").forEach((el) => {
      el.addEventListener("click", () => {
        mobileMenu.hidden = true;
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (waitlistModal.open) closeWaitlist();
      if (checkoutModal.open) checkoutModal.close();
      if (cartDrawer.classList.contains("is-open")) closeCart();
    }
  });

  updateCartUI();

  /* --- Scroll narrative: hook lines, macros, hero fade, sections --- */
  const splashEl = document.getElementById("splash");
  const hookEl = document.getElementById("hook");
  const macroDawnEl = document.getElementById("macro-dawn");
  const heroEl = document.getElementById("hero");

  function narrativeScrollEnd() {
    const h =
      (splashEl?.offsetHeight || window.innerHeight) +
      (hookEl?.offsetHeight || window.innerHeight * 1.2);
    return h - window.innerHeight * 0.25;
  }

  function updateScrollExperience() {
    document.body.classList.toggle(
      "chrome-visible",
      window.scrollY > narrativeScrollEnd()
    );
    document
      .getElementById("chrome-wrap")
      ?.setAttribute(
        "aria-hidden",
        String(!document.body.classList.contains("chrome-visible"))
      );

    if (hookEl) {
      const range = Math.max(1, hookEl.offsetHeight - window.innerHeight);
      const scrolled = Math.min(
        range,
        Math.max(0, -hookEl.getBoundingClientRect().top)
      );
      hookEl.style.setProperty("--hook-p", String(scrolled / range));
    }

    if (macroDawnEl) {
      const scrollRange = Math.max(1, macroDawnEl.offsetHeight - window.innerHeight);
      const top = macroDawnEl.getBoundingClientRect().top;
      const scrolled = Math.max(0, -top);
      const p = Math.min(1, scrolled / scrollRange);
      macroDawnEl.style.setProperty("--dawn-progress", String(p));
      document.body.classList.toggle("macro-dawn-active", p > 0.15);
    }

    if (heroEl) {
      const top = heroEl.getBoundingClientRect().top;
      const p = Math.min(1, Math.max(0, (window.innerHeight * 0.75 - top) / (window.innerHeight * 0.85)));
      heroEl.style.setProperty("--hero-reveal", String(p));
    }

    document.querySelectorAll(".reveal-section").forEach((section) => {
      const top = section.getBoundingClientRect().top;
      const p = Math.min(1, Math.max(0, (window.innerHeight * 0.82 - top) / (window.innerHeight * 0.65)));
      section.style.setProperty("--section-reveal", String(p));
    });
  }

  window.addEventListener("scroll", updateScrollExperience, { passive: true });
  window.addEventListener("resize", updateScrollExperience);
  updateScrollExperience();

  const newsletterForm = document.getElementById("newsletter-form");
  const newsletterOk = document.getElementById("newsletter-ok");
  newsletterForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = new FormData(newsletterForm).get("email");
    const list = JSON.parse(localStorage.getItem("parvat_newsletter") || "[]");
    list.push({ email, at: new Date().toISOString() });
    localStorage.setItem("parvat_newsletter", JSON.stringify(list));
    newsletterForm.hidden = true;
    newsletterOk.hidden = false;
  });

  /* --- Protein calculator --- */
  const proteinForm = document.getElementById("protein-form");
  const proteinResult = document.getElementById("protein-result");
  const proteinResultText = document.getElementById("protein-result-text");
  const proteinResultAtta = document.getElementById("protein-result-atta");
  const proteinReset = document.getElementById("protein-reset");

  const proteinState = {
    workout: null,
    goal: null,
    days: null,
  };

  function showProteinStep(stepId) {
    if (!proteinForm) return;
    proteinForm.querySelectorAll(".protein-step").forEach((el) => {
      el.hidden = el.getAttribute("data-step") !== stepId;
    });
  }

  function readWeightHeight() {
    const w = parseFloat(proteinForm?.querySelector('[name="weight"]')?.value);
    const h = parseFloat(proteinForm?.querySelector('[name="height"]')?.value);
    return { w, h };
  }

  function bmiText(w, h) {
    if (!w || !h) return "";
    const bmi = w / (h / 100) ** 2;
    return ` Your BMI is about <strong>${bmi.toFixed(1)}</strong> — use that with a clinician if you are managing weight medically.`;
  }

  function rotiProteinNote(dailyTargetMid) {
    const gPerRoti = 30 * 0.25;
    return `Rough guide: one medium roti uses ~30g atta — about <strong>${gPerRoti.toFixed(1)} g protein</strong> from Parvat alone. A daily target near <strong>${Math.round(
      dailyTargetMid
    )} g</strong> protein should come mostly from dal, eggs, dairy, soy, and meat; Parvat raises what your <em>roti</em> contributes so the whole plate adds up.`;
  }

  function calcSedentary() {
    const { w, h } = readWeightHeight();
    if (!w || w < 30 || w > 200 || !h || h < 120 || h > 220) {
      alert("Please enter a realistic weight (kg) and height (cm).");
      return;
    }
    const low = Math.round(w * 0.8);
    const high = Math.round(w * 1.0);
    const mid = (low + high) / 2;
    proteinResultText.innerHTML = `For a mostly sedentary routine, a common reference range is about <strong>${low}–${high} g</strong> protein per day (≈0.8–1.0 g per kg body weight).${bmiText(
      w,
      h
    )}`;
    proteinResultAtta.innerHTML = rotiProteinNote(mid);
    proteinForm.hidden = true;
    proteinResult.hidden = false;
  }

  function calcAthlete() {
    const { w, h } = readWeightHeight();
    if (!w || !proteinState.goal || !proteinState.days) {
      alert("Please complete all steps.");
      return;
    }
    const ranges = {
      maintain: [1.35, 1.65],
      lose: [1.65, 2.0],
      gain: [1.75, 2.2],
    };
    const dayNudge = { "2": -0.07, "4": 0, "6": 0.08 };
    let [loM, hiM] = ranges[proteinState.goal] || ranges.maintain;
    const nudge = dayNudge[proteinState.days] ?? 0;
    loM = Math.max(1.2, loM + nudge);
    hiM = Math.min(2.35, hiM + nudge);
    const activity = proteinForm.querySelector('[name="activity"]')?.value || "mixed";
    if (activity === "strength" && proteinState.goal === "gain") {
      hiM = Math.min(2.35, hiM + 0.05);
    }
    if (activity === "cardio" && proteinState.goal === "lose") {
      loM = Math.max(1.35, loM + 0.05);
    }
    const low = Math.round(w * loM);
    const high = Math.round(w * hiM);
    const mid = (low + high) / 2;
    const goalLabel =
      proteinState.goal === "maintain"
        ? "maintain strength and body composition"
        : proteinState.goal === "lose"
          ? "lose fat while keeping muscle"
          : "gain muscle (lean bulk)";
    proteinResultText.innerHTML = `Based on your training and goal (${goalLabel}), many coaches land around <strong>${low}–${high} g</strong> protein per day (≈${loM.toFixed(
      2
    )}–${hiM.toFixed(2)} g/kg).${h ? bmiText(w, h) : ""}`;
    proteinResultAtta.innerHTML = rotiProteinNote(mid);
    proteinForm.hidden = true;
    proteinResult.hidden = false;
  }

  proteinForm?.querySelector(".protein-next")?.addEventListener("click", () => {
    const { w, h } = readWeightHeight();
    if (!w || w < 30 || w > 200 || !h || h < 120 || h > 220) {
      alert("Please enter weight (30–200 kg) and height (120–220 cm).");
      return;
    }
    showProteinStep("2");
  });

  proteinForm?.querySelectorAll(".protein-back").forEach((btn) => {
    btn.addEventListener("click", () => {
      const to = btn.getAttribute("data-to-step");
      if (to) showProteinStep(to);
    });
  });

  proteinForm?.querySelectorAll("[data-workout]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const v = btn.getAttribute("data-workout");
      proteinState.workout = v;
      if (v === "no") showProteinStep("3a");
      else showProteinStep("3b");
    });
  });

  proteinForm?.querySelectorAll("[data-goal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      proteinState.goal = btn.getAttribute("data-goal");
      showProteinStep("4");
    });
  });

  proteinForm?.querySelectorAll("[data-days]").forEach((btn) => {
    btn.addEventListener("click", () => {
      proteinState.days = btn.getAttribute("data-days");
      showProteinStep("5");
    });
  });

  proteinForm?.querySelectorAll("[data-calc]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.getAttribute("data-calc");
      if (mode === "sedentary") calcSedentary();
      else calcAthlete();
    });
  });

  proteinReset?.addEventListener("click", () => {
    proteinState.workout = null;
    proteinState.goal = null;
    proteinState.days = null;
    proteinForm?.reset();
    showProteinStep("1");
    proteinForm.hidden = false;
    proteinResult.hidden = true;
  });

  /* Roti picker — protein gap vs ordinary atta (25g per 3 rotis) */
  const PROTEIN_PER_3_ROTIS = 25;
  const PROTEIN_PER_ROTI_PARVAT = PROTEIN_PER_3_ROTIS / 3;
  const PROTEIN_PER_ROTI_TYPICAL = (30 * 12) / 100;

  function missingProteinDaily(rotis) {
    return Math.round(rotis * (PROTEIN_PER_ROTI_PARVAT - PROTEIN_PER_ROTI_TYPICAL));
  }

  function updateRotiPick(rotis) {
    const label = document.getElementById("roti-pick-label");
    const grams = document.getElementById("roti-miss-grams");
    if (label) label.textContent = String(rotis);
    if (grams) grams.textContent = String(missingProteinDaily(rotis));
    document.querySelectorAll(".roti-pick").forEach((btn) => {
      const on = Number(btn.getAttribute("data-rotis")) === rotis;
      btn.setAttribute("aria-pressed", String(on));
      btn.classList.toggle("is-active", on);
    });
  }

  document.querySelectorAll(".roti-pick").forEach((btn) => {
    btn.addEventListener("click", () => {
      updateRotiPick(Number(btn.getAttribute("data-rotis")));
    });
  });
  updateRotiPick(3);

  /* Testimonials carousel */
  const testimonialEls = document.querySelectorAll(".testimonial");
  const dotsEl = document.getElementById("testimonials-dots");
  let testimonialIndex = 0;
  let testimonialTimer;

  if (testimonialEls.length && dotsEl) {
    testimonialEls.forEach((_, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "testimonials__dot" + (i === 0 ? " is-active" : "");
      dot.setAttribute("aria-label", `Show testimonial ${i + 1}`);
      dot.addEventListener("click", () => showTestimonial(i));
      dotsEl.appendChild(dot);
    });

    function showTestimonial(i) {
      testimonialIndex = ((i % testimonialEls.length) + testimonialEls.length) % testimonialEls.length;
      testimonialEls.forEach((el, j) => el.classList.toggle("is-active", j === testimonialIndex));
      dotsEl.querySelectorAll(".testimonials__dot").forEach((d, j) => {
        d.classList.toggle("is-active", j === testimonialIndex);
      });
    }

    function nextTestimonial() {
      showTestimonial(testimonialIndex + 1);
    }

    testimonialTimer = setInterval(nextTestimonial, 5500);
    document.getElementById("testimonials")?.addEventListener("mouseenter", () => {
      clearInterval(testimonialTimer);
    });
    document.getElementById("testimonials")?.addEventListener("mouseleave", () => {
      testimonialTimer = setInterval(nextTestimonial, 5500);
    });
  }
})();
