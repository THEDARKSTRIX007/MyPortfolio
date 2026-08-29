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
        invalidateOnRefresh: true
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


  // --- SCENE 1: HERO ZOOM PINNING ---
  const heroTl = gsap.timeline({
    scrollTrigger: {
      trigger: ".hero-panel",
      start: "top top",
      end: "+=150%", // Scroll distance to complete animation
      pin: true,
      scrub: 1, // Smooth scrubbing
    }
  });

  // Scale up the content massively like zooming into a movie title
  heroTl.to(".hero-zoom-wrapper", {
    scale: 4,
    opacity: 0,
    ease: "power2.inOut",
    duration: 1
  }, 0);

  // Fade in the second background (space/dust) while scrolling past hero
  gsap.to("#bg-space", {
    opacity: 1,
    scrollTrigger: {
      trigger: ".horizontal-panel",
      start: "top bottom",
      end: "top top",
      scrub: 1,
    }
  });

  // --- SCENE 2: EXPERIENCE HORIZONTAL SCROLL ---
  const horizontalPanel = document.querySelector(".horizontal-panel");
  const horizontalContainer = document.querySelector(".horizontal-scroll-container");

  if (horizontalContainer && horizontalPanel) {
    // Calculate how far to move left: 
    // Total width of container minus the width of the viewport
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
      end: () => `+=${getScrollAmount() * -1}`, // Scroll distance equals the pixel width of the horizontal movement
      pin: true,
      animation: tween,
      scrub: 1,
      invalidateOnRefresh: true
    });
  }

  // --- SCENE 3: PROJECTS HORIZONTAL SCROLL ---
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
