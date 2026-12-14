/* Jana — button-driven film. One full-screen shot at a time, poses cut on the beat. */
(function () {
  'use strict';
  var qs = new URLSearchParams(location.search);
  var stage = document.getElementById('stage');
  var flash = document.getElementById('flash');
  var shots = Array.prototype.slice.call(document.querySelectorAll('.shot'));
  var railDots = Array.prototype.slice.call(document.querySelectorAll('.rail i'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var POSES = {
    0: ['jump', 'land', 'walk', 'point'],
    1: ['walk', 'point', 'lean'],
    2: ['lean', 'point', 'hold'],
    3: ['reach', 'point', 'walk'],
    4: ['hold', 'reach', 'jump'],
    5: ['back', 'walk']
  };

  /* preload every frame so a cut never waits on the network */
  ['p-jump', 'p-land', 'p-walk', 'p-point', 'p-lean', 'p-reach', 'p-hold', 'p-back',
    'cert1', 'cert2r', 'cert3', 'cert4'].forEach(function (n) {
    var im = new Image(); im.src = 'assets/' + n + '.webp';
  });

  function her(i) { return shots[i].querySelector('.her'); }
  function setPose(i, name) { if (her(i)) her(i).setAttribute('data-pose', name); }

  function idle(i) {
    if (reduce) return;
    var world = shots[i].querySelector('.world');
    var lamp = shots[i].querySelector('.lamp, .hanglamp');
    var dust = shots[i].querySelectorAll('.dust');
    if (world) gsap.to(world, { scale: 1.018, duration: 7, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    if (lamp) gsap.to(lamp, { rotate: 2.2, duration: 4.5, yoyo: true, repeat: -1, ease: 'sine.inOut', transformOrigin: '50% 0%' });
    if (dust.length) gsap.to(dust, { y: -18, opacity: 0.25, duration: 5.5, yoyo: true, repeat: -1, ease: 'sine.inOut', stagger: 0.8 });
  }

  /* the entrance of one shot: layers land on a beat, the camera moves, focus racks */
  function enter(i) {
    var s = shots[i];
    var t = gsap.timeline();
    var planes = s.querySelectorAll('.plane');
    var world = s.querySelector('.world');
    var cert = s.querySelector('.cert');
    var blur = s.querySelector('.mat img.blur');
    var bubble = s.querySelector('.bubble');
    var note = s.querySelector('.note');
    var go = s.querySelector('.go');
    var seq = POSES[i] || ['walk'];

    setPose(i, seq[0]);
    if (world) t.fromTo(world, { scale: 1.13 }, { scale: 1, duration: 0.95, ease: 'power2.out' }, 0);
    if (planes.length) t.from(planes, { y: 26, opacity: 0, duration: 0.4, stagger: 0.07, ease: 'power2.out' }, 0);
    if (cert) {
      t.fromTo(cert, { y: 40, scale: 0.9, rotate: -7, opacity: 0 },
        { y: 0, scale: 1, rotate: -1.8, opacity: 1, duration: 0.42, ease: 'power3.out' }, 0.04);
      if (blur) t.to(blur, { opacity: 0.85, duration: 0.16 }, 0.26).to(blur, { opacity: 0, duration: 0.34 }, 0.46);
    }
    t.call(function () { setPose(i, seq[1]); }, null, 0.2);
    if (seq[2]) t.call(function () { setPose(i, seq[2]); }, null, 0.44);
    if (bubble) t.fromTo(bubble, { opacity: 0, y: 14, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.24, ease: 'back.out(2)' }, 0.26);
    if (note) t.fromTo(note, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.26 }, 0.4);
    if (go) t.fromTo(go, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.22 }, 0.56);
    return t;
  }

  /* the hook: she arrives, lands, and the name lands with her */
  function hook() {
    var s = shots[0], t = gsap.timeline();
    var big = s.querySelector('.big');
    var kicker = s.querySelector('.kicker');
    var sub = s.querySelector('.sub');
    var go = s.querySelector('.go');
    var world = s.querySelector('.world');
    setPose(0, 'jump');
    t.fromTo(flash, { opacity: 0.95 }, { opacity: 0, duration: 0.34, ease: 'power2.out' }, 0);
    if (world) t.fromTo(world, { scale: 1.18 }, { scale: 1, duration: 1.1, ease: 'power2.out' }, 0);
    t.fromTo(her(0), { y: '18vh', scale: 0.92 }, { y: 0, scale: 1, duration: 0.34, ease: 'power3.out' }, 0.05);
    t.call(function () { setPose(0, 'land'); }, null, 0.30);
    t.fromTo(big, { scale: 1.55, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.22, ease: 'steps(3)' }, 0.42);
    t.call(function () { setPose(0, 'walk'); }, null, 0.44);
    t.call(function () { setPose(0, 'point'); }, null, 0.58);
    t.call(function () { setPose(0, 'reach'); }, null, 0.72);
    t.fromTo(kicker, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.2 }, 0.2);
    t.fromTo(sub, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.24 }, 0.74);
    t.call(function () { setPose(0, 'jump'); }, null, 0.92);
    if (go) t.fromTo(go, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.24 }, 0.92);
    return t;
  }

  var current = 0;
  var busy = false;

  function show(i) {
    shots.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
    railDots.forEach(function (d, k) { d.classList.toggle('on', k === i); });
    gsap.killTweensOf('.world');
  }

  function transition(from, to, onDone) {
    var tl = gsap.timeline({
      onComplete: function () {
        busy = false;
        if (onDone) onDone();
      }
    });
    tl.to(flash, { opacity: 0.9, duration: 0.05 }, 0)
      .to(flash, { opacity: 0, duration: 0.14 }, 0.06)
      .to(shots[from], { scale: 1.07, autoAlpha: 0, duration: 0.14, ease: 'power2.in' }, 0)
      .call(function () {
        shots[from].classList.remove('is-on');
        shots[to].classList.add('is-on');
        railDots.forEach(function (d, k) { d.classList.toggle('on', k === to); });
      }, null, 0.11)
      .fromTo(shots[to], { autoAlpha: 0, scale: 1.1 }, { autoAlpha: 1, scale: 1, duration: 0.3, ease: 'power3.out' }, 0.11)
      .add(to === 0 ? hook() : enter(to), 0.11);
    return tl;
  }

  function goTo(to) {
    if (busy) return;
    busy = true;
    var from = current;
    current = to;
    gsap.set(shots[from], { clearProps: 'scale' });
    transition(from, to, null);
    idle(to);
  }

  document.querySelectorAll('.go').forEach(function (b) {
    b.addEventListener('click', function () { goTo(parseInt(b.getAttribute('data-go'), 10)); });
  });

  /* review hooks: ?shot=N freezes one shot, ?trans=N&t=0.4 freezes a transition mid-flight */
  if (qs.has('flow')) {
    show(0); hook(); idle(0);
    var k = 0, tick = setInterval(function () {
      var b = document.querySelector('.shot.is-on .go');
      if (k < 5 && b) { b.click(); k++; } else { clearInterval(tick); }
    }, 1100);
  } else if (qs.has('shot')) {
    var n = parseInt(qs.get('shot'), 10) || 0;
    show(n);
    current = n;
    var tl0 = n === 0 ? hook() : enter(n);
    tl0.pause();
    if (qs.has('t')) { tl0.time(parseFloat(qs.get('t'))); } else { tl0.progress(1); }
  } else if (qs.has('trans')) {
    var from = parseInt(qs.get('trans'), 10) || 0;
    show(from);
    current = from + 1;
    var tt = transition(from, from + 1, null);
    tt.pause(); tt.time(parseFloat(qs.get('t') || '0'));
  } else {
    show(0);
    hook();
    idle(0);
  }
})();
