// ---------- settings ----------
const featureRequestApi = "https://formspree.io/f/mvkorbjr";

// paddle: fill these in from your paddle dashboard.
// each price must be a recurring price with a card-required trial period.
const PADDLE_CONFIG = {
    environment: "sandbox", // change to "production" when you go live
    token: "REPLACE_WITH_CLIENT_SIDE_TOKEN",
    priceIds: {
        starter: "pri_REPLACE_STARTER",
        growth: "pri_REPLACE_GROWTH",
        scale: "pri_REPLACE_SCALE"
    }
};


// ---------- google analytics ----------
function trackEvent(eventName, params) {
    if (typeof window.gtag === "function") {
        window.gtag("event", eventName, params || {});
    }
}

// clicks on the main buttons (header and hero)
document.querySelectorAll("a[data-cta]").forEach(function (btn) {
    btn.addEventListener("click", function () {
        trackEvent("cta_click", {
            location: btn.textContent.trim().toLowerCase().replace(/\s+/g, " ")
        });
    });
});

// clicks on menu links, counted separately from the main buttons
var menuLinks = 'a[href="#features"], a[href="#how-it-works"], a[href="#pricing"]:not([data-cta]), a[href="#request"]';

document.querySelectorAll(menuLinks).forEach(function (link) {
    link.addEventListener("click", function () {
        trackEvent("section_navigation", {
            section: link.getAttribute("href").replace("#", "")
        });
    });
});


// ---------- paddle checkout ----------
const preorderMsg = document.getElementById("preorder-msg");
const successText = preorderMsg ? preorderMsg.textContent : "";
let paddleReady = false;

function showPreorderMsg(text) {
    if (!preorderMsg) return;
    preorderMsg.textContent = text;
    preorderMsg.hidden = false;
}

function startPaddle() {
    if (typeof window.Paddle === "undefined") {
        console.warn("Paddle.js did not load, checkout is off.");
        return;
    }

    if (PADDLE_CONFIG.token.indexOf("REPLACE") === 0) {
        console.warn("Paddle token is not set in index.js, checkout is off.");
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
                    var plan;
                    if (e.data && e.data.custom_data) {
                        plan = e.data.custom_data.plan;
                    }
                    trackEvent("preorder_completed", { plan: plan });
                    showPreorderMsg(successText);
                }
            }
        });

        paddleReady = true;
    } catch (error) {
        console.error("Paddle error:", error);
    }
}

startPaddle();

document.querySelectorAll("[data-paddle-plan]").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
        e.preventDefault();

        var plan = btn.getAttribute("data-paddle-plan");
        var priceId = PADDLE_CONFIG.priceIds[plan];

        trackEvent("pricing_cta_click", { plan: plan });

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


// ---------- feature request form ----------
const featureForm = document.getElementById("feature-form");
const featureFormMsg = document.getElementById("feature-form-msg");
const featureBtn = document.getElementById("feature-btn");

if (featureForm) {
    var btnText = featureBtn.textContent;

    featureForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        featureBtn.disabled = true;
        featureBtn.textContent = "Submitting...";
        featureFormMsg.classList.remove("show", "error");

        try {
            var res = await fetch(featureRequestApi, {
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
        }

        featureBtn.disabled = false;
        featureBtn.textContent = btnText;
    });
}


// ---------- side dots and fade in ----------
document.documentElement.classList.add("js-ready");

var sectionIds = [
    "hero",
    "feature-health",
    "feature-payments",
    "feature-smtp",
    "feature-reporting",
    "how-it-works",
    "pricing",
    "request"
];

var dots = document.querySelectorAll("[data-dot]");

// highlight the dot of the section we are looking at
function setActiveDot(id) {
    dots.forEach(function (dot) {
        dot.classList.toggle("active", dot.getAttribute("data-section") === id);
    });
}

var hasObserver = "IntersectionObserver" in window;

if (hasObserver) {
    var dotWatcher = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                setActiveDot(entry.target.id);
            }
        });
    }, { threshold: 0.35 });

    sectionIds.forEach(function (id) {
        var section = document.getElementById(id);
        if (section) dotWatcher.observe(section);
    });
}

// cards fade in when they come into view
var fadeItems = document.querySelectorAll(".feature-grid, .price-card, .request-card, .steps-list li");
var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (hasObserver && !reduceMotion) {
    var fadeWatcher = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add("in-view");
                fadeWatcher.unobserve(entry.target);
            }
        });
    }, { threshold: 0.2 });

    fadeItems.forEach(function (item) {
        fadeWatcher.observe(item);
    });
} else {
    fadeItems.forEach(function (item) {
        item.classList.add("in-view");
    });
}

// ---------- offer popup ----------
const offerPopup = document.getElementById("offer-popup");
const oneHour = 60 * 60 * 1000;

function openOfferPopup() {
    offerPopup.hidden = false;
    trackEvent("offer_popup_view");
}

function closeOfferPopup() {
    offerPopup.hidden = true;
    localStorage.setItem("offerPopupClosedAt", Date.now());
}

if (offerPopup) {
    var closedAt = localStorage.getItem("offerPopupClosedAt");

    // show it again only after one hour
    if (!closedAt || Date.now() - closedAt > oneHour) {
        setTimeout(openOfferPopup, 2000);
    }

    document.getElementById("offer-close").addEventListener("click", closeOfferPopup);

    document.getElementById("offer-cta").addEventListener("click", function () {
        trackEvent("offer_popup_click");
        closeOfferPopup();
    });

    // click on the dark area behind the card
    offerPopup.addEventListener("click", function (e) {
        if (e.target === offerPopup) {
            closeOfferPopup();
        }
    });

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !offerPopup.hidden) {
            closeOfferPopup();
        }
    });
}