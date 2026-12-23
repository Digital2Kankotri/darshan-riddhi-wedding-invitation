/* =====================================================================
   DARSHAN & RIDDHI — INTERACTIVE RIBBON & TRAVELING DIAMOND RING ENGINE
   ===================================================================== */

(() => {
  'use strict';

  const body = document.body;
  const coverOverlay = document.getElementById('coverOverlay');
  const openSealBtn = document.getElementById('openSealBtn');
  const coverHint = document.getElementById('coverHint');
  const travelingRing = document.getElementById('travelingRing');
  const scrollCue = document.getElementById('scrollCue');

  const sectionHero = document.getElementById('sectionHero');
  const heroRingAnchor = document.getElementById('heroRingAnchor');
  const spiralStage = document.getElementById('spiralStage');
  const spiralCanvas = document.getElementById('spiralProceduralCanvas');

  const sectionHands = document.getElementById('sectionHands');
  const handLeftWrap = document.getElementById('handLeftWrap');
  const handRightWrap = document.getElementById('handRightWrap');
  const handsRingAnchor = document.getElementById('handsRingAnchor');
  const notNowWrap = document.getElementById('notNowWrap');

  const scheduleTimeline = document.getElementById('scheduleTimeline');
  const scheduleRows = Array.from(document.querySelectorAll('.schedule-row'));
  const venueSealAnchor = document.getElementById('venueSealAnchor');
  const replayTourBtn = document.getElementById('replayTourBtn');

  const RING_W = 78;
  const RING_H = 96;

  let isOpened = false;
  let isOpening = false;
  let openAnimProgress = 0; // 0 = sealed on cover, 1 = settled in hero medallion
  let openAnimRaf = null;
  let scrollRaf = null;

  // Automatic cinematic tour state
  let autoTourActive = false;
  let autoTourRaf = null;
  let autoTourStartTime = 0;
  let autoTourPlan = [];
  let userCancelledTour = false;

  // ===================================================================
  // 1. GENTLE SYNTHESIZED CHIME ON SEAL TAP (Zero external audio files)
  // ===================================================================
  function playUnlockChime() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      if (ctx.state === 'suspended') ctx.resume();
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const now = ctx.currentTime + i * 0.085;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.04, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.4);
      });
    } catch {
      // Ignore autoplay errors silently
    }
  }

  // ===================================================================
  // 2. MATHEMATICAL 3D CREAM SILK SPIRAL RIBBON (Primary Fallback/Renderer)
  //    Renders ultra-crisp pearly champagne silk corkscrew curls if image missing
  // ===================================================================
  function drawProceduralSpiralRibbon() {
    if (!spiralCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = spiralStage.clientWidth || 440;
    const h = spiralStage.clientHeight || 820;
    spiralCanvas.width = Math.round(w * dpr);
    spiralCanvas.height = Math.round(h * dpr);
    const ctx = spiralCanvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const amp = Math.min(w * 0.165, 68); // elegant spiral radius
    const ribW = Math.min(w * 0.145, 58); // ribbon vertical band width
    const turns = 3.25;
    const steps = 420;
    const yStart = -24;
    const yEnd = h + 18;

    function sample(t) {
      // Gentle lead-in straight ribbon from medallion bottom
      const leadIn = Math.min(1, t / 0.14);
      const env = leadIn * (1 - 0.18 * Math.pow(Math.max(0, (t - 0.82) / 0.18), 1.6));
      const angle = t * turns * Math.PI * 2 - Math.PI * 0.4;
      const x = cx + Math.sin(angle) * amp * env;
      const z = Math.cos(angle); // +1 front, -1 back
      const y = yStart + (yEnd - yStart) * t;
      // Width narrows slightly at tail tip
      const taper = t > 0.9 ? 1 - ((t - 0.9) / 0.1) * 0.72 : 1;
      const hHalf = (ribW * 0.52) * taper;
      return { x, y, z, angle, hHalf, dx: Math.cos(angle) * amp * env };
    }

    // Soft cast shadows beneath the entire spiral first
    ctx.save();
    ctx.filter = 'blur(14px)';
    for (let i = 0; i < steps - 1; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const p0 = sample(t0);
      const p1 = sample(t1);
      ctx.beginPath();
      ctx.moveTo(p0.x + 8, p0.y - p0.hHalf * 0.4 + 14);
      ctx.lineTo(p1.x + 8, p1.y - p1.hHalf * 0.4 + 14);
      ctx.lineTo(p1.x + 8, p1.y + p1.hHalf * 0.9 + 14);
      ctx.lineTo(p0.x + 8, p0.y + p0.hHalf * 0.9 + 14);
      ctx.closePath();
      ctx.fillStyle = p0.z > 0 ? 'rgba(170, 128, 108, 0.18)' : 'rgba(170, 128, 108, 0.10)';
      ctx.fill();
    }
    ctx.restore();

    // Draw back faces first (z <= 0), then front faces (z > 0) for true 3D helical crossing!
    function renderPass(wantFront) {
      for (let i = 0; i < steps; i++) {
        const t0 = i / steps;
        const t1 = (i + 1) / steps;
        const p0 = sample(t0);
        const p1 = sample(t1);
        const isFront = (p0.z + p1.z) * 0.5 > 0;
        if (isFront !== wantFront) continue;

        // Compute realistic satin specular lighting
        const light = isFront
          ? 0.52 + 0.48 * Math.pow(Math.max(0, Math.sin(p0.angle + 0.7)), 1.6)
          : 0.25 + 0.22 * (0.5 + 0.5 * Math.cos(p0.angle + 0.4));

        // Champagne ivory silky tones matching reference video
        let r, g, b;
        if (isFront) {
          r = Math.round(236 + 19 * light);
          g = Math.round(224 + 28 * light);
          b = Math.round(203 + 42 * light);
        } else {
          r = Math.round(212 + 24 * light);
          g = Math.round(196 + 26 * light);
          b = Math.round(173 + 28 * light);
        }

        // Ribbon band thickness tilted gently by perspective
        const tilt0 = Math.cos(p0.angle) * 6;
        const tilt1 = Math.cos(p1.angle) * 6;

        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y - p0.hHalf + tilt0);
        ctx.lineTo(p1.x, p1.y - p1.hHalf + tilt1);
        ctx.lineTo(p1.x, p1.y + p1.hHalf + tilt1);
        ctx.lineTo(p0.x, p0.y + p0.hHalf + tilt0);
        ctx.closePath();

        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fill();
        // Micro-stroke to prevent hairline subpixel seams between quads
        ctx.strokeStyle = `rgb(${r},${g},${b})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();

        // Crisp pearly highlight ridge along the upper edge of front curls
        if (isFront) {
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y - p0.hHalf + tilt0 + 1.5);
          ctx.lineTo(p1.x, p1.y - p1.hHalf + tilt1 + 1.5);
          ctx.strokeStyle = `rgba(255, 253, 248, ${0.42 + 0.45 * light})`;
          ctx.lineWidth = 1.6;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y + p0.hHalf + tilt0 - 1);
          ctx.lineTo(p1.x, p1.y + p1.hHalf + tilt1 - 1);
          ctx.strokeStyle = 'rgba(202, 181, 152, 0.36)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      }
    }

    renderPass(false);
    renderPass(true);
  }

  function initSpiralSource() {
    spiralStage.classList.add('use-procedural');
    drawProceduralSpiralRibbon();
  }

  // ===================================================================
  // 3. HELPERS — COORDINATE & EASING MATH
  // ===================================================================
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function rectCenter(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, rect: r };
  }

  // ===================================================================
  // 4. POSITION THE TRAVELING DIAMOND RING ACROSS EVERY SINGLE SECTION
  //    Using viewport-fixed coordinates so it seamlessly bridges sections!
  // ===================================================================
  function updateScene() {
    scrollRaf = null;

    // CASE A: Cover still sealed — ring sits centered on the cover gold wax seal
    if (!isOpened && !isOpening) {
      const s = rectCenter(openSealBtn);
      travelingRing.style.transform = `translate3d(${s.x - RING_W / 2}px, ${s.y - RING_H / 2 - 4}px, 0) scale(1.06) rotate(0deg)`;
      travelingRing.style.opacity = '1';
      travelingRing.classList.add('is-idle-float');
      return;
    }

    // CASE B: During seal-tap opening transition — ring gently glides from cover seal to hero anchor
    if (isOpening && openAnimProgress < 1) {
      const s = rectCenter(openSealBtn);
      const h = rectCenter(heroRingAnchor);
      const t = easeInOutCubic(openAnimProgress);
      const x = lerp(s.x, h.x, t);
      const y = lerp(s.y - 4, h.y, t);
      const sc = lerp(1.06, 0.94, t);
      const rot = Math.sin(t * Math.PI) * 10;
      travelingRing.style.transform = `translate3d(${x - RING_W / 2}px, ${y - RING_H / 2}px, 0) scale(${sc}) rotate(${rot}deg)`;
      travelingRing.style.opacity = '1';
      return;
    }

    // CASE C: Fully unlocked scroll journey!
    const vh = window.innerHeight;
    const focalY = vh * 0.44; // sweet-spot reading horizon inside phone screen

    // Compute viewport Y of each key waypoint
    const heroPt = rectCenter(heroRingAnchor);
    const spiralRect = spiralStage.getBoundingClientRect();
    const handsPt = rectCenter(handsRingAnchor);
    const schedRect = scheduleTimeline.getBoundingClientRect();
    const pearlLineX = schedRect.left + (window.innerWidth <= 480 ? 80 : 93);
    const sealPt = rectCenter(venueSealAnchor);

    let x = heroPt.x;
    let y = heroPt.y;
    let sc = 0.92;
    let rot = 0;

    // 1. Inside Hero Medallion -> top of Spiral Ribbon
    if (spiralRect.top > focalY) {
      x = heroPt.x;
      y = heroPt.y;
      sc = 0.94;
      rot = 0;
      travelingRing.classList.add('is-idle-float');
    }
    // 2. Weaving gracefully down the 3D Cream Silk Spiral Ribbon!
    else if (spiralRect.bottom > focalY) {
      travelingRing.classList.remove('is-idle-float');
      const p = clamp((focalY - spiralRect.top) / spiralRect.height, 0, 1);
      const swirlAmp = Math.min(spiralRect.width * 0.145, 58);
      const env = Math.min(1, p / 0.12) * (1 - 0.55 * Math.pow(Math.max(0, (p - 0.85) / 0.15), 1.4));
      x = spiralRect.left + spiralRect.width / 2 + Math.sin(p * 3.25 * Math.PI * 2 - Math.PI * 0.4) * swirlAmp * env;
      y = focalY;
      sc = 0.88 + 0.08 * Math.cos(p * 3.25 * Math.PI * 2);
      rot = Math.cos(p * 3.25 * Math.PI * 2) * 14;
    }
    // 3. Approaching & arriving at the Reaching Hands! ("NOT NOW!!!")
    else if (handsPt.y > focalY - 95) {
      travelingRing.classList.remove('is-idle-float');
      const handStart = spiralRect.bottom;
      const t = clamp((focalY - handStart) / Math.max(120, handsPt.y - handStart), 0, 1);
      const te = easeInOutCubic(t);
      const center = spiralRect.left + spiralRect.width / 2;
      x = lerp(center, handsPt.x - 4, te);
      y = lerp(focalY, handsPt.y - 6, Math.max(0, (t - 0.35) / 0.65));
      // Keep the ring slightly pinned smoothly inside hands range
      if (handsPt.y < focalY) {
        y = handsPt.y - 6;
      }
      sc = lerp(0.84, 0.68, te);
      rot = lerp(6, -6, te);
    }
    // 4. Sliding along the Schedule Twisting Blush Satin Ribbon past every pearl bead!
    else if (schedRect.bottom > focalY + 12) {
      travelingRing.classList.remove('is-idle-float');
      const startTransitionY = handsPt.y;
      const distIntoSched = clamp((focalY - schedRect.top) / schedRect.height, 0, 1);
      const blendIn = clamp((focalY - (startTransitionY + 95)) / 140, 0, 1);
      const be = easeInOutCubic(blendIn);
      const twistRibbonCenter = document.getElementById('twistingRibbonSvg').getBoundingClientRect();
      const ribbonCenterX = twistRibbonCenter.left + twistRibbonCenter.width / 2;
      const weave = Math.sin(distIntoSched * 5.2 * Math.PI) * 5;
      x = lerp(handsPt.x - 4, ribbonCenterX + weave, be);
      y = blendIn < 1 ? lerp(handsPt.y - 6, focalY, be) : focalY;
      sc = lerp(0.68, 0.56, be);
      rot = Math.cos(distIntoSched * 5.2 * Math.PI) * 14;
    }
    // 5. Final descent from Schedule ribbon -> LOCKS into the Final Gold Wax Seal!
    else {
      travelingRing.classList.remove('is-idle-float');
      const leaveY = schedRect.bottom - 12;
      const t = clamp((focalY - leaveY) / Math.max(120, (sealPt.y - leaveY)), 0, 1);
      // Also allow reaching 100% locked even on shorter viewports when scrolled near bottom
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      const bottomBoost = clamp((window.scrollY - (maxScroll - 180)) / 140, 0, 1);
      const p = Math.max(t, bottomBoost);
      const pe = easeInOutCubic(p);

      x = lerp(pearlLineX, sealPt.x, pe);
      y = lerp(focalY, sealPt.y - 3, pe);
      sc = lerp(0.62, 0.92, pe);
      rot = lerp(12, 0, pe);

      venueSealAnchor.classList.toggle('is-stamped', p > 0.86);
    }

    // Remove stamp glow if scrolled back up into schedule
    if (schedRect.bottom > focalY + 12) {
      venueSealAnchor.classList.remove('is-stamped');
    }

    travelingRing.style.transform = `translate3d(${x - RING_W / 2}px, ${y - RING_H / 2}px, 0) scale(${sc}) rotate(${rot}deg)`;
    travelingRing.style.opacity = '1';

    // ----- Reaching Hands Parallax Slide + "NOT NOW!!!" Trigger -----
    const handsEnter = clamp((vh * 0.82 - handsPt.y) / (vh * 0.42), 0, 1);
    const slidePx = (1 - easeInOutCubic(handsEnter)) * 28;
    handLeftWrap.style.transform = `translate3d(${-slidePx}px, 0, 0)`;
    handRightWrap.style.transform = `translate3d(${slidePx}px, 0, 0)`;
    notNowWrap.classList.toggle('is-visible', handsPt.y < vh * 0.62);

    // ----- Highlight active Schedule Event row as the ring glides past it -----
    let activeIdx = -1;
    let bestDist = Infinity;
    if (schedRect.top < vh * 0.72 && schedRect.bottom > vh * 0.25) {
      scheduleRows.forEach((row, idx) => {
        const rc = rectCenter(row);
        const d = Math.abs(rc.y - focalY);
        if (d < bestDist && d < 95) {
          bestDist = d;
          activeIdx = idx;
        }
      });
    }
    scheduleRows.forEach((row, idx) => {
      row.classList.toggle('is-active', idx === activeIdx);
    });

    // ----- Fade out subtle scroll cue once user starts scrolling or autoplaying -----
    if (window.scrollY > 40 || autoTourActive) {
      scrollCue.classList.remove('is-visible');
    }
  }

  function requestSceneUpdate() {
    if (scrollRaf === null) {
      scrollRaf = requestAnimationFrame(updateScene);
    }
  }

  // ===================================================================
  // 5. AUTOMATIC CINEMATIC GUIDED TOUR (100% hands-free after 1 tap!)
  // ===================================================================
  const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
  const easeInOutQuad = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  function getDocTop(el) {
    return el.getBoundingClientRect().top + window.scrollY;
  }

  function buildAutoTourPlan() {
    const vh = window.innerHeight;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
    const heroY = 0;
    const ribbonStartY = clamp(getDocTop(spiralStage) - vh * 0.22, 0, maxScroll);
    const handsCenterY = clamp(
      getDocTop(handsRingAnchor) - vh * 0.44,
      0,
      maxScroll
    );
    const schedTopY = clamp(
      getDocTop(document.getElementById('sectionSchedule')) - 10,
      0,
      maxScroll
    );
    const schedEndY = clamp(
      getDocTop(scheduleTimeline) + scheduleTimeline.offsetHeight - vh * 0.52,
      schedTopY,
      maxScroll
    );
    const venueY = maxScroll;

    // Choreographed keyframes matching the exact emotional pacing of the video:
    // [ { y, holdMs, moveMs, ease } ]
    return [
      { type: 'hold', y: heroY, duration: 2100 },                                     // Savor "Darshan & Riddhi / 12 February"
      { type: 'move', from: heroY, to: ribbonStartY, duration: 1500, ease: easeInOutCubic },
      { type: 'move', from: ribbonStartY, to: handsCenterY, duration: 3600, ease: easeInOutSine }, // Glide down cream spiral ribbon
      { type: 'hold', y: handsCenterY, duration: 1950 },                              // Playful pause at reaching hands + "NOT NOW!!!"
      { type: 'move', from: handsCenterY, to: schedTopY, duration: 1550, ease: easeInOutCubic },
      { type: 'move', from: schedTopY, to: schedEndY, duration: 3900, ease: easeInOutSine },       // Smooth read-through of all 6 events
      { type: 'hold', y: schedEndY, duration: 550 },
      { type: 'move', from: schedEndY, to: venueY, duration: 1850, ease: easeInOutQuad },          // Land & stamp ring in final wax seal!
      { type: 'hold', y: venueY, duration: 600 }
    ];
  }

  function stopAutoTour(showReplay = true) {
    if (autoTourRaf !== null) {
      cancelAnimationFrame(autoTourRaf);
      autoTourRaf = null;
    }
    autoTourActive = false;
    if (showReplay && replayTourBtn) {
      replayTourBtn.classList.add('is-visible');
    }
  }

  function startAutoTour() {
    stopAutoTour(false);
    userCancelledTour = false;
    if (replayTourBtn) replayTourBtn.classList.remove('is-visible');
    scrollCue.classList.remove('is-visible');

    autoTourPlan = buildAutoTourPlan();
    autoTourActive = true;
    autoTourStartTime = performance.now();

    function stepTour(now) {
      if (!autoTourActive || userCancelledTour) return;

      let elapsed = now - autoTourStartTime;
      let acc = 0;
      let activeSeg = null;

      for (const seg of autoTourPlan) {
        if (elapsed <= acc + seg.duration) {
          activeSeg = seg;
          elapsed -= acc;
          break;
        }
        acc += seg.duration;
      }

      if (!activeSeg) {
        const last = autoTourPlan[autoTourPlan.length - 1];
        const finalY = last.to !== undefined ? last.to : last.y;
        window.scrollTo(0, finalY);
        updateScene();
        stopAutoTour(true);
        return;
      }

      let targetY = 0;
      if (activeSeg.type === 'hold') {
        targetY = activeSeg.y;
      } else {
        const t = clamp(elapsed / activeSeg.duration, 0, 1);
        targetY = lerp(activeSeg.from, activeSeg.to, activeSeg.ease(t));
      }

      window.scrollTo(0, targetY);
      updateScene();
      autoTourRaf = requestAnimationFrame(stepTour);
    }

    autoTourRaf = requestAnimationFrame(stepTour);
  }

  // Gracefully yield control only if the guest intentionally scrolls AFTER opening
  function handleUserTakeover() {
    if (!isOpened || !autoTourActive) return;
    userCancelledTour = true;
    stopAutoTour(true);
  }

  window.addEventListener('wheel', handleUserTakeover, { passive: true });
  window.addEventListener('touchmove', handleUserTakeover, { passive: true });
  window.addEventListener('keydown', (e) => {
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Space', ' ', 'Home', 'End'].includes(e.key)) {
      handleUserTakeover();
    }
  });

  // Replay button: smoothly returns to top and plays the entire magical tour again!
  if (replayTourBtn) {
    replayTourBtn.addEventListener('click', () => {
      replayTourBtn.classList.remove('is-visible');
      window.scrollTo(0, 0);
      updateScene();
      setTimeout(() => {
        if (isOpened) startAutoTour();
      }, 220);
    });
  }

  // ===================================================================
  // 6. TAP GOLD WAX SEAL -> OPEN ENVELOPE & LAUNCH FULL AUTO TOUR!
  // ===================================================================
  function openInvitation() {
    if (isOpening || isOpened) return;
    isOpening = true;
    playUnlockChime();

    coverOverlay.classList.add('is-opening');
    body.classList.add('is-revealed');

    const start = performance.now();
    const duration = 980;
    function stepOpen(now) {
      openAnimProgress = clamp((now - start) / duration, 0, 1);
      updateScene();
      if (openAnimProgress < 1) {
        openAnimRaf = requestAnimationFrame(stepOpen);
      } else {
        isOpening = false;
        isOpened = true;
        coverOverlay.classList.add('is-opened');
        body.classList.remove('is-sealed');
        window.scrollTo(0, 0);
        updateScene();
        // Automatically launch the full hands-free guided journey!
        startAutoTour();
      }
    }
    openAnimRaf = requestAnimationFrame(stepOpen);
  }

  // Always begin strictly sealed at the top — nothing runs until the first click/tap!
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  window.scrollTo(0, 0);

  openSealBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openInvitation();
  });
  if (coverHint) {
    coverHint.addEventListener('click', (e) => {
      e.stopPropagation();
      openInvitation();
    });
  }
  coverOverlay.addEventListener('click', openInvitation);
  window.addEventListener('scroll', requestSceneUpdate, { passive: true });
  window.addEventListener('resize', () => {
    if (spiralStage.classList.contains('use-procedural')) {
      drawProceduralSpiralRibbon();
    }
    requestSceneUpdate();
  }, { passive: true });

  // Wait for fonts & layout before initial ring placement
  initSpiralSource();
  updateScene();
  window.addEventListener('load', () => {
    if (spiralStage.classList.contains('use-procedural')) {
      drawProceduralSpiralRibbon();
    }
    updateScene();
  });
})();
