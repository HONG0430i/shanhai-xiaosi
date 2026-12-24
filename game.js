/* ============================================================
 * \u300a\u5c71\u6d77\u5c0f\u8086\u300b Shanhai Xiaosi \u2014 \u56fd\u98ce\u4e8c\u5408 (Merge-2) \u5c0f\u6e38\u620f\u6838\u5fc3
 * \u7eaf Canvas 2D \u5b9e\u73b0\uff0c\u4e0d\u4f9d\u8d56 DOM\uff0c\u53ef\u7531 Web / \u5feb\u6e38\u620f(RPK) \u9002\u914d\u5c42\u590d\u7528
 *
 * \u7528\u6cd5\uff1a
 *   const core = require('./game.js')            // \u5feb\u6e38\u620f / CommonJS
 *   const g = window.ShanhaiGame.createGame({    // \u6d4f\u89c8\u5668
 *       ctx, sfx, storage, vibrate
 *   });
 *   g.tick(dtSeconds); g.render();
 *   g.pointer(x, y, 'down'|'move'|'up');        // \u8bbe\u8ba1\u5206\u8fa8\u7387\u5750\u6807
 * ============================================================ */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ShanhaiGame = api;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  var W = 420, H = 840;                    // \u8bbe\u8ba1\u5206\u8fa8\u7387\uff08\u7ad6\u5c4f 1:2\uff09
  var COLS = 6, ROWS = 6, CELL = 58, GAP = 6;
  var BOARD_W = COLS * CELL + (COLS - 1) * GAP;   // 378
  var BOARD_X = (W - BOARD_W) / 2;                // 21
  var BOARD_Y = 236;
  var MAX_TIER = 10;
  var SAVE_KEY = 'shanhai_xiaosi_save_v1';

  var ITEMS = [
    null,
    { name: '\u7075\u82bd',   c1: '#a8e6a1', c2: '#3f9a62', glow: 'rgba(120,220,150,.45)' },
    { name: '\u6e05\u9732',   c1: '#a8e8f0', c2: '#3d8fb5', glow: 'rgba(120,210,235,.45)' },
    { name: '\u7075\u829d',   c1: '#f6c6a0', c2: '#c2603c', glow: 'rgba(240,160,110,.45)' },
    { name: '\u4e91\u7eb9\u4f69', c1: '#bfe8dc', c2: '#3f8f83', glow: 'rgba(120,220,200,.45)' },
    { name: '\u6731\u96c0\u7fbd', c1: '#ffd0a0', c2: '#d9553f', glow: 'rgba(255,140,90,.55)' },
    { name: '\u661f\u7802',   c1: '#ffe9a8', c2: '#d69b2c', glow: 'rgba(255,205,100,.55)' },
    { name: '\u6708\u9b44',   c1: '#f2f4ff', c2: '#8792c9', glow: 'rgba(190,200,255,.55)' },
    { name: '\u5c71\u7075\u5370', c1: '#c8e6c0', c2: '#3e7a63', glow: 'rgba(140,220,170,.55)' },
    { name: '\u9f99\u9cde',   c1: '#bcd8f5', c2: '#3a5f9e', glow: 'rgba(130,180,255,.60)' },
    { name: '\u5c71\u6d77\u5bb4', c1: '#ffeab0', c2: '#c8862f', glow: 'rgba(255,215,120,.75)' }
  ];

  var ACHIEVEMENTS = [
    { id: 'first',  name: '\u521d\u8bc6\u7075\u82bd', desc: '\u5b8c\u6210\u7b2c\u4e00\u6b21\u5408\u6210' },
    { id: 'combo8', name: '\u4e00\u6c14\u5475\u6210', desc: '\u8fbe\u6210 8 \u8fde\u51fb' },
    { id: 'tier6',  name: '\u661f\u7802\u5165\u6000', desc: '\u5408\u6210\u51fa 6 \u9636\u7075\u7269' },
    { id: 'rich',   name: '\u8d22\u6e90\u5e7f\u8fdb', desc: '\u7d2f\u8ba1\u83b7\u5f97 500 \u91d1' },
    { id: 'order10',name: '\u5bbe\u81f3\u5982\u5f52', desc: '\u5b8c\u6210 10 \u4efd\u8ba2\u5355' },
    { id: 'final',  name: '\u5c71\u6d77\u81f3\u5473', desc: '\u5408\u6210\u51fa 10 \u9636\u300c\u5c71\u6d77\u5bb4\u300d' }
  ];

  // ---------- \u5de5\u5177 ----------
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function randInt(a, b) { return Math.floor(rand(a, b + 1)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  function fillRR(ctx, x, y, w, h, r, fill) { rr(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); }
  function strokeRR(ctx, x, y, w, h, r, stroke, lw) {
    rr(ctx, x, y, w, h, r); ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke();
  }
  function text(ctx, s, x, y, size, color, align, weight) {
    ctx.font = (weight || 'normal') + ' ' + size + 'px "Songti SC","STSong","SimSun",serif';
    ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }
  function setShadow(ctx, color, blur) { ctx.shadowColor = color; ctx.shadowBlur = blur; }
  function noShadow(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; }

  // ---------- \u7075\u7269\u7ed8\u5236 ----------
  function drawItem(ctx, tier, cx, cy, size, alpha) {
    if (!tier) return;
    var it = ITEMS[clamp(tier, 1, MAX_TIER)];
    var s = size / 2;
    ctx.save();
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.translate(cx, cy);

    // \u67d4\u548c\u5e95\u5149
    var g = ctx.createRadialGradient(0, 0, 1, 0, 0, s * 1.05);
    g.addColorStop(0, it.glow);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, s * 1.05, 0, Math.PI * 2); ctx.fill();

    // \u7389\u74a7\u5e95\u6258
    var bg = ctx.createLinearGradient(-s, -s, s, s);
    bg.addColorStop(0, 'rgba(255,255,255,.92)');
    bg.addColorStop(1, 'rgba(238,232,214,.82)');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(0, 0, s * .82, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,80,60,.18)'; ctx.lineWidth = 1; ctx.stroke();

    var body = ctx.createLinearGradient(-s * .6, -s * .6, s * .6, s * .6);
    body.addColorStop(0, it.c1); body.addColorStop(1, it.c2);

    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    switch (tier) {
      case 1: // \u7075\u82bd
        ctx.strokeStyle = '#4e9a63'; ctx.lineWidth = s * .13;
        ctx.beginPath(); ctx.moveTo(0, s * .55); ctx.quadraticCurveTo(0, s * .1, 0, -s * .12); ctx.stroke();
        ctx.fillStyle = body;
        ctx.beginPath(); ctx.ellipse(-s * .32, -s * .18, s * .36, s * .21, -0.65, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(s * .32, -s * .32, s * .36, s * .21, 0.65, 0, Math.PI * 2); ctx.fill();
        break;
      case 2: // \u6e05\u9732
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.moveTo(0, -s * .7);
        ctx.bezierCurveTo(s * .55, -s * .08, s * .5, s * .62, 0, s * .62);
        ctx.bezierCurveTo(-s * .5, s * .62, -s * .55, -s * .08, 0, -s * .7);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.7)';
        ctx.beginPath(); ctx.ellipse(-s * .18, s * .05, s * .11, s * .2, .3, 0, Math.PI * 2); ctx.fill();
        break;
      case 3: // \u7075\u829d
        ctx.fillStyle = '#e8d9b8';
        ctx.beginPath(); ctx.moveTo(-s * .12, s * .1); ctx.lineTo(-s * .12, s * .6);
        ctx.quadraticCurveTo(0, s * .75, s * .12, s * .6); ctx.lineTo(s * .12, s * .1); ctx.closePath(); ctx.fill();
        ctx.fillStyle = body;
        ctx.beginPath(); ctx.arc(0, 0, s * .62, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,235,200,.65)'; ctx.lineWidth = s * .09;
        ctx.beginPath(); ctx.arc(0, 0, s * .4, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
        break;
      case 4: // \u4e91\u7eb9\u4f69
        ctx.strokeStyle = body; ctx.lineWidth = s * .26;
        ctx.beginPath(); ctx.arc(0, 0, s * .48, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = s * .11;
        ctx.beginPath();
        ctx.moveTo(-s * .4, s * .18); ctx.quadraticCurveTo(-s * .12, -s * .1, s * .05, s * .1);
        ctx.quadraticCurveTo(s * .2, s * .28, s * .4, s * .05); ctx.stroke();
        break;
      case 5: // \u6731\u96c0\u7fbd
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.moveTo(0, s * .72);
        ctx.bezierCurveTo(-s * .62, s * .12, -s * .5, -s * .6, 0, -s * .72);
        ctx.bezierCurveTo(s * .5, -s * .6, s * .62, s * .12, 0, s * .72);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,240,210,.85)'; ctx.lineWidth = s * .07;
        ctx.beginPath(); ctx.moveTo(0, s * .68); ctx.lineTo(0, -s * .66); ctx.stroke();
        break;
      case 6: // \u661f\u7802
        ctx.fillStyle = body;
        star(ctx, 0, 0, s * .68, s * .3, 5);
        ctx.fillStyle = 'rgba(255,255,255,.85)';
        [[-s*.55,-s*.5,s*.09],[s*.58,-s*.38,s*.07],[s*.42,s*.55,s*.06]].forEach(function (p) {
          ctx.beginPath(); ctx.arc(p[0], p[1], p[2], 0, Math.PI * 2); ctx.fill();
        });
        break;
      case 7: // \u6708\u9b44
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.arc(0, 0, s * .62, 0.55 * Math.PI, 1.45 * Math.PI);
        ctx.arc(-s * .3, 0, s * .58, 1.42 * Math.PI, 0.58 * Math.PI, true);
        ctx.closePath(); ctx.fill();
        break;
      case 8: // \u5c71\u7075\u5370
        fillRR(ctx, -s * .58, -s * .58, s * 1.16, s * 1.16, s * .16, body);
        ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = s * .09;
        ctx.beginPath(); ctx.moveTo(-s * .42, s * .28); ctx.lineTo(-s * .1, -s * .22);
        ctx.lineTo(s * .08, s * .05); ctx.lineTo(s * .22, -s * .14); ctx.lineTo(s * .44, s * .28); ctx.stroke();
        break;
      case 9: // \u9f99\u9cde
        for (var k = 0; k < 3; k++) {
          ctx.fillStyle = k === 0 ? it.c2 : (k === 1 ? '#6f96cd' : it.c1);
          ctx.beginPath();
          ctx.arc(0, -s * .1 + k * s * .22, s * .52 - k * s * .06, Math.PI * .12, Math.PI * .88);
          ctx.quadraticCurveTo(0, s * .32 + k * s * .18, -s * .5 + k * s * .06, -s * .05 + k * s * .22);
          ctx.closePath(); ctx.fill();
        }
        break;
      case 10: // \u5c71\u6d77\u5bb4
        setShadow(ctx, 'rgba(255,200,90,.9)', s * .7);
        ctx.fillStyle = body;
        ctx.beginPath(); ctx.ellipse(0, s * .3, s * .72, s * .26, 0, 0, Math.PI * 2); ctx.fill();
        noShadow(ctx);
        ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = s * .09;
        ctx.beginPath(); ctx.ellipse(0, s * .22, s * .62, s * .2, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#fff6da';
        ctx.beginPath(); ctx.moveTo(-s*.5,s*.1); ctx.lineTo(-s*.2,-s*.42); ctx.lineTo(0,s*.02);
        ctx.lineTo(s*.22,-s*.5); ctx.lineTo(s*.52,s*.1); ctx.closePath(); ctx.fill();
        break;
    }
    // \u9876\u90e8\u9ad8\u5149
    ctx.fillStyle = 'rgba(255,255,255,.28)';
    ctx.beginPath(); ctx.ellipse(-s * .26, -s * .4, s * .18, s * .09, -.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function star(ctx, cx, cy, R, r, n) {
    ctx.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var a = -Math.PI / 2 + i * Math.PI / n;
      var rad = i % 2 ? r : R;
      var x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill();
  }

  // ---------- \u4e3b\u4f53 ----------
  function createGame(opts) {
    opts = opts || {};
    var ctx = opts.ctx;
    var sfx = opts.sfx || function () {};
    var vibrate = opts.vibrate || function () {};
    var storage = opts.storage || null;

    var S = freshState();
    var screen = 'intro';
    var modal = null;              // 'codex' | 'achv' | 'reset' | 'levelup'
    var sel = null;                // {r,c}
    var press = null;              // {id, x, y}
    var drag = null;               // {from, x, y, active}
    var particles = [];
    var petals = [];
    var floats = [];               // \u6d6e\u52a8\u6587\u5b57
    var toast = null;              // {title, sub, t}
    var anim = {};                 // \u683c\u5b50\u5f39\u8df3 {key:t}
    var time = 0, qiTimer = 0, comboTimer = 0, introT = 0;
    var shake = 0;
    var soundOn = true;

    for (var i = 0; i < 22; i++) petals.push(newPetal(true));

    function freshState() {
      var b = [];
      for (var r = 0; r < ROWS; r++) { b.push([]); for (var c = 0; c < COLS; c++) b[r].push(0); }
      var st = {
        board: b, coins: 60, qi: 24, level: 1, ordersDone: 0, totalCoins: 0,
        unlocked: 1, discovered: [1], achievements: [], bestCombo: 0,
        combo: 0, order: null, playTime: 0
      };
      for (var k = 0; k < 9; k++) spawn(st, randInt(1, 2));
      st.order = makeOrder(st);
      return st;
    }

    function spawn(st, tier) {
      var empty = [];
      for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) if (!st.board[r][c]) empty.push([r, c]);
      if (!empty.length) return null;
      var p = empty[randInt(0, empty.length - 1)];
      st.board[p[0]][p[1]] = tier;
      return p;
    }
    function makeOrder(st) {
      var maxT = clamp(2 + Math.floor((st.level - 1) / 2), 2, Math.min(8, st.unlocked + 1));
      var n = st.level < 3 ? 2 : 3;
      var pool = [], t;
      for (t = 1; t <= maxT; t++) pool.push(t);
      var need = [];
      for (var i = 0; i < n && pool.length; i++) {
        var idx = randInt(0, pool.length - 1);
        need.push(pool[idx]); pool.splice(idx, 1);
      }
      need.sort(function (a, b) { return a - b; });
      var reward = 0;
      for (var j = 0; j < need.length; j++) reward += need[j] * 9;
      return { need: need, coins: reward + st.level * 12, qi: 5 + Math.min(4, st.level) };
    }
    function hasItems(need) {
      var count = {};
      for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
        var t = S.board[r][c]; if (t) count[t] = (count[t] || 0) + 1;
      }
      for (var i = 0; i < need.length; i++) if ((count[need[i]] || 0) < 1) return false;
      return true;
    }
    function save() {
      if (!storage) return;
      try {
        storage.set(SAVE_KEY, JSON.stringify({
          board: S.board, coins: S.coins, qi: S.qi, level: S.level,
          ordersDone: S.ordersDone, totalCoins: S.totalCoins, unlocked: S.unlocked,
          discovered: S.discovered, achievements: S.achievements, bestCombo: S.bestCombo,
          order: S.order, playTime: S.playTime
        }));
      } catch (e) {}
    }
    function load() {
      if (!storage) return false;
      try {
        var raw = storage.get(SAVE_KEY);
        if (!raw) return false;
        var d = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (!d || !d.board || d.board.length !== ROWS) return false;
        S.board = d.board; S.coins = d.coins; S.qi = d.qi; S.level = d.level;
        S.ordersDone = d.ordersDone; S.totalCoins = d.totalCoins || 0;
        S.unlocked = d.unlocked || 1; S.discovered = d.discovered || [1];
        S.achievements = d.achievements || []; S.bestCombo = d.bestCombo || 0;
        S.order = d.order || makeOrder(S); S.playTime = d.playTime || 0;
        return true;
      } catch (e) { return false; }
    }
    var hasSave = load();

    // ---------- \u7279\u6548 ----------
    function newPetal(initial) {
      return {
        x: rand(-20, W + 20), y: initial ? rand(-40, H) : rand(-60, -10),
        s: rand(2.2, 5.2), v: rand(11, 26), a: rand(.18, .5),
        ph: rand(0, 6.28), sw: rand(8, 24), rot: rand(0, 6.28)
      };
    }
    function burst(x, y, color, n) {
      for (var i = 0; i < (n || 12); i++) {
        var a = rand(0, 6.28), sp = rand(36, 150);
        particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 24,
          life: rand(.45, .95), t: 0, s: rand(1.6, 4.2), color: color });
      }
    }
    function ring(x, y, color) { particles.push({ ring: true, x: x, y: y, t: 0, life: .55, color: color }); }
    function floatText(x, y, s, color) { floats.push({ x: x, y: y, s: s, color: color || '#c8862f', t: 0 }); }
    function showToast(title, sub) { toast = { title: title, sub: sub, t: 0 }; }
    function unlockAch(id) {
      if (S.achievements.indexOf(id) >= 0) return;
      var a = null;
      for (var i = 0; i < ACHIEVEMENTS.length; i++) if (ACHIEVEMENTS[i].id === id) a = ACHIEVEMENTS[i];
      if (!a) return;
      S.achievements.push(id); showToast('\u6210\u5c31\u8fbe\u6210 \u00b7 ' + a.name, a.desc);
      sfx('achv'); vibrate(28); save();
    }

    // ---------- \u6e38\u620f\u52a8\u4f5c ----------
    function cellAt(x, y) {
      if (x < BOARD_X || y < BOARD_Y || x > BOARD_X + BOARD_W || y > BOARD_Y + BOARD_W) return null;
      var c = Math.floor((x - BOARD_X) / (CELL + GAP));
      var r = Math.floor((y - BOARD_Y) / (CELL + GAP));
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return null;
      var lx = (x - BOARD_X) - c * (CELL + GAP), ly = (y - BOARD_Y) - r * (CELL + GAP);
      if (lx > CELL || ly > CELL) return null;
      return { r: r, c: c };
    }
    function cellCenter(r, c) {
      return { x: BOARD_X + c * (CELL + GAP) + CELL / 2, y: BOARD_Y + r * (CELL + GAP) + CELL / 2 };
    }
    function key(r, c) { return r * COLS + c; }

    function doMergeOrMove(from, to) {
      if (from.r === to.r && from.c === to.c) return;
      var a = S.board[from.r][from.c], b = S.board[to.r][to.c];
      if (!a) return;
      if (b === 0) {
        S.board[to.r][to.c] = a; S.board[from.r][from.c] = 0;
        anim[key(to.r, to.c)] = .3; sel = null; sfx('move'); save(); return;
      }
      if (a === b && a < MAX_TIER) {
        var nt = a + 1, p = cellCenter(to.r, to.c);
        S.board[to.r][to.c] = nt; S.board[from.r][from.c] = 0;
        anim[key(to.r, to.c)] = .55; sel = null;
        burst(p.x, p.y, ITEMS[nt].c2, 14 + nt);
        ring(p.x, p.y, ITEMS[nt].glow);
        floatText(p.x, p.y - 18, '+' + nt * 3 + '\u91d1', '#b8792a');
        S.coins += nt * 3; S.totalCoins += nt * 3;
        S.qi = Math.min(30, S.qi + 1);
        S.combo++; comboTimer = 5;
        S.bestCombo = Math.max(S.bestCombo, S.combo);
        if (nt > S.unlocked) S.unlocked = nt;
        if (S.discovered.indexOf(nt) < 0) { S.discovered.push(nt); showToast('\u56fe\u9274\u89e3\u9501 \u00b7 ' + ITEMS[nt].name, '\u7b2c ' + nt + ' \u9636\u7075\u7269'); }
        sfx('merge'); vibrate(18); shake = Math.min(6, 2 + nt * .35);
        if (S.combo >= 8) unlockAch('combo8');
        if (nt >= 6) unlockAch('tier6');
        if (nt === MAX_TIER) unlockAch('final');
        unlockAch('first');
        if (S.totalCoins >= 500) unlockAch('rich');
        save();
      } else if (a !== b) {
        // \u4ea4\u6362\u4f4d\u7f6e\uff0c\u4fbf\u4e8e\u6574\u7406
        S.board[from.r][from.c] = b; S.board[to.r][to.c] = a;
        anim[key(to.r, to.c)] = .3; anim[key(from.r, from.c)] = .3;
        sel = null; sfx('move'); save();
      }
    }
    function tapCell(r, c) {
      var t = S.board[r][c];
      if (!sel) {
        if (t) { sel = { r: r, c: c }; sfx('tap'); }
        return;
      }
      if (sel.r === r && sel.c === c) { sel = null; sfx('tap'); return; }
      doMergeOrMove(sel, { r: r, c: c });
    }
    function drawItemAction() {
      if (S.qi < 2) { showToast('\u7075\u6c14\u4e0d\u8db3', '\u7a0d\u5019\u7247\u523b\uff0c\u6216\u4ea4\u4ed8\u8ba2\u5355\u8865\u5145'); sfx('error'); return; }
      var t = Math.random() < .18 ? 2 : 1;
      var p = spawn(S, t);
      if (!p) { showToast('\u67dc\u53f0\u6ee1\u4e86', '\u5408\u6210\u6216\u6574\u7406\u540e\u518d\u53d6\u7269'); sfx('error'); return; }
      S.qi -= 2;
      var ctr = cellCenter(p[0], p[1]);
      anim[key(p[0], p[1])] = .4;
      burst(ctr.x, ctr.y, ITEMS[t].c2, 8);
      sfx('draw'); vibrate(10); save();
    }
    function deliver() {
      if (!S.order) return;
      if (!hasItems(S.order.need)) { showToast('\u8fd8\u5dee\u51e0\u6837', '\u51d1\u9f50\u5ba2\u4eba\u8981\u7684\u7075\u7269\u518d\u4ea4\u4ed8'); sfx('error'); shake = 4; return; }
      var taken = [];
      var need = S.order.need.slice();
      for (var i = 0; i < need.length; i++) {
        outer: for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
          if (S.board[r][c] === need[i]) {
            taken.push(cellCenter(r, c)); S.board[r][c] = 0; break outer;
          }
        }
      }
      for (var j = 0; j < taken.length; j++) { burst(taken[j].x, taken[j].y, '#e8b757', 10); ring(taken[j].x, taken[j].y, 'rgba(255,210,120,.6)'); }
      S.coins += S.order.coins; S.totalCoins += S.order.coins;
      S.qi = Math.min(30, S.qi + S.order.qi);
      S.ordersDone++;
      floatText(W / 2, 196, '+' + S.order.coins + ' \u91d1', '#b8792a');
      sfx('deliver'); vibrate(35);
      if (S.totalCoins >= 500) unlockAch('rich');
      if (S.ordersDone >= 10) unlockAch('order10');
      if (S.ordersDone % 3 === 0) {
        S.level++; S.coins += 30;
        modal = 'levelup'; showToast('\u5c0f\u8086\u5347\u9636', '\u7b2c ' + S.level + ' \u7ae0 \u00b7 \u5ba2\u4eba\u66f4\u6311\u5254\u4e86');
        sfx('achv');
      }
      S.order = makeOrder(S);
      save();
    }
    function shuffleBoard() {
      if (S.coins < 30) { showToast('\u91d1\u5e01\u4e0d\u8db3', '\u6574\u7406\u9700\u8981 30 \u91d1'); sfx('error'); return; }
      var list = [];
      for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) { if (S.board[r][c]) list.push(S.board[r][c]); S.board[r][c] = 0; }
      for (var i = list.length - 1; i > 0; i--) { var j = randInt(0, i); var t = list[i]; list[i] = list[j]; list[j] = t; }
      var k = 0;
      for (var rr2 = 0; rr2 < ROWS; rr2++) for (var cc = 0; cc < COLS; cc++) if (k < list.length) S.board[rr2][cc] = list[k++];
      S.coins -= 30; sel = null; sfx('shuffle'); save();
    }
    function resetGame() { S = freshState(); modal = null; sel = null; showToast('\u91cd\u5f00\u4e00\u5c40', '\u613f\u4eca\u65e5\u5ba2\u4f3c\u4e91\u6765'); save(); }

    // ---------- \u8f93\u5165 ----------
    var BTN = {
      start:    { x: 110, y: 556, w: 200, h: 62 },
      draw:     { x: 21,  y: 646, w: 232, h: 66 },
      shuffle:  { x: 265, y: 646, w: 134, h: 66 },
      deliver:  { x: 296, y: 132, w: 103, h: 62 },
      codex:    { x: 21,  y: 738, w: 116, h: 48 },
      achv:     { x: 151, y: 738, w: 116, h: 48 },
      sound:    { x: 281, y: 738, w: 56,  h: 48 },
      reset:    { x: 349, y: 738, w: 50,  h: 48 }
    };
    function hitButton(x, y, id) {
      var b = BTN[id];
      return b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
    }
    function buttonAt(x, y, list) {
      for (var i = 0; i < list.length; i++) if (hitButton(x, y, list[i])) return list[i];
      return null;
    }

    function pointer(x, y, type) {
      x = clamp(x, 0, W); y = clamp(y, 0, H);
      if (screen === 'intro') {
        if (type === 'up' && (hitButton(x, y, 'start') || true)) {
          screen = 'play'; sfx('start');
          if (!hasSave) showToast('\u6b22\u8fce\u5149\u4e34', '\u70b9\u9009\u76f8\u540c\u7075\u7269\u5373\u53ef\u5408\u6210');
        }
        return;
      }
      if (modal) {
        if (type === 'up') {
          if (modal === 'reset') {
            if (hitButton(x, y, 'start')) resetGame();
            else modal = null;
          } else modal = null;
        }
        return;
      }
      if (type === 'down') {
        press = { x: x, y: y, id: null, cell: cellAt(x, y) };
        drag = press.cell ? { from: press.cell, x: x, y: y, active: false } : null;
        var list = ['draw', 'shuffle', 'deliver', 'codex', 'achv', 'sound', 'reset'];
        press.id = buttonAt(x, y, list);
        return;
      }
      if (type === 'move') {
        if (drag && press && press.cell) {
          if (Math.abs(x - press.x) + Math.abs(y - press.y) > 12) drag.active = true;
          drag.x = x; drag.y = y;
        }
        return;
      }
      if (type === 'up') {
        if (drag && drag.active) {
          var to = cellAt(x, y);
          if (to) doMergeOrMove(drag.from, to);
          drag = null; press = null; return;
        }
        if (press && press.id) {
          switch (press.id) {
            case 'draw': drawItemAction(); break;
            case 'shuffle': shuffleBoard(); break;
            case 'deliver': deliver(); break;
            case 'codex': modal = 'codex'; sfx('tap'); break;
            case 'achv': modal = 'achv'; sfx('tap'); break;
            case 'sound': soundOn = !soundOn; sfx('tap'); break;
            case 'reset': modal = 'reset'; sfx('tap'); break;
          }
        } else if (press && press.cell) {
          tapCell(press.cell.r, press.cell.c);
        } else if (hitButton(x, y, 'deliver')) deliver();
        press = null; drag = null;
      }
    }

    // ---------- \u66f4\u65b0 ----------
    function tick(dt) {
      // \u67d0\u4e9b\u8fd0\u884c\u73af\u5883\uff08\u540e\u53f0\u6062\u590d\u3001\u865a\u62df\u65f6\u949f\uff09\u53ef\u80fd\u7ed9\u51fa\u8d1f\u7684\u6216\u5f02\u5e38\u5927\u7684 dt
      dt = clamp(isFinite(dt) ? dt : 0, 0, .05);
      time += dt; introT += dt; S.playTime += dt;
      if (screen !== 'play') { updateFx(dt); return; }
      qiTimer += dt; comboTimer -= dt;
      if (qiTimer >= 5) { qiTimer -= 5; if (S.qi < 30) { S.qi++; save(); } }
      if (comboTimer <= 0 && S.combo > 0) S.combo = 0;
      updateFx(dt);
    }
    function updateFx(dt) {
      var i;
      for (i = particles.length - 1; i >= 0; i--) {
        var p = particles[i]; p.t += dt;
        if (!p.ring) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; }
        if (p.t >= p.life) particles.splice(i, 1);
      }
      for (i = floats.length - 1; i >= 0; i--) { floats[i].t += dt; floats[i].y -= 34 * dt; if (floats[i].t > 1.2) floats.splice(i, 1); }
      for (i = petals.length - 1; i >= 0; i--) {
        var q = petals[i]; q.y += q.v * dt; q.x += Math.sin(time * .8 + q.ph) * q.sw * dt; q.rot += dt * .6;
        if (q.y > H + 20) petals[i] = newPetal(false);
      }
      if (toast) { toast.t += dt; if (toast.t > 2.6) toast = null; }
      if (shake > 0) shake = Math.max(0, shake - dt * 22);
      for (var k in anim) { anim[k] -= dt; if (anim[k] <= 0) delete anim[k]; }
    }

    // ---------- \u6e32\u67d3 ----------
    function render() {
      ctx.save();
      if (shake > 0) ctx.translate(rand(-shake, shake), rand(-shake, shake));
      drawBackground();
      if (screen === 'intro') { drawIntro(); ctx.restore(); return; }
      drawTopBar();
      drawOrder();
      drawBoard();
      drawBottom();
      drawFx();
      if (modal) drawModal();
      drawToast();
      ctx.restore();
    }
    function drawBackground() {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#f6efe0'); g.addColorStop(.55, '#f3ead7'); g.addColorStop(1, '#eae0cb');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // \u9876\u90e8\u6655\u67d3
      var gl = ctx.createRadialGradient(W / 2, -40, 20, W / 2, -40, 420);
      gl.addColorStop(0, 'rgba(255,246,214,.85)'); gl.addColorStop(1, 'rgba(255,246,214,0)');
      ctx.fillStyle = gl; ctx.fillRect(0, 0, W, 380);
      // \u8fdc\u5c71\u6c34\u58a8
      ctx.fillStyle = 'rgba(112,132,118,.10)';
      ctx.beginPath(); ctx.moveTo(0, 300);
      ctx.bezierCurveTo(70, 220, 120, 270, 180, 210);
      ctx.bezierCurveTo(240, 150, 300, 250, 420, 190);
      ctx.lineTo(420, 420); ctx.lineTo(0, 420); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(96,116,104,.08)';
      ctx.beginPath(); ctx.moveTo(0, 350);
      ctx.bezierCurveTo(90, 290, 150, 350, 230, 290);
      ctx.bezierCurveTo(310, 235, 360, 320, 420, 270);
      ctx.lineTo(420, 470); ctx.lineTo(0, 470); ctx.closePath(); ctx.fill();
      // \u7eb8\u7eb9\u7ec6\u70b9
      ctx.fillStyle = 'rgba(120,100,70,.035)';
      for (var i = 0; i < 90; i++) {
        var x = (i * 97.3) % W, y = (i * 173.7) % H;
        ctx.fillRect(x, y, 1.4, 1.4);
      }
      // \u82b1\u74e3
      for (var j = 0; j < petals.length; j++) {
        var p = petals[j];
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.globalAlpha = p.a; ctx.fillStyle = (j % 3 === 0) ? '#e8b6ae' : '#f0cfc0';
        ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * .55, .4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    function drawTopBar() {
      fillRR(ctx, 14, 16, W - 28, 78, 16, 'rgba(255,252,244,.78)');
      strokeRR(ctx, 14, 16, W - 28, 78, 16, 'rgba(150,125,85,.28)', 1);
      // \u5370\u7ae0
      fillRR(ctx, 28, 30, 50, 50, 8, '#b4503f');
      text(ctx, '\u5c71', 53, 48, 20, '#fff4e4', 'center', 'bold');
      text(ctx, '\u6d77', 53, 70, 20, '#fff4e4', 'center', 'bold');
      text(ctx, '\u5c71\u6d77\u5c0f\u8086', 90, 42, 25, '#4a3c2c', 'left', 'bold');
      text(ctx, '\u7b2c ' + S.level + ' \u7ae0 \u00b7 \u5df2\u5f85\u5ba2 ' + S.ordersDone + ' \u4f4d', 91, 70, 13, '#8a7a62');
      // \u91d1\u5e01 / \u7075\u6c14
      coinIcon(ctx, 268, 42); text(ctx, '' + S.coins, 286, 42, 17, '#7a5a22', 'left', 'bold');
      qiIcon(ctx, 268, 70);   text(ctx, '' + S.qi + '/30', 286, 70, 15, '#3f7f78', 'left', 'bold');
      // \u7075\u6c14\u6062\u590d\u6761
      fillRR(ctx, 344, 66, 56, 6, 3, 'rgba(90,140,130,.18)');
      fillRR(ctx, 344, 66, 56 * (qiTimer / 5), 6, 3, 'rgba(80,160,145,.7)');
      if (S.combo >= 2) {
        fillRR(ctx, 300, 100, 106, 26, 13, 'rgba(196,90,60,.9)');
        text(ctx, S.combo + ' \u8fde\u51fb !', 353, 113, 14, '#fff3e0', 'center', 'bold');
      }
    }
    function coinIcon(ctx, x, y) {
      ctx.fillStyle = '#d9a63c'; ctx.beginPath(); ctx.arc(x, y, 8, 0, 6.28); ctx.fill();
      ctx.strokeStyle = '#f6e0a8'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 5.4, 0, 6.28); ctx.stroke();
    }
    function qiIcon(ctx, x, y) {
      var g = ctx.createLinearGradient(x - 8, y - 8, x + 8, y + 8);
      g.addColorStop(0, '#9bdcd0'); g.addColorStop(1, '#3f8f83');
      ctx.fillStyle = g; ctx.beginPath();
      ctx.moveTo(x, y - 9); ctx.bezierCurveTo(x + 9, y - 1, x + 8, y + 8, x, y + 8);
      ctx.bezierCurveTo(x - 8, y + 8, x - 9, y - 1, x, y - 9); ctx.fill();
    }
    function drawOrder() {
      fillRR(ctx, 14, 106, W - 28, 112, 16, 'rgba(255,250,238,.86)');
      strokeRR(ctx, 14, 106, W - 28, 112, 16, 'rgba(150,125,85,.28)', 1);
      text(ctx, '\u4eca\u65e5\u5ba2\u5355', 28, 126, 14, '#8a7a62', 'left', 'bold');
      var need = S.order ? S.order.need : [];
      var ok = hasItems(need);
      var startX = 36, gap = 78;
      for (var i = 0; i < need.length; i++) {
        var x = startX + i * gap;
        ctx.save();
        fillRR(ctx, x - 30, 142, 60, 60, 12, 'rgba(250,244,230,.9)');
        strokeRR(ctx, x - 30, 142, 60, 60, 12, 'rgba(160,135,95,.22)', 1);
        drawItem(ctx, need[i], x, 170, 48, 1);
        ctx.restore();
        text(ctx, ITEMS[need[i]].name, x, 210, 12, '#6b5a42', 'center');
      }
      var b = BTN.deliver;
      var pulse = ok ? .5 + .5 * Math.sin(time * 4) : 0;
      fillRR(ctx, b.x, b.y, b.w, b.h, 14, ok ? '#b4503f' : 'rgba(150,135,110,.28)');
      if (ok) { setShadow(ctx, 'rgba(200,90,60,' + (.25 + pulse * .35) + ')', 14); fillRR(ctx, b.x, b.y, b.w, b.h, 14, '#b4503f'); noShadow(ctx); }
      text(ctx, '\u4ea4 \u4ed8', b.x + b.w / 2, b.y + 26, 17, ok ? '#fff4e6' : '#8b816f', 'center', 'bold');
      text(ctx, '+' + (S.order ? S.order.coins : 0) + '\u91d1', b.x + b.w / 2, b.y + 46, 12, ok ? 'rgba(255,240,220,.9)' : '#8b816f', 'center');
    }
    function drawBoard() {
      fillRR(ctx, BOARD_X - 10, BOARD_Y - 10, BOARD_W + 20, BOARD_W + 20, 20, 'rgba(255,250,238,.55)');
      strokeRR(ctx, BOARD_X - 10, BOARD_Y - 10, BOARD_W + 20, BOARD_W + 20, 20, 'rgba(150,125,85,.22)', 1);
      for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
        var x = BOARD_X + c * (CELL + GAP), y = BOARD_Y + r * (CELL + GAP);
        fillRR(ctx, x, y, CELL, CELL, 11, 'rgba(226,214,190,.55)');
        strokeRR(ctx, x + .5, y + .5, CELL - 1, CELL - 1, 11, 'rgba(170,150,115,.22)', 1);
        var t = S.board[r][c];
        if (!t) continue;
        var isSel = sel && sel.r === r && sel.c === c;
        if (isSel) {
          fillRR(ctx, x - 2, y - 2, CELL + 4, CELL + 4, 13, 'rgba(196,120,70,.20)');
          strokeRR(ctx, x - 1, y - 1, CELL + 2, CELL + 2, 12, '#c07a45', 2);
        }
        var a = anim[key(r, c)];
        var sc = a ? 1 + .28 * Math.sin(Math.min(1, a / .5) * Math.PI) * (.5 / Math.max(.05, a + .1)) : 1;
        sc = clamp(sc, .85, 1.3);
        ctx.save();
        ctx.translate(x + CELL / 2, y + CELL / 2); ctx.scale(sc, sc);
        drawItem(ctx, t, 0, 0, 50);
        ctx.restore();
        // \u9636\u4f4d\u89d2\u6807
        fillRR(ctx, x + 3, y + 3, 17, 15, 7, 'rgba(90,70,45,.55)');
        text(ctx, '' + t, x + 11.5, y + 10.5, 10, '#fff2da', 'center', 'bold');
      }
      // \u62d6\u62fd\u4e2d\u7684\u7269\u4ef6
      if (drag && drag.active && S.board[drag.from.r][drag.from.c]) {
        drawItem(ctx, S.board[drag.from.r][drag.from.c], drag.x, drag.y, 56, .9);
      }
    }
    function drawBottom() {
      var b = BTN.draw;
      var canDraw = S.qi >= 2;
      fillRR(ctx, b.x, b.y, b.w, b.h, 16, canDraw ? '#4f8a72' : 'rgba(120,140,125,.35)');
      if (canDraw) { setShadow(ctx, 'rgba(70,130,105,.35)', 12); fillRR(ctx, b.x, b.y, b.w, b.h, 16, '#4f8a72'); noShadow(ctx); }
      text(ctx, '\u53d6 \u7075 \u7269', b.x + b.w / 2, b.y + 27, 20, '#fff6e6', 'center', 'bold');
      text(ctx, '\u6d88\u8017 2 \u7075\u6c14 \u00b7 \u76f8\u540c\u7075\u7269\u53ef\u5408\u6210', b.x + b.w / 2, b.y + 49, 12, 'rgba(255,246,226,.85)', 'center');
      var s = BTN.shuffle;
      fillRR(ctx, s.x, s.y, s.w, s.h, 16, 'rgba(255,250,238,.85)');
      strokeRR(ctx, s.x, s.y, s.w, s.h, 16, 'rgba(150,125,85,.3)', 1);
      text(ctx, '\u6574 \u7406', s.x + s.w / 2, s.y + 27, 17, '#6a5a42', 'center', 'bold');
      text(ctx, '30 \u91d1 \u00b7 \u91cd\u6392', s.x + s.w / 2, s.y + 48, 11, '#9a8a70', 'center');

      var small = [['codex', '\u56fe\u9274'], ['achv', '\u6210\u5c31'], ['sound', soundOn ? '\u266a' : '\u00d7'], ['reset', '\u21ba']];
      for (var i = 0; i < small.length; i++) {
        var bt = BTN[small[i][0]];
        fillRR(ctx, bt.x, bt.y, bt.w, bt.h, 12, 'rgba(255,250,238,.72)');
        strokeRR(ctx, bt.x, bt.y, bt.w, bt.h, 12, 'rgba(150,125,85,.24)', 1);
        text(ctx, small[i][1], bt.x + bt.w / 2, bt.y + bt.h / 2, small[i][0] === 'sound' ? 20 : 15, '#6a5a42', 'center', 'bold');
      }
      text(ctx, '\u70b9\u9009\u4e24\u4ef6\u76f8\u540c\u7075\u7269\u5408\u6210 \u00b7 \u51d1\u9f50\u5ba2\u5355\u70b9\u51fb\u4ea4\u4ed8', W / 2, 812, 12, '#9a8a70', 'center');
    }
    function drawFx() {
      var i, p;
      for (i = 0; i < particles.length; i++) {
        p = particles[i];
        var k = 1 - p.t / p.life;
        if (p.ring) {
          ctx.globalAlpha = k * .8; ctx.strokeStyle = p.color; ctx.lineWidth = 3 * k + .5;
          ctx.beginPath(); ctx.arc(p.x, p.y, 8 + (1 - k) * 42, 0, 6.28); ctx.stroke();
        } else {
          ctx.globalAlpha = k; ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.s * k + .5, 0, 6.28); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      for (i = 0; i < floats.length; i++) {
        var f = floats[i]; ctx.globalAlpha = clamp(1.4 - f.t, 0, 1);
        text(ctx, f.s, f.x, f.y, 18, f.color, 'center', 'bold');
      }
      ctx.globalAlpha = 1;
    }
    function drawIntro() {
      var a = clamp(.6 + introT / .45, 0, 1);   // \u9996\u5e27\u5373\u53ef\u89c1\uff0c\u907f\u514d\u4f4e\u5e27\u7387\u73af\u5883\u767d\u5c4f
      ctx.globalAlpha = a;
      // \u5927\u5706\u6655
      var g = ctx.createRadialGradient(W / 2, 330, 30, W / 2, 330, 230);
      g.addColorStop(0, 'rgba(255,248,222,.95)'); g.addColorStop(1, 'rgba(255,248,222,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 100, W, 460);
      drawItem(ctx, 10, W / 2, 318 + Math.sin(time * 1.6) * 6, 190, a);
      text(ctx, '\u5c71\u6d77\u5c0f\u8086', W / 2, 452, 46, '#4a3c2c', 'center', 'bold');
      text(ctx, '\u4e00 \u95f4 \u53ea \u505a \u7075 \u7269 \u7684 \u5c0f \u8086', W / 2, 492, 15, '#8a7a62', 'center');
      ctx.strokeStyle = 'rgba(150,125,85,.4)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(120, 516); ctx.lineTo(300, 516); ctx.stroke();
      text(ctx, '\u53d6\u7269 \u00b7 \u5408\u6210 \u00b7 \u5f85\u5ba2', W / 2, 536, 14, '#9a8a70', 'center');
      var b = BTN.start;
      var pulse = .5 + .5 * Math.sin(time * 2.4);
      setShadow(ctx, 'rgba(180,80,63,' + (.3 + pulse * .3) + ')', 18);
      fillRR(ctx, b.x, b.y, b.w, b.h, 31, '#b4503f'); noShadow(ctx);
      text(ctx, '\u5f00 \u5f20 \u8425 \u4e1a', b.x + b.w / 2, b.y + 31, 22, '#fff4e6', 'center', 'bold');
      if (hasSave) text(ctx, '\u5df2\u81ea\u52a8\u8bfb\u53d6\u4e0a\u6b21\u8fdb\u5ea6', W / 2, 646, 13, '#9a8a70', 'center');
      text(ctx, '\u8f7b\u89e6\u4efb\u610f\u5904\u4ea6\u53ef\u5f00\u59cb', W / 2, 700, 12, '#a89880', 'center');
      ctx.globalAlpha = 1;
    }
    function drawModal() {
      ctx.fillStyle = 'rgba(48,40,30,.45)'; ctx.fillRect(0, 0, W, H);
      var x = 26, y = 150, w = W - 52, h = 540;
      fillRR(ctx, x, y, w, h, 22, '#fbf5e7');
      strokeRR(ctx, x, y, w, h, 22, 'rgba(150,125,85,.4)', 1);
      var title = modal === 'codex' ? '\u7075 \u7269 \u56fe \u9274' : modal === 'achv' ? '\u6210 \u5c31' : modal === 'levelup' ? '\u5c0f \u8086 \u5347 \u9636' : '\u91cd \u5f00 \u4e00 \u5c40';
      text(ctx, title, W / 2, y + 40, 24, '#4a3c2c', 'center', 'bold');
      ctx.strokeStyle = 'rgba(150,125,85,.3)';
      ctx.beginPath(); ctx.moveTo(x + 30, y + 64); ctx.lineTo(x + w - 30, y + 64); ctx.stroke();

      if (modal === 'codex') {
        for (var t = 1; t <= MAX_TIER; t++) {
          var col = (t - 1) % 2, row = Math.floor((t - 1) / 2);
          var cx = x + 92 + col * 184, cy = y + 116 + row * 92;
          var found = S.discovered.indexOf(t) >= 0;
          fillRR(ctx, cx - 78, cy - 38, 156, 76, 12, found ? 'rgba(255,250,238,.95)' : 'rgba(220,210,192,.35)');
          drawItem(ctx, t, cx - 44, cy, 56, found ? 1 : .18);
          if (!found) text(ctx, '?', cx - 44, cy, 26, '#a89880', 'center', 'bold');
          text(ctx, found ? ITEMS[t].name : '\u672a \u77e5', cx + 14, cy - 12, 16, found ? '#5a4a34' : '#a89880', 'left', 'bold');
          text(ctx, '\u7b2c ' + t + ' \u9636', cx + 14, cy + 12, 12, '#9a8a70');
        }
        text(ctx, '\u5df2\u6536\u5f55 ' + S.discovered.length + ' / ' + MAX_TIER + ' \u79cd', W / 2, y + h - 46, 14, '#8a7a62', 'center');
      } else if (modal === 'achv') {
        for (var i = 0; i < ACHIEVEMENTS.length; i++) {
          var ac = ACHIEVEMENTS[i], got = S.achievements.indexOf(ac.id) >= 0;
          var ay = y + 110 + i * 70;
          fillRR(ctx, x + 20, ay - 28, w - 40, 58, 12, got ? 'rgba(244,232,204,.9)' : 'rgba(220,210,192,.35)');
          fillRR(ctx, x + 32, ay - 16, 34, 34, 9, got ? '#b4503f' : 'rgba(150,140,120,.3)');
          text(ctx, got ? '\u2713' : '\u00b7', x + 49, ay + 1, 18, '#fff4e4', 'center', 'bold');
          text(ctx, ac.name, x + 78, ay - 8, 16, got ? '#5a4a34' : '#a89880', 'left', 'bold');
          text(ctx, ac.desc, x + 78, ay + 13, 12, '#9a8a70');
        }
        text(ctx, '\u6700\u4f73\u8fde\u51fb ' + S.bestCombo + ' \u00b7 \u5df2\u5f85\u5ba2 ' + S.ordersDone + ' \u4f4d', W / 2, y + h - 46, 14, '#8a7a62', 'center');
      } else if (modal === 'levelup') {
        drawItem(ctx, Math.min(MAX_TIER, S.level + 2), W / 2, y + 210, 140);
        text(ctx, '\u7b2c ' + S.level + ' \u7ae0', W / 2, y + 310, 28, '#b4503f', 'center', 'bold');
        text(ctx, '\u5ba2\u4eba\u8981\u7684\u7075\u7269\u66f4\u8bb2\u7a76\u4e86', W / 2, y + 348, 15, '#8a7a62', 'center');
        text(ctx, '\u8d60 30 \u91d1 \u00b7 \u7ee7\u7eed\u8425\u4e1a', W / 2, y + 390, 14, '#5f8a72', 'center', 'bold');
        text(ctx, '\u8f7b\u89e6\u7ee7\u7eed', W / 2, y + h - 46, 14, '#9a8a70', 'center');
      } else {
        text(ctx, '\u786e\u5b9a\u8981\u91cd\u65b0\u5f00\u5f20\u5417\uff1f', W / 2, y + 220, 19, '#5a4a34', 'center', 'bold');
        text(ctx, '\u5f53\u524d\u8fdb\u5ea6\u4e0e\u56fe\u9274\u5c06\u88ab\u6e05\u7a7a', W / 2, y + 254, 14, '#9a8a70', 'center');
        fillRR(ctx, BTN.start.x, BTN.start.y, BTN.start.w, BTN.start.h, 31, '#b4503f');
        text(ctx, '\u786e \u5b9a \u91cd \u5f00', W / 2, BTN.start.y + 31, 20, '#fff4e6', 'center', 'bold');
        text(ctx, '\u8f7b\u89e6\u5176\u4ed6\u4f4d\u7f6e\u53d6\u6d88', W / 2, y + h - 46, 14, '#9a8a70', 'center');
      }
    }
    function drawToast() {
      if (!toast) return;
      var t = toast.t;
      var a = t < .25 ? t / .25 : (t > 2.2 ? (2.6 - t) / .4 : 1);
      a = clamp(a, 0, 1);
      ctx.save(); ctx.globalAlpha = a;
      var y = 100 - (1 - a) * 16;
      fillRR(ctx, 60, y, W - 120, 62, 16, 'rgba(74,60,44,.92)');
      strokeRR(ctx, 60, y, W - 120, 62, 16, 'rgba(230,200,140,.5)', 1);
      text(ctx, toast.title, W / 2, y + 24, 16, '#ffeccb', 'center', 'bold');
      text(ctx, toast.sub, W / 2, y + 44, 12, 'rgba(255,236,203,.75)', 'center');
      ctx.restore();
    }

    return {
      tick: tick, render: render, pointer: pointer,
      getState: function () { return S; },
      isSoundOn: function () { return soundOn; },
      reset: resetGame,
      DESIGN: { width: W, height: H },
      ITEMS: ITEMS, ACHIEVEMENTS: ACHIEVEMENTS
    };
  }

  return { createGame: createGame, DESIGN: { width: W, height: H }, ITEMS: ITEMS, ACHIEVEMENTS: ACHIEVEMENTS };
});
