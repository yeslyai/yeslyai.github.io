(function () {
  var C = window.YESLY_PAY; if (!C) return;
  var dlg = document.getElementById("pay"); if (!dlg || !dlg.showModal) return;
  var form = document.getElementById("payform"), msg = document.getElementById("paymsg"), go = document.getElementById("paygo");
  var plan = null, loading = null;
  var test = String(C.key).indexOf("pk_test") === 0;
  var fmt = function (n) { return "R" + (Math.round(n * 100) / 100).toFixed(2).replace(/\.00$/, "").replace(/\B(?=(\d{3})+(?!\d))/g, ","); };
  var $ = function (id) { return document.getElementById(id); };

  if (test) { var chip = document.createElement("div"); chip.className = "testchip"; chip.textContent = "Payments: TEST MODE, no real money"; document.body.appendChild(chip); $("paytest").hidden = false; }

  function calc(p) { var first = p.monthly * (1 - C.discount); return { first: first, setup: p.setup, total: first + p.setup }; }
  function show(state) { form.hidden = state !== "form"; $("paydone").hidden = state !== "done"; }
  function loadPaystack() {
    if (window.PaystackPop) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise(function (ok, bad) {
      var s = document.createElement("script"); s.src = "https://js.paystack.co/v2/inline.js";
      s.onload = ok; s.onerror = function () { loading = null; bad(new Error("load")); };
      document.head.appendChild(s);
    });
    return loading;
  }

  document.querySelectorAll(".buy-btn").forEach(function (b) {
    b.addEventListener("click", function () {
      plan = C.plans[b.dataset.plan]; var c = calc(plan);
      $("payplan").textContent = plan.name;
      $("payfirst").textContent = fmt(c.first); $("paywas").textContent = fmt(plan.monthly);
      $("paysetup").textContent = fmt(c.setup); $("paytotal").textContent = fmt(c.total);
      var link = !!plan.payLink; form.classList.toggle("linkmode", link);
      msg.textContent = ""; go.disabled = false; show("form");
      if (!test && !link) { go.disabled = true; msg.textContent = "Card payment opens soon. Join the early-access list below and we will email you."; }
      dlg.showModal(); if (!link) loadPaystack().catch(function () {});
    });
  });
  dlg.querySelectorAll("[data-close]").forEach(function (x) { x.addEventListener("click", function () { dlg.close(); }); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (plan.payLink) {
      if (!form.elements.agree.checked) { msg.textContent = "Please tick the box to accept the terms."; return; }
      msg.textContent = "Taking you to Paystack..."; go.disabled = true; window.location.href = plan.payLink; return;
    }
    var name = form.elements.name.value.trim(), biz = form.elements.business.value.trim(), email = form.elements.email.value.trim();
    if (!name || !biz || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg.textContent = "Please fill in your name, business name and a valid email."; return; }
    if (!form.elements.agree.checked) { msg.textContent = "Please tick the box to accept the terms."; return; }
    msg.textContent = "Opening the secure payment window..."; go.disabled = true;
    var c = calc(plan);
    loadPaystack().then(function () {
      dlg.close();
      new window.PaystackPop().newTransaction({
        key: C.key, email: email, currency: C.currency, amount: Math.round(c.total * 100),
        firstName: name.split(" ")[0], lastName: name.split(" ").slice(1).join(" "),
        metadata: { custom_fields: [
          { display_name: "Package", variable_name: "package", value: plan.name },
          { display_name: "Business", variable_name: "business", value: biz },
          { display_name: "Offer", variable_name: "offer", value: "25% off first month + setup" }
        ] },
        onSuccess: function (t) { $("payref").textContent = t.reference || ""; $("payemail").textContent = email; show("done"); dlg.showModal(); },
        onCancel: function () { go.disabled = false; msg.textContent = "Payment cancelled. Nothing was charged."; show("form"); dlg.showModal(); }
      });
    }).catch(function () { go.disabled = false; msg.textContent = "Couldn't open the payment window. Check your connection and try again, or email info@yesly.co.za."; });
  });
})();
