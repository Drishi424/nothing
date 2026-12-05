(() => {
  const SECRET_PASSCODE = "0612";

  /* =========================================================================
     EMAILJS SETUP & CREDENTIALS (Update these 4 values with your own)
     =========================================================================
     How to set up your free EmailJS account & templates:
     1. Sign up at https://www.emailjs.com/ (free tier works on static sites).
     2. Go to "Email Services" -> "Add New Service" (e.g. Gmail) -> connect
        your email and copy your Service ID below.
     3. Go to "Email Templates" -> create two templates (or one template and
        paste its ID into both fields below):
        - Set "To Email" to your own email address where you want alerts.
        - Set "Subject" to: {{subject}}
        - Set "Content" (Body) to: {{message}}
        Copy each Template ID below.
     4. Go to "Account" -> "API Keys" -> copy your Public Key below.
     ========================================================================= */
  const EMAILJS_CONFIG = {
    publicKey: "ZBYP_a6rslZfcxMiZ",
    serviceId: "service_w9y3wl6",
    templateIdGiftOpened: "template_a8rudlc",
    templateIdSecretUnlocked: "template_zcsz0u5"
  };

  function isEmailConfigured(templateId) {
    return (
      typeof window.emailjs !== "undefined" &&
      EMAILJS_CONFIG.publicKey &&
      !EMAILJS_CONFIG.publicKey.startsWith("YOUR_") &&
      EMAILJS_CONFIG.serviceId &&
      !EMAILJS_CONFIG.serviceId.startsWith("YOUR_") &&
      templateId &&
      !templateId.startsWith("YOUR_")
    );
  }

  if (
    typeof window.emailjs !== "undefined" &&
    EMAILJS_CONFIG.publicKey &&
    !EMAILJS_CONFIG.publicKey.startsWith("YOUR_")
  ) {
    window.emailjs.init({ publicKey: EMAILJS_CONFIG.publicKey });
  }

  /**
   * Sends a silent background email via EmailJS.
   * Never blocks or breaks the website if offline, unconfigured, or failing.
   */
  async function sendEmailNotification({ templateId, subject, message }) {
    if (!isEmailConfigured(templateId)) return;

    try {
      await window.emailjs.send(
        EMAILJS_CONFIG.serviceId,
        templateId,
        {
          subject,
          message,
          sent_at: new Date().toLocaleString()
        },
        { publicKey: EMAILJS_CONFIG.publicKey }
      );
    } catch (_error) {
      // Fail silently so the user experience is never affected
    }
  }

  const body = document.body;
  const giftScreen = document.getElementById("gift-screen");
  const giftTrigger = document.getElementById("gift-trigger");
  const mainSite = document.getElementById("main-site");

  const carouselTrack = document.getElementById("carousel-track");
  const heritageScroll = document.getElementById("heritage-scroll");
  const scrollPaper = document.getElementById("scroll-paper");

  const secretPage = document.getElementById("secret-page");
  const secretBackBtn = document.getElementById("secret-back-btn");
  const secretLock = document.getElementById("secret-lock");
  const secretForm = document.getElementById("secret-form");
  const secretPassword = document.getElementById("secret-password");
  const secretError = document.getElementById("secret-error");
  const secretContent = document.getElementById("secret-content");
  const secretQuestionStage = document.getElementById("secret-question-stage");
  const secretAccepted = document.getElementById("secret-accepted");
  const yesBtn = document.getElementById("yes-btn");
  const noBtn = document.getElementById("no-btn");

  let giftOpened = false;
  let scrollOpened = false;
  let scrollAnimating = false;
  let savedScrollY = 0;

  let yesFontSize = 16;
  let noClicks = 0;

  /* -----------------------------------------
     1. Opening Screen – Gift Wrap
     ----------------------------------------- */
  function openGift() {
    if (giftOpened) return;
    giftOpened = true;

    giftTrigger.classList.add("is-opening");
    giftScreen.classList.add("is-opening");

    window.setTimeout(() => {
      giftScreen.classList.add("is-fading-out");
      mainSite.hidden = false;
      body.classList.remove("is-locked");
      void mainSite.offsetWidth;

      requestAnimationFrame(() => {
        mainSite.classList.add("is-visible");
        observeReveals();
      });

      window.setTimeout(() => {
        giftScreen.hidden = true;

        // Notification 1: Silent email right after the gift unwrap animation completes
        sendEmailNotification({
          templateId: EMAILJS_CONFIG.templateIdGiftOpened,
          subject: "Garima opened the gift",
          message: "She just opened the birthday gift website."
        });
      }, 900);
    }, 560);
  }

  giftTrigger.addEventListener("click", openGift);

  /* -----------------------------------------
     Scroll Reveal Observer
     ----------------------------------------- */
  function observeReveals() {
    const revealEls = document.querySelectorAll(".reveal");

    if (!("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-in-view"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in-view");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );

    revealEls.forEach((el) => observer.observe(el));
  }

  /* -----------------------------------------
     2B. Memories Auto-Sliding Carousel
     ----------------------------------------- */
  const MEMORY_ITEMS = [
    { emoji: "🌸", label: "Photo 1" },
    { emoji: "🌷", label: "Photo 2" },
    { emoji: "✨", label: "Photo 3" },
    { emoji: "🎀", label: "Photo 4" },
    { emoji: "🤍", label: "Photo 5" },
    { emoji: "🌙", label: "Photo 6" }
  ];

  function buildCarousel() {
    const fragment = document.createDocumentFragment();
    const duplicatedItems = [...MEMORY_ITEMS, ...MEMORY_ITEMS];

    duplicatedItems.forEach((item) => {
      const card = document.createElement("div");
      card.className = "memory-card";

      const emojiSpan = document.createElement("span");
      emojiSpan.className = "memory-emoji";
      emojiSpan.setAttribute("aria-hidden", "true");
      emojiSpan.textContent = item.emoji;

      const labelSpan = document.createElement("span");
      labelSpan.className = "memory-label";
      labelSpan.textContent = item.label;

      card.appendChild(emojiSpan);
      card.appendChild(labelSpan);
      fragment.appendChild(card);
    });

    carouselTrack.appendChild(fragment);
  }

  buildCarousel();

  // Clicking any empty memory card secretly opens the Secret Page
  carouselTrack.addEventListener("click", (event) => {
    const card = event.target.closest(".memory-card");
    if (card) {
      openSecretPage();
    }
  });

  /* -----------------------------------------
     2C. Heritage Scroll Letter Animation
     ----------------------------------------- */
  function settleScrollHeight() {
    if (heritageScroll.classList.contains("is-settled")) return;
    heritageScroll.classList.add("is-settled");
    scrollPaper.style.maxHeight = "";
  }

  function openHeritageScroll() {
    if (scrollOpened || scrollAnimating) return;
    scrollAnimating = true;

    heritageScroll.classList.add("is-shaking");

    window.setTimeout(() => {
      heritageScroll.classList.remove("is-shaking");
      heritageScroll.classList.remove("is-closed");

      // Measure full content height so the unroll animation reveals every line
      const fullHeight = scrollPaper.scrollHeight;
      scrollPaper.style.maxHeight = `${fullHeight}px`;
      void scrollPaper.offsetWidth;

      heritageScroll.classList.add("is-open");
      heritageScroll.setAttribute("aria-expanded", "true");
      heritageScroll.removeAttribute("tabindex");
      heritageScroll.removeAttribute("role");
      scrollPaper.setAttribute("aria-hidden", "false");
      scrollOpened = true;
      scrollAnimating = false;

      scrollPaper.addEventListener(
        "transitionend",
        (event) => {
          if (event.propertyName === "max-height") {
            settleScrollHeight();
          }
        },
        { once: true }
      );

      // Fallback in case reduced motion or browser skips transitionend
      window.setTimeout(settleScrollHeight, 1250);
    }, 480);
  }

  heritageScroll.addEventListener("click", openHeritageScroll);
  heritageScroll.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openHeritageScroll();
    }
  });

  /* -----------------------------------------
     3. Secret Page
     ----------------------------------------- */
  function resetSecretState() {
    secretForm.reset();
    secretError.textContent = "";
    secretLock.classList.remove("is-wrong");
    secretLock.hidden = false;
    secretContent.hidden = true;
    secretQuestionStage.hidden = false;
    secretAccepted.hidden = true;

    yesFontSize = 16;
    noClicks = 0;
    yesBtn.style.fontSize = `${yesFontSize}px`;
    yesBtn.style.padding = "";
    noBtn.style.fontSize = "16px";
    noBtn.style.padding = "";
    noBtn.style.opacity = "1";
  }

  function openSecretPage() {
    savedScrollY = window.scrollY;
    resetSecretState();

    secretPage.hidden = false;
    body.classList.add("is-locked");
    void secretPage.offsetWidth;

    requestAnimationFrame(() => {
      secretPage.classList.add("is-visible");
      secretPassword.focus({ preventScroll: true });
    });
  }

  function closeSecretPage() {
    secretPage.classList.remove("is-visible");

    window.setTimeout(() => {
      secretPage.hidden = true;
      body.classList.remove("is-locked");
      window.scrollTo({ top: savedScrollY, behavior: "instant" });
      resetSecretState();
    }, 420);
  }

  secretBackBtn.addEventListener("click", closeSecretPage);

  secretForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const entered = secretPassword.value.trim();

    if (entered === SECRET_PASSCODE) {
      secretError.textContent = "";
      secretLock.hidden = true;
      secretContent.hidden = false;

      // Notification 2: Silent email only after password 0612 is entered correctly
      sendEmailNotification({
        templateId: EMAILJS_CONFIG.templateIdSecretUnlocked,
        subject: "Garima entered the secret section",
        message: "She entered the correct password and opened the secret page."
      });
      return;
    }

    secretError.textContent = "That doesn’t seem right… try again softly.";
    secretLock.classList.remove("is-wrong");
    // Force reflow so repeated wrong attempts replay the gentle shake
    void secretLock.offsetWidth;
    secretLock.classList.add("is-wrong");
    secretPassword.select();
  });

  noBtn.addEventListener("click", () => {
    noClicks += 1;
    yesFontSize += 10;

    yesBtn.style.fontSize = `${yesFontSize}px`;
    // Keep vertical/horizontal padding balanced as font grows very large
    if (yesFontSize > 46) {
      yesBtn.style.padding = "0.45em 1.25em";
    }

    const nextNoSize = Math.max(7, Number((16 - noClicks * 1.5).toFixed(1)));
    const nextNoOpacity = Math.max(0.42, Number((1 - noClicks * 0.08).toFixed(2)));
    noBtn.style.fontSize = `${nextNoSize}px`;
    noBtn.style.opacity = `${nextNoOpacity}`;
  });

  yesBtn.addEventListener("click", () => {
    secretQuestionStage.hidden = true;
    secretAccepted.hidden = false;
  });
})();
