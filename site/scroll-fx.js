/*
 * AdShush Parallax & Progressive Scroll-Reveal Engine
 * Zero dependencies, GPU-composited translate3d, respects prefers-reduced-motion.
 */
(function () {
  "use strict";

  var prefersReduced =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var sections = Array.prototype.slice.call(
    document.querySelectorAll(".parallax-section, .hero-stage")
  );
  var dots = Array.prototype.slice.call(
    document.querySelectorAll(".chapter-rail a")
  );

  function markVisible(el) {
    if (el && !el.classList.contains("is-visible")) {
      el.classList.add("is-visible");
    }
  }

  function setActiveDot(sectionId) {
    if (!dots.length || !sectionId) return;
    dots.forEach(function (dot) {
      var target = dot.getAttribute("href");
      if (target === "#" + sectionId) {
        dot.classList.add("is-active");
        dot.setAttribute("aria-current", "true");
      } else {
        dot.classList.remove("is-active");
        dot.removeAttribute("aria-current");
      }
    });
  }

  if (prefersReduced) {
    sections.forEach(markVisible);
    return;
  }

  // Enable scroll-reveal hiding only when JS + motion are active.
  document.documentElement.classList.add("js-fx");

  // Always reveal hero immediately on load.
  document.querySelectorAll(".hero-stage").forEach(markVisible);

  // Reveal sections via IntersectionObserver as user scrolls into them.
  if ("IntersectionObserver" in window) {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            markVisible(entry.target);
          }
        });
      },
      {
        threshold: 0.18,
        rootMargin: "0px 0px -10% 0px",
      }
    );

    sections.forEach(function (sec) {
      revealObserver.observe(sec);
    });

    // Active chapter dot observer.
    if (dots.length) {
      var activeObserver = new IntersectionObserver(
        function (entries) {
          var best = null;
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              if (!best || entry.intersectionRatio > best.intersectionRatio) {
                best = entry;
              }
            }
          });
          if (best && best.target.id) {
            setActiveDot(best.target.id);
          }
        },
        {
          threshold: [0.25, 0.45, 0.65],
        }
      );

      sections.forEach(function (sec) {
        if (sec.id) activeObserver.observe(sec);
      });
    }
  } else {
    sections.forEach(markVisible);
  }

  // Deep-anchor safety: if a section is already above or inside the viewport on load, reveal it.
  function revealAlreadyPassed() {
    var vh = window.innerHeight || document.documentElement.clientHeight;
    sections.forEach(function (sec) {
      var rect = sec.getBoundingClientRect();
      if (rect.top < vh * 0.85) {
        markVisible(sec);
      }
    });
  }

  // 60fps multi-layer GPU parallax transforms.
  var ticking = false;
  function updateParallax() {
    ticking = false;
    var vh = window.innerHeight || document.documentElement.clientHeight;

    sections.forEach(function (sec) {
      var rect = sec.getBoundingClientRect();
      if (rect.bottom < -vh * 0.25 || rect.top > vh * 1.25) return;

      var progress = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
      if (progress < -1.2) progress = -1.2;
      if (progress > 1.2) progress = 1.2;

      var bgs = sec.querySelectorAll(".parallax-watermark, .parallax-orb");
      for (var i = 0; i < bgs.length; i++) {
        var bgShift = (-progress * 46).toFixed(2);
        bgs[i].style.transform = "translate3d(0, " + bgShift + "px, 0)";
      }

      var slows = sec.querySelectorAll('[data-parallax-depth="slow"]');
      for (var j = 0; j < slows.length; j++) {
        var slowShift = (-progress * 14).toFixed(2);
        slows[j].style.transform = "translate3d(0, " + slowShift + "px, 0)";
      }

      var fasts = sec.querySelectorAll('[data-parallax-depth="fast"]');
      for (var k = 0; k < fasts.length; k++) {
        var fastShift = (progress * 18).toFixed(2);
        fasts[k].style.transform = "translate3d(0, " + fastShift + "px, 0)";
      }
    });
  }

  function requestTick() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateParallax);
    }
  }

  window.addEventListener("scroll", requestTick, { passive: true });
  window.addEventListener("resize", requestTick, { passive: true });
  window.addEventListener("hashchange", function () {
    window.setTimeout(revealAlreadyPassed, 60);
  });

  revealAlreadyPassed();
  updateParallax();

  // Ensure demo video reliably autoplays muted inline when visible.
  var demoVideo = document.getElementById("adshush-demo-video");
  var demoBtn = document.getElementById("demo-toggle-btn");
  if (demoVideo) {
    demoVideo.muted = true;
    demoVideo.defaultMuted = true;
    demoVideo.playsInline = true;

    function tryPlayDemo() {
      var p = demoVideo.play();
      if (p && typeof p.catch === "function") {
        p.catch(function () {});
      }
    }

    tryPlayDemo();

    if ("IntersectionObserver" in window) {
      var videoObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting && !demoVideo.dataset.userPaused) {
              tryPlayDemo();
            }
          });
        },
        { threshold: 0.15 }
      );
      videoObserver.observe(demoVideo);
    }

    if (demoBtn) {
      demoBtn.addEventListener("click", function () {
        if (demoVideo.paused) {
          delete demoVideo.dataset.userPaused;
          tryPlayDemo();
          demoBtn.textContent = "Pause";
          demoBtn.setAttribute("aria-label", "Pause demo video");
        } else {
          demoVideo.dataset.userPaused = "1";
          demoVideo.pause();
          demoBtn.textContent = "Play";
          demoBtn.setAttribute("aria-label", "Play demo video");
        }
      });
    }
  }
})();
