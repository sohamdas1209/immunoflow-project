/* ═══════════════════════════════════════════════════
   ImmunoFlow — Physics Engine & Interaction Controller
   Spring: stiffness=150, damping=18, mass=1
═══════════════════════════════════════════════════ */

'use strict';

/* ────────────────────────────────────────────────────
   SPRING ENGINE
──────────────────────────────────────────────────── */
class Spring {
  constructor(stiffness = 150, damping = 18, mass = 1) {
    this.k = stiffness; this.d = damping; this.m = mass;
    this.pos = 0; this.vel = 0; this.target = 0;
  }
  update(dt) {
    const force = -this.k * (this.pos - this.target) - this.d * this.vel;
    this.vel += (force / this.m) * dt;
    this.pos += this.vel * dt;
    return this.pos;
  }
  setTarget(t) { this.target = t; }
  settled() { return Math.abs(this.vel) < 0.01 && Math.abs(this.pos - this.target) < 0.01; }
}

class Vec2Spring {
  constructor(k, d, m) { this.x = new Spring(k, d, m); this.y = new Spring(k, d, m); }
  update(dt) { return { x: this.x.update(dt), y: this.y.update(dt) }; }
  setTarget(tx, ty) { this.x.setTarget(tx); this.y.setTarget(ty); }
  settled() { return this.x.settled() && this.y.settled(); }
}

/* ────────────────────────────────────────────────────
   BACKGROUND BLOBS (zero-gravity lymphocyte drift)
──────────────────────────────────────────────────── */
(function initBlobs() {
  const layer = document.getElementById('blobLayer');
  const configs = [
    { w:600, h:600, color:'#6366f1', top:'-10%', left:'-10%', dur:24, delay:0, tx1:'60px', ty1:'-40px', tx2:'-30px', ty2:'80px', tx3:'40px', ty3:'30px' },
    { w:500, h:500, color:'#22d3ee', top:'50%',  left:'70%',  dur:20, delay:3, tx1:'-70px', ty1:'40px', tx2:'50px', ty2:'-60px', tx3:'-20px', ty3:'50px' },
    { w:400, h:400, color:'#a78bfa', top:'30%',  left:'30%',  dur:28, delay:6, tx1:'50px', ty1:'60px', tx2:'-40px', ty2:'-30px', tx3:'60px', ty3:'-50px' },
    { w:350, h:350, color:'#34d399', top:'80%',  left:'10%',  dur:18, delay:9, tx1:'80px', ty1:'-20px', tx2:'-60px', ty2:'40px', tx3:'30px', ty3:'-60px' },
    { w:300, h:300, color:'#fb7185', top:'10%',  left:'60%',  dur:32, delay:2, tx1:'-40px', ty1:'70px', tx2:'60px', ty2:'-50px', tx3:'-30px', ty3:'30px' },
  ];
  configs.forEach(c => {
    const el = document.createElement('div');
    el.className = 'blob';
    Object.assign(el.style, {
      width: c.w + 'px', height: c.h + 'px',
      background: c.color, top: c.top, left: c.left,
      '--dur': c.dur + 's', '--delay': c.delay + 's',
      '--tx1': c.tx1, '--ty1': c.ty1,
      '--tx2': c.tx2, '--ty2': c.ty2,
      '--tx3': c.tx3, '--ty3': c.ty3,
    });
    layer.appendChild(el);
  });
})();

/* ────────────────────────────────────────────────────
   FLOATING PATHOGENS (cursor repulsion)
──────────────────────────────────────────────────── */
const pathogenEmojis = ['🦠','🧫','🔬','⚡','🦠','🧬','🔴','🦠'];
const pathogens = [];
const REPEL_RADIUS = 140;
const REPEL_STRENGTH = 3500;
let mouse = { x: -1000, y: -1000 };

