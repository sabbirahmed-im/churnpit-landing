// ---------- Config ----------
const featureRequestApi = "https://formspree.io/f/mvkorbjr";

// Paddle: fill these in from your Paddle dashboard.
// Each price must be a recurring price with a card-required trial period.
const PADDLE_CONFIG = {
    environment: "sandbox", // change to "production" when you go live
    token: "REPLACE_WITH_CLIENT_SIDE_TOKEN",
    priceIds: {
        starter: "pri_REPLACE_STARTER",
        growth: "pri_REPLACE_GROWTH",
        scale: "pri_REPLACE_SCALE"
    }
};

// ---------- Analytics ----------
function trackEvent(eventName, params = {}) {
    if (typeof window.gtag === "function") {
        window.gtag("event", eventName, params);
    }
}

// Primary CTA clicks (header + hero buttons that scroll to pricing).
document.querySelectorAll("a[data-cta]").forEach((btn) => {
    btn.addEventListener("click", () => {
        trackEvent("cta_click", {
            location: btn.textContent.trim().toLowerCase().replace(/\s+/g, " ")
        });
    });
});

// Navigation intent, tracked separately from primary CTA clicks.
document.querySelectorAll('a[href="#features"], a[href="#how-it-works"], a[href="#pricing"]:not([data-cta]), a[href="#request"]').forEach((link) => {
    link.addEventListener("click", () => {
        trackEvent("section_navigation", {
            section: link.getAttribute("href").replace("#", "")
        });
    });
});

// ---------- Paddle pre-order checkout ----------
const preorderMsg = document.getElementById("preorder-msg");
const PREORDER_SUCCESS_TEXT = preorderMsg ? preorderMsg.textContent : "";
let paddleReady = false;

function showPreorderMsg(text) {
    if (!preorderMsg) return;
    preorderMsg.textContent = text;
    preorderMsg.hidden = false;
}

function initPaddle() {
    if (typeof window.Paddle === "undefined") {
        console.warn("Paddle.js did not load. Checkout is disabled.");
        return;
    }
    if (PADDLE_CONFIG.token.indexOf("REPLACE") === 0) {
        console.warn("Paddle token is not set in index.js. Checkout is disabled.");
        return;
    }
    try {
        if (PADDLE_CONFIG.environment === "sandbox") {
            window.Paddle.Environment.set("sandbox");
        }
        window.Paddle.Initialize({
            token: PADDLE_CONFIG.token,
            eventCallback: function (e) {
                if (e.name === "checkout.completed") {
                    const plan = e.data && e.data.custom_data ? e.data.custom_data.plan : undefined;
                    trackEvent("preorder_completed", { plan: plan });
                    showPreorderMsg(PREORDER_SUCCESS_TEXT);
                }
            }
        });
        paddleReady = true;
    } catch (error) {
        console.error("Paddle init error:", error);
    }
}

initPaddle();

document.querySelectorAll("[data-paddle-plan]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
        e.preventDefault();
        const plan = btn.getAttribute("data-paddle-plan");
        trackEvent("pricing_cta_click", { plan: plan });

        const priceId = PADDLE_CONFIG.priceIds[plan];
        if (!paddleReady || !priceId || priceId.indexOf("REPLACE") !== -1) {
            showPreorderMsg("Checkout isn't available right now. Please email support@orviton.com and we'll set up your pre-order.");
            return;
        }

        window.Paddle.Checkout.open({
            items: [{ priceId: priceId, quantity: 1 }],
            customData: { plan: plan }
        });
    });
});

// ---------- Feature request form ----------
const featureForm = document.getElementById("feature-form");
const featureFormMsg = document.getElementById("feature-form-msg");
const featureBtn = document.getElementById("feature-btn");
const featureBtnText = featureBtn ? featureBtn.textContent : "Submit request";

if (featureForm) {
    featureForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        featureBtn.disabled = true;
        featureBtn.textContent = "Submitting...";
        featureFormMsg.classList.remove("show", "error");

        try {
            const res = await fetch(featureRequestApi, {
                method: "POST",
                headers: { "Accept": "application/json" },
                body: new FormData(featureForm)
            });

            if (res.ok) {
                trackEvent("feature_request", { method: "formspree" });
                featureFormMsg.textContent = "Thanks, we've got it. We read every request.";
                featureFormMsg.classList.add("show");
                featureForm.reset();
            } else {
                featureFormMsg.textContent = "Something went wrong. Please try again in a moment.";
                featureFormMsg.classList.add("show", "error");
            }
        } catch (error) {
            console.error("Feature request error:", error);
            featureFormMsg.textContent = "Network error. Please check your connection and try again.";
            featureFormMsg.classList.add("show", "error");
        } finally {
            featureBtn.disabled = false;
            featureBtn.textContent = featureBtnText;
        }
    });
}

// ---------- Section dots + scroll reveal ----------
(function () {
    document.documentElement.classList.add("js-ready");

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // dark: true = section has a dark/blue background, so the dots turn light.
    var sectionEls = [
        { id: "hero", dark: true },
        { id: "feature-health", dark: false },
        { id: "feature-payments", dark: false },
        { id: "feature-smtp", dark: false },
        { id: "feature-reporting", dark: false },
        { id: "how-it-works", dark: false },
        { id: "pricing", dark: true },
        { id: "request", dark: true }
    ].map(function (s) {
        s.el = document.getElementById(s.id);
        return s;
    }).filter(function (s) { return s.el; });

    var dotsNav = document.querySelector(".section-dots");
    var dotLinks = dotsNav ? Array.prototype.slice.call(dotsNav.querySelectorAll("[data-dot]")) : [];

    function setActiveSection(id, dark) {
        dotLinks.forEach(function (a) {
            a.classList.toggle("active", a.getAttribute("data-section") === id);
        });
        if (dotsNav) dotsNav.classList.toggle("on-dark", !!dark);
    }

    if ("IntersectionObserver" in window && sectionEls.length) {
        var current = sectionEls[0].id;
        // Low threshold so tall sections (like pricing on mobile) still register.
        var spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    var match = sectionEls.filter(function (s) { return s.el === entry.target; })[0];
                    if (match) {
                        current = match.id;
                        setActiveSection(match.id, match.dark);
                    }
                }
            });
        }, { threshold: [0.35] });

        sectionEls.forEach(function (s) { spy.observe(s.el); });
        setActiveSection(current, sectionEls[0].dark);
    }

    var revealTargets = document.querySelectorAll(".feature-grid, .price-card, .request-card, .steps-list li");
    if ("IntersectionObserver" in window && revealTargets.length && !reduceMotion) {
        var reveal = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("in-view");
                    reveal.unobserve(entry.target);
                }
            });
        }, { threshold: 0.2 });
        revealTargets.forEach(function (el) { reveal.observe(el); });
    } else {
        revealTargets.forEach(function (el) { el.classList.add("in-view"); });
    }
})();