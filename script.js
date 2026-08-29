// REGISTER GSAP PLUGINS
gsap.registerPlugin(ScrollTrigger, Flip);

// NEON CURSOR SPOTLIGHT TRACKING
const cursorGlow = document.getElementById("cursor-glow");
let mouseX = 0;
let mouseY = 0;
let glowX = 0;
let glowY = 0;

document.addEventListener("mousemove", (e) => {
  mouseX = e.clientX;
  mouseY = e.clientY;
});

// Smoothly interpolate cursor glow position
function animateCursor() {
  glowX += (mouseX - glowX) * 0.1;
  glowY += (mouseY - glowY) * 0.1;

  if (cursorGlow) {
    cursorGlow.style.transform = `translate(${glowX}px, ${glowY}px)`;
  }

  requestAnimationFrame(animateCursor);
}
animateCursor();

// INITIALIZE GSAP ANIMATIONS ONCE DOM IS LOADED
document.addEventListener("DOMContentLoaded", () => {

  // Ensure scroll is enabled
  document.body.style.overflow = "auto";

  // --- MOBILE MENU TOGGLE ---
  const hamburgerToggle = document.getElementById("hamburger-toggle");
  const navLinks = document.getElementById("nav-links");

  if (hamburgerToggle && navLinks) {
    hamburgerToggle.addEventListener("click", () => {
      hamburgerToggle.classList.toggle("is-active");
      navLinks.classList.toggle("is-active");
    });

    // Close mobile menu when any nav link is clicked
    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        hamburgerToggle.classList.remove("is-active");
        navLinks.classList.remove("is-active");
      });
    });
  }

  // --- SCENE 0: SCROLL-DRIVEN SPLIT REVEAL ---
  const revealScreen = document.getElementById("reveal-screen");
  const splitTop = document.querySelector(".split-top");
  const splitBottom = document.querySelector(".split-bottom");
  const nameContainer = document.getElementById("reveal-name-container");
  const logoName = nameContainer ? nameContainer.querySelector(".logo-name") : null;
  const logoTitle = nameContainer ? nameContainer.querySelector(".logo-title") : null;
  const navTarget = document.getElementById("nav-logo-target");

  function getTargetPos() {
    if (!navTarget) return { x: 48, y: 24 };
    const rect = navTarget.getBoundingClientRect();
    return { x: rect.left, y: rect.top };
  }

  if (revealScreen && splitTop && splitBottom && nameContainer) {
    const revealTl = gsap.timeline({
      scrollTrigger: {
        trigger: "body",
        start: "top top",
        end: "+=400", // 400px scroll range for full split & name move
        scrub: 0.5,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          if (self.progress > 0.9) {
            gsap.to(revealScreen, { autoAlpha: 0, duration: 0.2 });
          } else {
            gsap.to(revealScreen, { autoAlpha: 1, duration: 0.2 });
          }
        }
      }
    });

    // 1. Split top & bottom background
    revealTl.to(splitTop, { yPercent: -100, ease: "none" }, 0);
    revealTl.to(splitBottom, { yPercent: 100, ease: "none" }, 0);

    gsap.set(nameContainer, { xPercent: -50, yPercent: -50 });

    // 2. Move name container to navbar logo position
    revealTl.to(nameContainer, {
      top: () => getTargetPos().y + "px",
      left: () => getTargetPos().x + "px",
      xPercent: 0,
      yPercent: 0,
      ease: "none"
    }, 0);

    // 3. Transform typography
    if (logoName) {
      revealTl.to(logoName, {
        fontSize: "1.2rem",
        color: "#ffffff",
        letterSpacing: "-0.5px",
        ease: "none"
      }, 0);
    }

    if (logoTitle) {
      revealTl.to(logoTitle, {
        fontSize: "0.75rem",
        color: "#CD4B2B",
        ease: "none"
      }, 0);
    }
  }

  // --- RESPONSIVE GSAP ANIMATIONS VIA MATCHMEDIA ---
  const mm = gsap.matchMedia();

  // Desktop Breakpoint (992px and up)
  mm.add("(min-width: 992px)", () => {
    // SCENE 1: HERO ZOOM PINNING
    const heroTl = gsap.timeline({
      scrollTrigger: {
        trigger: ".hero-panel",
        start: "top top",
        end: "+=150%",
        pin: true,
        scrub: 1,
      }
    });

    heroTl.to(".hero-zoom-wrapper", {
      scale: 4,
      opacity: 0,
      ease: "power2.inOut",
      duration: 1
    }, 0);

    // Fade in second background (space/dust)
    gsap.to("#bg-space", {
      opacity: 1,
      scrollTrigger: {
        trigger: ".horizontal-panel",
        start: "top bottom",
        end: "top top",
        scrub: 1,
      }
    });

    // SCENE 2: EXPERIENCE HORIZONTAL SCROLL
    const horizontalPanel = document.querySelector(".horizontal-panel");
    const horizontalContainer = document.querySelector(".horizontal-scroll-container");

    if (horizontalContainer && horizontalPanel) {
      function getScrollAmount() {
        let containerWidth = horizontalContainer.scrollWidth;
        return -(containerWidth - window.innerWidth);
      }

      const tween = gsap.to(horizontalContainer, {
        x: getScrollAmount,
        ease: "none"
      });

      ScrollTrigger.create({
        trigger: horizontalPanel,
        start: "top top",
        end: () => `+=${getScrollAmount() * -1}`,
        pin: true,
        animation: tween,
        scrub: 1,
        invalidateOnRefresh: true
      });
    }

    // SCENE 3: PROJECTS HORIZONTAL SCROLL
    const projectsPanel = document.querySelector(".projects-horizontal-panel");
    const projectsContainer = document.querySelector(".projects-horizontal-container");

    if (projectsContainer && projectsPanel) {
      function getProjectsScrollAmount() {
        let containerWidth = projectsContainer.scrollWidth;
        return -(containerWidth - window.innerWidth);
      }

      const projectsTween = gsap.to(projectsContainer, {
        x: getProjectsScrollAmount,
        ease: "none"
      });

      ScrollTrigger.create({
        trigger: projectsPanel,
        start: "top top",
        end: () => `+=${getProjectsScrollAmount() * -1}`,
        pin: true,
        animation: projectsTween,
        scrub: 1,
        invalidateOnRefresh: true
      });
    }
  });

  // Mobile & Tablet Breakpoint (< 992px)
  mm.add("(max-width: 991px)", () => {
    // Fade in space background on scroll
    gsap.to("#bg-space", {
      opacity: 1,
      scrollTrigger: {
        trigger: ".horizontal-panel",
        start: "top 80%",
        end: "top 20%",
        scrub: 1,
      }
    });

    // Cards entry animation on mobile
    const mobileCards = gsap.utils.toArray(".horizontal-item:not(.spacer-item), .project-card-h");
    mobileCards.forEach((card) => {
      gsap.from(card, {
        y: 40,
        opacity: 0,
        duration: 0.8,
        ease: "power2.out",
        scrollTrigger: {
          trigger: card,
          start: "top 85%",
          toggleActions: "play none none reverse"
        }
      });
    });
  });

  // --- SCENE 4: STANDARD FADE INS ---
  const fadeSections = gsap.utils.toArray(".fade-in-section");
  fadeSections.forEach((section) => {
    gsap.from(section, {
      y: 50,
      opacity: 0,
      duration: 1,
      ease: "power3.out",
      scrollTrigger: {
        trigger: section,
        start: "top 80%",
        toggleActions: "play none none reverse"
      }
    });
  });

  // --- PROFILE IMAGE COLOR TRIGGER ON SCROLL ---
  const aboutImgFrame = document.querySelector(".about-img-frame");
  if (aboutImgFrame) {
    ScrollTrigger.create({
      trigger: aboutImgFrame,
      start: "top 75%",
      end: "bottom 25%",
      toggleClass: { targets: aboutImgFrame, className: "is-in-view" },
    });
  }

  // --- 1-CLICK COPY EMAIL WITH TOAST FEEDBACK ---
  const copyEmailBtn = document.getElementById("copy-email-btn");
  const toastNotification = document.getElementById("toast-notification");
  let toastTimeout;

  if (copyEmailBtn && toastNotification) {
    copyEmailBtn.addEventListener("click", () => {
      const email = copyEmailBtn.getAttribute("data-email") || "singhvishal.vs60@gmail.com";

      navigator.clipboard.writeText(email).then(() => {
        toastNotification.classList.add("is-visible");

        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
          toastNotification.classList.remove("is-visible");
        }, 2500);
      }).catch((err) => {
        console.error("Clipboard copy failed:", err);
      });
    });
  }

  // --- BENCHMARK & SKILL BAR FILL ANIMATIONS ON SCROLL ---
  const barFills = gsap.utils.toArray(".bar-fill[data-width]");
  barFills.forEach((fill) => {
    const targetWidth = fill.getAttribute("data-width");
    gsap.to(fill, {
      width: targetWidth,
      duration: 1.4,
      ease: "power2.out",
      scrollTrigger: {
        trigger: fill,
        start: "top 90%",
        toggleActions: "play none none reverse"
      }
    });
  });

  // --- NAVBAR SMOOTH SCROLL FOR GSAP TRIGGERED SECTIONS ---
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
      const targetId = this.getAttribute("href");
      if (!targetId || targetId === "#") return;

      const targetElem = document.querySelector(targetId);
      if (!targetElem) return;

      e.preventDefault();

      let targetPos = targetElem.offsetTop;

      // Check if target is a pinned ScrollTrigger element
      const triggers = ScrollTrigger.getAll();
      for (let st of triggers) {
        if (st.trigger === targetElem || (st.pin && st.pin === targetElem)) {
          targetPos = st.start;
          break;
        }
      }

      window.scrollTo({
        top: targetPos,
        behavior: "smooth"
      });
    });
  });

});