(function initPathogens() {
  const field = document.getElementById('pathogenField');
  for (let i = 0; i < 18; i++) {
    const el = document.createElement('div');
    el.className = 'pathogen';
    el.textContent = pathogenEmojis[i % pathogenEmojis.length];
    const bx = Math.random() * window.innerWidth;
    const by = Math.random() * window.innerHeight;
    el.style.left = bx + 'px';
    el.style.top  = by + 'px';
    field.appendChild(el);
    pathogens.push({
      el, bx, by,
      spring: new Vec2Spring(80, 14, 1),
      ox: 0, oy: 0,
      driftX: (Math.random() - 0.5) * 40,
      driftY: (Math.random() - 0.5) * 40,
      driftT: Math.random() * Math.PI * 2,
      driftS: 0.3 + Math.random() * 0.4,
    });
  }
})();

document.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });

/* ────────────────────────────────────────────────────
   SCROLL REVEAL (IntersectionObserver)
──────────────────────────────────────────────────── */
const revealObs = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); revealObs.unobserve(e.target); }});
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => revealObs.observe(el));

/* ────────────────────────────────────────────────────
   MAGNETIC FOOTER
──────────────────────────────────────────────────── */
const magneticNames = [];
document.querySelectorAll('.team-name').forEach(el => {
  magneticNames.push({ el, spring: new Vec2Spring(200, 20, 1) });
});

/* ────────────────────────────────────────────────────
   ACTIVE vs PASSIVE PANEL TOGGLE
──────────────────────────────────────────────────── */
function showPanel(which) {
  const panelActive  = document.getElementById('panelActive');
  const panelPassive = document.getElementById('panelPassive');
  const btnActive    = document.getElementById('btnActive');
  const btnPassive   = document.getElementById('btnPassive');

  if (which === 'active') {
    panelActive.classList.remove('hidden');
    panelPassive.classList.add('hidden');
    btnActive.classList.add('active');
    btnPassive.classList.remove('active');
  } else {
    panelPassive.classList.remove('hidden');
    panelActive.classList.add('hidden');
    btnPassive.classList.add('active');
    btnActive.classList.remove('active');
  }
}

/* ────────────────────────────────────────────────────
   SIMULATION CLASS
──────────────────────────────────────────────────── */
class ImmunitySim {
  constructor(cfg) {
    this.cfg       = cfg;   // { startDay, endDay, events[], fillId, dayReadId, logId, playBtnId, elements }
    this.day       = cfg.startDay;
    this.playing   = false;
    this.firedEvents = new Set();
    this.raf       = null;
    this.lastTime  = null;
    this.speed     = 4; // days per second
  }

  toggle() {
    if (this.playing) { this.pause(); } else { this.play(); }
  }

  play() {
    if (this.day >= this.cfg.endDay) this._resetState();
    this.playing = true;
    document.getElementById(this.cfg.playBtnId).textContent = '⏸ Pause';
    this.lastTime = performance.now();
    this._tick();
  }

  pause() {
    this.playing = false;
    document.getElementById(this.cfg.playBtnId).textContent = '▶ Play';
    if (this.raf) cancelAnimationFrame(this.raf);
  }

  reset() {
    this.pause();
    this._resetState();
  }

  _resetState() {
    this.day = this.cfg.startDay;
    this.firedEvents.clear();
    this._updateFill();
    this._updateDayRead();
    this.cfg.onReset();
    // clear event dot fired state
    this.cfg.dotIds.forEach(id => { const el = document.getElementById(id); if(el) el.classList.remove('fired'); });
    // clear log, restore initial line
    const log = document.getElementById(this.cfg.logId);
    log.innerHTML = `<div class="log-line"><span class="log-day">Day ${this.cfg.startDay}</span><span class="log-evt info">${this.cfg.initLog}</span></div>`;
  }

  _tick() {
    if (!this.playing) return;
    const now = performance.now();
    const dt  = (now - this.lastTime) / 1000;
    this.lastTime = now;

    this.day = Math.min(this.day + this.speed * dt, this.cfg.endDay);
    this._updateFill();
    this._updateDayRead();
    this._checkEvents();

    if (this.day >= this.cfg.endDay) {
      this.pause();
      return;
    }
    this.raf = requestAnimationFrame(() => this._tick());
  }

  _updateFill() {
    const pct = ((this.day - this.cfg.startDay) / (this.cfg.endDay - this.cfg.startDay)) * 100;
    document.getElementById(this.cfg.fillId).style.width = pct + '%';
  }

  _updateDayRead() {
    document.getElementById(this.cfg.dayReadId).textContent = `Day ${Math.floor(this.day)}`;
  }

  _checkEvents() {
    this.cfg.events.forEach(ev => {
      if (!this.firedEvents.has(ev.day) && this.day >= ev.day) {
        this.firedEvents.add(ev.day);
        const dotEl = document.getElementById(ev.dotId);
        if (dotEl) dotEl.classList.add('fired');
        this._log(ev.day, ev.msg, ev.type);
        if (ev.fn) ev.fn();
      }
    });
  }

  _log(day, msg, type = '') {
    const log = document.getElementById(this.cfg.logId);
    const line = document.createElement('div');
    line.className = 'log-line';
    line.innerHTML = `<span class="log-day">Day ${day}</span><span class="log-evt ${type}">${msg}</span>`;
    log.appendChild(line);
    log.scrollTop = log.scrollHeight;
  }
}

/* ────────────────────────────────────────────────────
   ALICE SIMULATION (Active Immunity)
──────────────────────────────────────────────────── */
const aliceAvatar     = document.getElementById('aliceAvatar');
const aliceInfectRing = document.getElementById('aliceInfectRing');
const aliceNeutral    = document.getElementById('aliceNeutralFlash');
const aliceBadge      = document.getElementById('aliceBadge');
const aliceState      = document.getElementById('aliceState');

function aliceReset() {
  aliceInfectRing.classList.remove('on');
  aliceNeutral.classList.remove('on');
  aliceBadge.classList.remove('on');
  aliceAvatar.textContent = '🧑';
  aliceAvatar.style.filter = '';
  aliceState.textContent = 'No Immunity — Vulnerable';
  aliceState.style.color = '';
}

const aliceSim = new ImmunitySim({
  startDay: 0, endDay: 30,
  fillId: 'aliceFill', dayReadId: 'aliceDayRead',
  logId: 'aliceLog', playBtnId: 'alicePlay',
  dotIds: ['aDot1','aDot2','aDot3'],
  initLog: 'Alice initialised. Immunity status: NONE. No prior exposure.',
  onReset: aliceReset,
  events: [
    {
      day: 10, dotId: 'aDot1', type: 'danger',
      msg: '⚠ Pathogen detected! Innate immunity activated. B & T cells mobilising.',
      fn: () => {
        aliceInfectRing.classList.add('on');
        aliceAvatar.textContent = '🤒';
        aliceState.textContent = 'Infected — Immune Response Building';
        aliceState.style.color = 'var(--c-rose)';
      }
    },
    {
      day: 20, dotId: 'aDot2', type: 'success',
      msg: '✦ Active immunity acquired! Memory B & T cells formed. Long-term protection established.',
      fn: () => {
        aliceInfectRing.classList.remove('on');
        aliceBadge.classList.add('on');
        aliceAvatar.textContent = '🧑';
        aliceAvatar.style.filter = 'drop-shadow(0 0 12px rgba(52,211,153,0.8))';
        aliceState.textContent = 'Immune — Active Immunity ✓';
        aliceState.style.color = 'var(--c-emerald)';
      }
    },
    {
      day: 30, dotId: 'aDot3', type: 'success',
      msg: '⚡ Re-exposure on Day 30 — INSTANT neutralisation by memory cells! No illness.',
      fn: () => {
        aliceNeutral.classList.remove('on');
        void aliceNeutral.offsetWidth; // reflow to retrigger
        aliceNeutral.classList.add('on');
        aliceAvatar.textContent = '🦸';
        aliceState.textContent = 'Re-exposed: Neutralised Immediately ⚡';
        aliceState.style.color = 'var(--c-cyan)';
      }
    },
  ]
});

/* ────────────────────────────────────────────────────
   BOB SIMULATION (Passive Immunity)
──────────────────────────────────────────────────── */
const bobAvatar    = document.getElementById('bobAvatar');
const bobShield    = document.getElementById('bobShield');
const bobInfect    = document.getElementById('bobInfectRing');
const bobSick      = document.getElementById('bobSick');
const bobState     = document.getElementById('bobState');
const bobCountdown = document.getElementById('bobCountdown');
const cdProg       = document.getElementById('cdProg');
const cdText       = document.getElementById('cdText');
const CIRCUMF      = 113.1; // 2πr, r=18

function bobReset() {
  bobShield.classList.remove('on');
  bobInfect.classList.remove('on');
  bobSick.classList.remove('on');
  bobCountdown.classList.remove('on');
  bobAvatar.textContent = '🧔';
  bobAvatar.style.filter = '';
  bobState.textContent = 'Normal — No Immunity';
  bobState.style.color = '';
  cdProg.style.strokeDashoffset = 0;
  cdText.textContent = '20d';
}

// Update countdown ring during Bob's sim based on current day
function updateBobCountdown(day) {
  if (day < 50 || day > 70) return;
  const daysLeft = 70 - day;
  const pct      = daysLeft / 20;
  cdProg.style.strokeDashoffset = CIRCUMF * (1 - pct);
  cdText.textContent = Math.ceil(daysLeft) + 'd';
}

const bobSim = new ImmunitySim({
  startDay: 50, endDay: 80,
  fillId: 'bobFill', dayReadId: 'bobDayRead',
  logId: 'bobLog', playBtnId: 'bobPlay',
  dotIds: ['bDot1','bDot2','bDot3'],
  initLog: 'Bob initialised. Awaiting antiserum injection. No memory cells present.',
  onReset: bobReset,
  events: [
    {
      day: 50, dotId: 'bDot1', type: 'info',
      msg: '💉 Antiserum administered. Passive (borrowed) antibodies in circulation. 20-day shield active.',
      fn: () => {
        bobShield.classList.add('on');
        bobCountdown.classList.add('on');
        bobAvatar.style.filter = 'drop-shadow(0 0 12px rgba(34,211,238,0.7))';
        bobState.textContent = 'Protected — Passive Immunity (borrowed)';
        bobState.style.color = 'var(--c-cyan)';
      }
    },
    {
      day: 70, dotId: 'bDot2', type: 'warn',
      msg: '⚠ Day 70: Passive immunity expired. Borrowed antibodies degraded. No memory cells formed!',
      fn: () => {
        bobShield.classList.remove('on');
        bobCountdown.classList.remove('on');
        bobAvatar.style.filter = '';
        bobState.textContent = 'Unprotected — Immunity Expired';
        bobState.style.color = 'var(--c-amber)';
        bobAvatar.textContent = '😰';
      }
    },
    {
      day: 80, dotId: 'bDot3', type: 'danger',
      msg: '🦠 Day 80: Pathogen exposure! No memory cells → full infection. Passive immunity left no trace.',
      fn: () => {
        bobInfect.classList.add('on');
        bobSick.classList.add('on');
        bobAvatar.textContent = '🤒';
        bobState.textContent = 'Infected — Passive Immunity Leaves No Memory!';
        bobState.style.color = 'var(--c-rose)';
      }
    },
  ]
});

// Patch Bob tick to update countdown ring
const _bobTick = bobSim._tick.bind(bobSim);
bobSim._tick = function() {
  if (!this.playing) return;
  const now = performance.now();
  const dt  = (now - this.lastTime) / 1000;
  this.lastTime = now;
  this.day = Math.min(this.day + this.speed * dt, this.cfg.endDay);
  updateBobCountdown(this.day);
  this._updateFill();
  this._updateDayRead();
  this._checkEvents();
  if (this.day >= this.cfg.endDay) { this.pause(); return; }
  this.raf = requestAnimationFrame(() => this._tick());
};

/* ────────────────────────────────────────────────────
   MAIN ANIMATION LOOP
──────────────────────────────────────────────────── */
let lastT = performance.now();

function animationLoop(now) {
  const dt = Math.min((now - lastT) / 1000, 0.05);
  lastT = now;

  // ── Pathogen repulsion ──────────────────────────
  pathogens.forEach(p => {
    p.driftT += dt * p.driftS;
    const driftX = Math.sin(p.driftT) * p.driftX;
    const driftY = Math.cos(p.driftT * 1.3) * p.driftY;

    const rect   = p.el.getBoundingClientRect();
    const px     = rect.left + rect.width / 2;
    const py     = rect.top  + rect.height / 2;
    const dx     = px - mouse.x;
    const dy     = py - mouse.y;
    const dist   = Math.sqrt(dx * dx + dy * dy);

    let repX = 0, repY = 0;
    if (dist < REPEL_RADIUS && dist > 1) {
      const force = REPEL_STRENGTH / (dist * dist);
      repX = (dx / dist) * force * dt;
      repY = (dy / dist) * force * dt;
      p.spring.x.vel += repX;
      p.spring.y.vel += repY;
    }

    // spring back to origin
    p.spring.x.setTarget(driftX);
    p.spring.y.setTarget(driftY);
    const pos = p.spring.update(dt);

    p.el.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
  });

  // ── Magnetic footer ─────────────────────────────
  magneticNames.forEach(m => {
    const rect   = m.el.getBoundingClientRect();
    const cx     = rect.left + rect.width  / 2;
    const cy     = rect.top  + rect.height / 2;
    const dx     = mouse.x - cx;
    const dy     = mouse.y - cy;
    const dist   = Math.sqrt(dx * dx + dy * dy);
    const MAG_R  = 120;

    if (dist < MAG_R) {
      const str = (1 - dist / MAG_R) * 0.35;
      m.spring.setTarget(dx * str, dy * str);
    } else {
      m.spring.setTarget(0, 0);
    }

    const sp = m.spring.update(dt);
    m.el.style.transform = `translate(${sp.x}px, ${sp.y}px)`;
  });

  requestAnimationFrame(animationLoop);
}

requestAnimationFrame(animationLoop);

/* ────────────────────────────────────────────────────
   CARD HOVER TILT (glass cards)
──────────────────────────────────────────────────── */
document.querySelectorAll('.glass-card').forEach(card => {
  card.addEventListener('mousemove', e => {
    const rect = card.getBoundingClientRect();
    const cx   = rect.width  / 2;
    const cy   = rect.height / 2;
    const mx   = e.clientX - rect.left - cx;
    const my   = e.clientY - rect.top  - cy;
    const rx   = (my / cy) * 6;
    const ry   = -(mx / cx) * 6;
    card.style.transform = `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-5px) scale(1.01)`;
  });
  card.addEventListener('mouseleave', () => {
    card.style.transform = '';
  });
});

/* ────────────────────────────────────────────────────
   HERO ENTRANCE ANIMATION (staggered spring)
──────────────────────────────────────────────────── */
window.addEventListener('load', () => {
  const heroEls = document.querySelectorAll('#hero > *');
  heroEls.forEach((el, i) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(32px)';
    setTimeout(() => {
      el.style.transition = `opacity .7s ease ${i * 0.12}s, transform .7s cubic-bezier(.34,1.56,.64,1) ${i * 0.12}s`;
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
    }, 120 + i * 80);
  });
});
