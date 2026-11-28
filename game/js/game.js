/* Turkey Run — game logic: state, movement, jumping, hiding, farmer AI,
   obstacles, pickups, zones, escape, scoring. No network, no storage. */
(function () {
  'use strict';
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var W = 960, H = 600;
  var Sfx = window.TurkeySfx, Draw = window.TurkeyDraw;

  var state = 'title'; // title | playing | paused | over | escaped
  var score = 0, lives = 3, cornCount = 0, elapsed = 0, distance = 0, level = 1, best = 0;
  var keys = {};
  var mouse = { x: W / 2, y: H / 2, active: false };
  var dashCooldown = 0, dashTime = 0, invincible = 0, shake = 0, flash = 0;
  var knifeTimer = 0, ovenTimer = 0, pickupTimer = 0, hayTimer = 0, trapTimer = 8;
  var lastTime = 0, animT = 0, banner = '', bannerT = 0;
  var particles = [], floaters = [], trail = [], traps = [];
  // combo streak: consecutive pickups within 4s, broken by a hit. Multiplier x1/x2/x3.
  var combo = 0, comboTimer = 0;
  // golden-feather speed boost (seconds left) and snare hold (seconds left)
  var boostTimer = 0, snareTimer = 0, snareHeld = 0;
  var zone = 'farmyard';
  var escapeAt = 75, gateOpen = false, gateSide = 'right';
  var hiddenNow = false, spottedNow = false, hiddenT = 0, hiddenBush = null;

  var player = { x: 480, y: 300, z: 0, vz: 0, r: 22, vx: 0, vy: 0, speed: 265, dir: 1, leg: 0 };
  var farmer = { x: 60, y: 300, r: 26, speed: 148, lunge: 0, stun: 0, mode: 'patrol', lastSeenX: 480, lastSeenY: 300, searchT: 0, patrolX: 120, patrolY: 480 };
  // last hit, for balance auditing (label, game time, lives left after it)
  var lastHit = null, hitCount = 0;
  var knives = [], ovens = [], pickups = [], hays = [], bushes = [];
  var gate = { x: W - 34, y: 300, w: 30, h: 110, side: 'right' };

  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function dist2(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
  function addFloater(x, y, text, color) { floaters.push({ x: x, y: y, text: text, color: color || '#ffd166', life: 1 }); }
  function burst(x, y, color, n) {
    for (var i = 0; i < (n || 12); i++) particles.push({ x: x, y: y, vx: rand(-140, 140), vy: rand(-140, 140), life: rand(0.3, 0.7), max: 0.7, color: color, r: rand(2, 5) });
  }
  function showBanner(text, secs) { banner = text; bannerT = secs || 2.2; }
  function el(id) { return document.getElementById(id); }
  function updateHUD() {
    el('score').textContent = Math.floor(score);
    el('corn').textContent = cornCount;
    el('time').textContent = Math.floor(elapsed) + 's';
    el('dist').textContent = Math.floor(distance) + 'm';
    // Derive level/zone from elapsed so the HUD is never stale (e.g. on
    // the caught/escaped screens, where update() no longer runs).
    var dispLevel = 1 + Math.floor(elapsed / 20);
    var dispZone = elapsed >= 40 ? 'kitchen' : 'farmyard';
    el('level').textContent = dispLevel;
    el('zone').textContent = dispZone === 'kitchen' ? 'KITCHEN' : 'FARMYARD';
    el('lives').textContent = '❤'.repeat(Math.max(0, lives)) + '🤍'.repeat(Math.max(0, 5 - lives));
    el('dash').textContent = dashCooldown <= 0 ? 'READY' : Math.ceil(dashCooldown) + 's';
    el('combo').textContent = combo >= 2 ? 'x' + Math.min(3, combo) + ' 🔥' : '—';
    el('boost').textContent = boostTimer > 0 ? Math.ceil(boostTimer) + 's ⚡' : '—';
    var st = el('status');
    if (state === 'escaped') st.textContent = 'ESCAPED!';
    else if (state === 'over') st.textContent = 'CAUGHT!';
    else if (hiddenNow) st.textContent = 'HIDDEN 🌿';
    else if (spottedNow) st.textContent = 'SPOTTED! 👁';
    else if (farmer.mode === 'chase') st.textContent = 'CHASED!';
    else if (farmer.mode === 'search') st.textContent = 'SEARCHING…';
    else st.textContent = 'SAFE (for now)';
    el('escape').textContent = gateOpen ? (gateSide === 'left' ? 'GATE OPEN ← LEFT' : 'GATE OPEN → RIGHT') : (escapeAt - Math.floor(elapsed)) + 's to gate';
  }

  function spawnKnifeEdge() {
    var side = Math.floor(rand(0, 4)), x, y, vx, vy, sp = rand(240, 320) + level * 22;
    if (side === 0) { x = -30; y = rand(40, H - 40); vx = sp; vy = rand(-40, 40); }
    else if (side === 1) { x = W + 30; y = rand(40, H - 40); vx = -sp; vy = rand(-40, 40); }
    else if (side === 2) { x = rand(40, W - 40); y = -30; vx = rand(-40, 40); vy = sp; }
    else { x = rand(40, W - 40); y = H + 30; vx = rand(-40, 40); vy = -sp; }
    knives.push({ x: x, y: y, vx: vx, vy: vy, rot: rand(0, 6.28), vr: rand(-6, 6), r: 16 });
  }
  function spawnOven() {
    var fromLeft = Math.random() < 0.5;
    ovens.push({ x: fromLeft ? -70 : W + 70, y: rand(90, H - 90), vx: (fromLeft ? 1 : -1) * (rand(70, 110) + level * 9), w: 78, h: 62, fire: rand(0, 6.28) });
  }
  function spawnPickup(kind) {
    // golden feather is rare (~7%): +30 and a 5s speed boost
    var k = kind || (Math.random() < 0.07 ? 'feather' : (Math.random() < 0.62 ? 'corn' : (Math.random() < 0.75 ? 'wheat' : 'pumpkin')));
    pickups.push({ x: rand(50, W - 50), y: rand(90, H - 50), kind: k, bob: rand(0, 6.28), r: 18 });
  }
  function spawnTrap() {
    // farmer drops a snare at his feet: visible ring, arms after 0.7s, lasts 7s, max 2.
    // Fair: it never spawns on the turkey, and breaking free needs a real
    // dash off cooldown after a 0.3s minimum hold.
    if (traps.length >= 2) return;
    traps.push({ x: farmer.x, y: farmer.y, arm: 0.7, life: 7, armed: false, r: 26 });
    addFloater(farmer.x, farmer.y - 48, 'TRAP!', '#ff6b6b');
    Sfx.play('trap');
  }
  function spawnHay() {
    // In the kitchen (elapsed >= 40s) hay bales make no sense: spawn a
    // cracked pot / stool instead — same size, same push-out collision.
    var kind = zone === 'kitchen' ? 'pot' : 'hay';
    hays.push({ x: rand(80, W - 80), y: rand(80, H - 80), r: rand(26, 34), kind: kind });
  }

  function resetGame() {
    score = 0; lives = 3; cornCount = 0; elapsed = 0; distance = 0; level = 1; zone = 'farmyard';
    dashCooldown = 0; dashTime = 0; invincible = 0; shake = 0; flash = 0; gateOpen = false; gateSide = 'right';
    gate.x = W - 34; gate.y = 300; gate.side = 'right';
    combo = 0; comboTimer = 0; boostTimer = 0; snareTimer = 0; snareHeld = 0; trapTimer = 9;
    hiddenT = 0; hiddenNow = false; hiddenBush = null; spottedNow = false;
    knifeTimer = 1.2; ovenTimer = 4; pickupTimer = 0.5; hayTimer = 6;
    knives = []; ovens = []; pickups = []; hays = []; particles = []; floaters = []; trail = []; traps = [];
    bushes = [{ x: 150, y: 170, r: 42 }, { x: 820, y: 470, r: 42 }, { x: 480, y: 120, r: 38 }];
    player.x = 480; player.y = 300; player.z = 0; player.vz = 0; player.vx = 0; player.vy = 0; player.dir = 1;
    farmer.x = 60; farmer.y = 300; farmer.speed = 148; farmer.lunge = 0; farmer.stun = 0; farmer.mode = 'patrol';
    farmer.lastSeenX = 480; farmer.lastSeenY = 300; farmer.searchT = 0;
    // First patrol waypoint is far from the spawn point, so the farmer
    // cannot stumble onto a player who is still orienting.
    farmer.patrolX = 120; farmer.patrolY = 480;
    lastHit = null; hitCount = 0;
    for (var i = 0; i < 5; i++) spawnPickup();
    spawnHay(); spawnHay();
    showBanner('RUN! The farmer is coming…', 2.5);
    updateHUD();
  }
  function startGame() {
    resetGame(); state = 'playing';
    el('titleScreen').classList.add('hidden');
    el('overScreen').classList.add('hidden');
    el('escapedScreen').classList.add('hidden');
    el('pauseScreen').classList.add('hidden');
    Sfx.beep(523, 0.1, 'sine', 0.08);
  }
  function gameOver() {
    state = 'over';
    if (score > best) best = Math.floor(score);
    el('finalScore').textContent = Math.floor(score);
    el('finalTime').textContent = Math.floor(elapsed) + 's';
    el('bestScore').textContent = best;
    el('overText').textContent = 'The farmer got you after ' + Math.floor(elapsed) + 's and ' + Math.floor(distance) + 'm. Thanksgiving dinner is served…';
    el('overScreen').classList.remove('hidden');
    Sfx.play('over'); updateHUD();
  }
  function escaped() {
    state = 'escaped';
    gateOpen = true;
    score += 500;
    if (score > best) best = Math.floor(score);
    el('escScore').textContent = Math.floor(score);
    el('escTime').textContent = Math.floor(elapsed) + 's';
    el('escBest').textContent = best;
    el('escapedScreen').classList.remove('hidden');
    Sfx.play('escape'); updateHUD();
  }
  function togglePause() {
    if (state === 'playing') { state = 'paused'; el('pauseScreen').classList.remove('hidden'); }
    else if (state === 'paused') { state = 'playing'; el('pauseScreen').classList.add('hidden'); }
  }
  function doDash() {
    if (state !== 'playing') return;
    // A dash costs its cooldown: a snared player only breaks free with a
    // REAL dash, off cooldown, and only after the 0.3s minimum hold.
    if (dashCooldown > 0) return;
    if (snareTimer > 0) {
      if (snareHeld < 0.3) return;
      snareTimer = 0; snareHeld = 0;
      burst(player.x, player.y, '#ff6b6b', 10);
      addFloater(player.x, player.y - 30, 'BROKE FREE!', '#7ee081');
    }
    dashTime = 0.22; dashCooldown = 2.2; invincible = Math.max(invincible, 0.25); Sfx.play('dash');
  }
  function doJump() {
    if (state !== 'playing' || player.z > 0) return;
    player.vz = 430; Sfx.play('jump');
  }
  function hurtPlayer(srcX, srcY, label) {
    if (invincible > 0 || player.z > 18 || state !== 'playing') return;
    lives--; invincible = 1.6; shake = 12; flash = 0.35;
    hitCount++; lastHit = { label: label, t: Math.floor(elapsed * 10) / 10, livesAfter: lives };
    combo = 0; comboTimer = 0; // a hit breaks the combo streak
    burst(player.x, player.y, '#ff6b6b', 16);
    addFloater(player.x, player.y - 30, label + ' -1 ❤', '#ff6b6b');
    Sfx.play('hit');
    var dx = player.x - srcX, dy = player.y - srcY, d = Math.sqrt(dx * dx + dy * dy) || 1;
    player.x = clamp(player.x + dx / d * 70, 30, W - 30);
    player.y = clamp(player.y + dy / d * 70, 30, H - 30);
    farmer.x = clamp(farmer.x - dx / d * 130, 30, W - 30);
    farmer.y = clamp(farmer.y - dy / d * 130, 30, H - 30);
    farmer.stun = 1.8; farmer.mode = 'search'; farmer.searchT = 2.2;
    updateHUD();
    if (lives <= 0) gameOver();
  }

  function update(dt) {
    animT += dt; elapsed += dt;
    distance += (Math.abs(player.vx) + Math.abs(player.vy)) * dt * 0.06;
    score += dt * 5;
    var newLevel = 1 + Math.floor(elapsed / 20);
    if (newLevel !== level) { level = newLevel; addFloater(player.x, player.y - 40, 'LEVEL ' + level + ' — faster!', '#ffd166'); Sfx.play('level'); }
    if (elapsed >= 40 && zone === 'farmyard') {
      zone = 'kitchen'; showBanner('INTO THE KITCHEN! More ovens — find the back door!', 3);
      Sfx.play('level');
    }
    if (elapsed >= escapeAt && !gateOpen) {
      gateOpen = true;
      // Anti-camp: the gate opens on the OPPOSITE side from the player, so
      // sitting on the right edge for 75s no longer wins instantly.
      gateSide = player.x > W / 2 ? 'left' : 'right';
      gate.side = gateSide;
      gate.x = gateSide === 'left' ? 4 : W - 34;
      gate.y = 300;
      showBanner(gateSide === 'left' ? 'THE BACK DOOR IS OPEN — LEFT EDGE! RUN!' : 'THE BACK DOOR IS OPEN — RUN TO THE GATE!', 3);
      Sfx.play('escape');
    }
    if (dashCooldown > 0) dashCooldown -= dt;
    if (dashTime > 0) dashTime -= dt;
    if (invincible > 0) invincible -= dt;
    if (boostTimer > 0) boostTimer -= dt;
    if (snareTimer > 0) {
      snareTimer -= dt; snareHeld += dt;
      if (snareTimer <= 0) { snareTimer = 0; snareHeld = 0; addFloater(player.x, player.y - 30, 'Free!', '#7ee081'); }
    }
    if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) combo = 0; }
    if (shake > 0) shake -= dt * 30;
    if (flash > 0) flash -= dt;
    if (bannerT > 0) bannerT -= dt;
    // squash recovers toward 1 after a landing
    if (player.squash !== undefined && player.squash !== 1) player.squash += (1 - player.squash) * Math.min(1, dt * 8);

    // movement: keyboard, or mouse-steer
    var mx = 0, my = 0;
    if (keys['arrowleft'] || keys['a']) mx -= 1;
    if (keys['arrowright'] || keys['d']) mx += 1;
    if (keys['arrowup'] || keys['w']) my -= 1;
    if (keys['arrowdown'] || keys['s']) my += 1;
    var speed = player.speed + level * 4;
    if (dashTime > 0) speed *= 2.1;
    if (boostTimer > 0) speed *= 1.35; // golden-feather boost
    if (snareTimer > 0) speed = 0; // snared: dash (or the timer) is the only way out
    if (mx !== 0 || my !== 0) {
      var len = Math.sqrt(mx * mx + my * my);
      player.vx = mx / len * speed; player.vy = my / len * speed; mouse.active = false;
    } else if (mouse.active) {
      var dx = mouse.x - player.x, dy = mouse.y - player.y, dd = Math.sqrt(dx * dx + dy * dy);
      if (dd > 6) { player.vx = dx / dd * speed; player.vy = dy / dd * speed; } else { player.vx = 0; player.vy = 0; }
    } else { player.vx = 0; player.vy = 0; }
    player.x = clamp(player.x + player.vx * dt, 28, W - 28);
    player.y = clamp(player.y + player.vy * dt, 56, H - 28);
    if (player.vx !== 0) player.dir = player.vx > 0 ? 1 : -1;
    if (Math.abs(player.vx) + Math.abs(player.vy) > 0) player.leg += dt * 14;

    // jump physics — stretch while rising, squash on landing
    if (player.z > 0 || player.vz > 0) {
      player.vz -= 950 * dt; player.z += player.vz * dt;
      player.squash = player.vz > 120 ? 1.14 : (player.vz < -200 ? 0.92 : 1);
      if (player.z <= 0) { player.z = 0; player.vz = 0; player.squash = 0.78; burst(player.x, player.y + 20, '#c9a86a', 8); }
    }

    // hiding: inside a bush AND (nearly) standing still — but not instant.
    // hiddenT must reach 0.4s of continuous stillness before the farmer
    // loses sight; while the timer runs he keeps chasing. When hiding
    // succeeds he searches the bush's location.
    var standingStill = Math.abs(player.vx) + Math.abs(player.vy) < 40;
    var inBush = null;
    for (var bi = 0; bi < bushes.length; bi++) {
      if (dist2(player.x, player.y, bushes[bi].x, bushes[bi].y) < bushes[bi].r * bushes[bi].r) inBush = bushes[bi];
    }
    var wasHidden = hiddenNow;
    if (standingStill && inBush && dashTime <= 0) {
      hiddenT += dt;
      if (hiddenT >= 0.4) {
        hiddenNow = true;
        hiddenBush = inBush;
        if (!wasHidden) {
          farmer.lastSeenX = inBush.x; farmer.lastSeenY = inBush.y;
          if (farmer.mode === 'chase') { farmer.mode = 'search'; farmer.searchT = 3; }
        }
      }
    } else { hiddenT = 0; hiddenNow = false; hiddenBush = null; }
    if (dashTime > 0) { hiddenT = 0; hiddenNow = false; hiddenBush = null; }

    // hay bales / kitchen pots block the player on the ground (push-out, no damage)
    if (player.z === 0) {
      for (var h = 0; h < hays.length; h++) {
        var hb = hays[h], ddx = player.x - hb.x, ddy = player.y - hb.y, dd2 = Math.sqrt(ddx * ddx + ddy * ddy), minD = hb.r + player.r - 4;
        if (dd2 < minD && dd2 > 0) { player.x = hb.x + ddx / dd2 * minD; player.y = hb.y + ddy / dd2 * minD; }
      }
    }
    // ... and the farmer too (same push-out) — he no longer walks through them
    for (var hf = 0; hf < hays.length; hf++) {
      var hb2 = hays[hf], fdx2 = farmer.x - hb2.x, fdy2 = farmer.y - hb2.y, fd2 = Math.sqrt(fdx2 * fdx2 + fdy2 * fdy2), minD2 = hb2.r + farmer.r - 4;
      if (fd2 < minD2 && fd2 > 0) { farmer.x = hb2.x + fdx2 / fd2 * minD2; farmer.y = hb2.y + fdy2 / fd2 * minD2; }
    }

    // escape gate (side-aware: left gate is entered from its right edge)
    if (gateOpen) {
      var atGate = gateSide === 'left'
        ? (player.x < gate.x + gate.w + 10 && Math.abs(player.y - gate.y) < gate.h / 2)
        : (player.x > gate.x - 10 && Math.abs(player.y - gate.y) < gate.h / 2);
      if (atGate) { escaped(); return; }
    }

    // --- farmer AI: patrol / chase / search ---
    var fdx = player.x - farmer.x, fdy = player.y - farmer.y, fd = Math.sqrt(fdx * fdx + fdy * fdy) || 1;
    // 3-second grace at the start of a run: the farmer patrols but cannot
    // spot you yet, so a new player gets a moment to orient. A bush hides
    // you completely once you stop inside it.
    var canSee = fd < 280 && !hiddenNow && player.z < 40 && elapsed > 3;
    if (farmer.stun > 0) { farmer.stun -= dt; }
    else if (canSee) {
      if (farmer.mode !== 'chase') { farmer.mode = 'chase'; spottedNow = true; addFloater(farmer.x, farmer.y - 44, 'SPOTTED!', '#ff6b6b'); Sfx.play('spotted'); }
      farmer.lastSeenX = player.x; farmer.lastSeenY = player.y;
      farmer.lunge -= dt;
      var fsp = Math.min(150 + level * 13, 235);
      // cornering: player pinned near an edge — farmer speeds up
      if ((player.x < 120 || player.x > W - 120 || player.y < 120 || player.y > H - 120)) fsp *= 1.15;
      if (farmer.lunge < 0 && fd < 190) { fsp *= 1.7; if (farmer.lunge < -0.45) farmer.lunge = rand(2.2, 3.2); }
      farmer.x += fdx / fd * fsp * dt; farmer.y += fdy / fd * fsp * dt;
      if (fd < player.r + farmer.r - 6 && player.z <= 18) hurtPlayer(farmer.x, farmer.y, 'CAUGHT!');
    } else {
      spottedNow = false;
      if (farmer.mode === 'chase') { farmer.mode = 'search'; farmer.searchT = 3; addFloater(farmer.x, farmer.y - 44, 'Where did it go?', '#ffd166'); }
      if (farmer.mode === 'search') {
        farmer.searchT -= dt;
        var sdx = farmer.lastSeenX - farmer.x, sdy = farmer.lastSeenY - farmer.y, sd = Math.sqrt(sdx * sdx + sdy * sdy) || 1;
        if (sd > 12) { farmer.x += sdx / sd * 130 * dt; farmer.y += sdy / sd * 130 * dt; }
        if (farmer.searchT <= 0) farmer.mode = 'patrol';
      } else {
        // patrol: wander between waypoints
        var pdx = farmer.patrolX - farmer.x, pdy = farmer.patrolY - farmer.y, pd = Math.sqrt(pdx * pdx + pdy * pdy) || 1;
        if (pd < 16) { farmer.patrolX = rand(80, W - 80); farmer.patrolY = rand(100, H - 80); }
        else { farmer.x += pdx / pd * 90 * dt; farmer.y += pdy / pd * 90 * dt; }
      }
    }
    farmer.x = clamp(farmer.x, 28, W - 28); farmer.y = clamp(farmer.y, 56, H - 28);
    if (farmer.mode !== 'chase') spottedNow = false;

    // farmer traps: only once he has seen you (chase/search), from 15s in
    trapTimer -= dt;
    if (trapTimer <= 0 && (farmer.mode === 'chase' || farmer.mode === 'search') && elapsed > 15) { spawnTrap(); trapTimer = rand(10, 14); }
    for (var ti = traps.length - 1; ti >= 0; ti--) {
      var tr = traps[ti];
      if (!tr.armed) { tr.arm -= dt; if (tr.arm <= 0) tr.armed = true; }
      tr.life -= dt;
      if (tr.life <= 0) { traps.splice(ti, 1); continue; }
      if (tr.armed && player.z === 0 && snareTimer <= 0 && dist2(tr.x, tr.y, player.x, player.y) < tr.r * tr.r) {
        snareTimer = 0.9; snareHeld = 0; traps.splice(ti, 1);
        addFloater(player.x, player.y - 34, 'SNARED! DASH (when ready) to break free!', '#ff6b6b');
        Sfx.play('snare'); updateHUD();
      }
    }

    // knives
    knifeTimer -= dt;
    if (knifeTimer <= 0) { spawnKnifeEdge(); knifeTimer = Math.max(0.45, rand(1.4, 2.0) - level * 0.09); }
    for (var i = knives.length - 1; i >= 0; i--) {
      var k = knives[i];
      k.x += k.vx * dt; k.y += k.vy * dt; k.rot += k.vr * dt;
      if (k.x < -60 || k.x > W + 60 || k.y < -60 || k.y > H + 60) { knives.splice(i, 1); continue; }
      if (player.z <= 18 && dist2(k.x, k.y, player.x, player.y) < (k.r + player.r - 6) * (k.r + player.r - 6)) { hurtPlayer(k.x, k.y, 'KNIFE!'); knives.splice(i, 1); }
    }

    // ovens (more frequent in the kitchen)
    ovenTimer -= dt;
    if (ovenTimer <= 0) { spawnOven(); ovenTimer = Math.max(1.8, rand(3.6, 5.2) - level * 0.25 - (zone === 'kitchen' ? 0.8 : 0)); }
    for (var j = ovens.length - 1; j >= 0; j--) {
      var o = ovens[j];
      o.x += o.vx * dt; o.fire += dt * 6;
      if (o.x < -120 || o.x > W + 120) { ovens.splice(j, 1); continue; }
      if (player.z <= 18 && player.x + player.r - 6 > o.x - o.w / 2 && player.x - player.r + 6 < o.x + o.w / 2 &&
          player.y + player.r - 6 > o.y - o.h / 2 && player.y - player.r + 6 < o.y + o.h / 2) hurtPlayer(o.x, o.y, 'OVEN!');
    }

    // pickups
    pickupTimer -= dt;
    if (pickupTimer <= 0) { spawnPickup(); pickupTimer = rand(1.6, 2.8); }
    for (var p = pickups.length - 1; p >= 0; p--) {
      var pk = pickups[p]; pk.bob += dt * 3;
      if (dist2(pk.x, pk.y, player.x, player.y) < (pk.r + player.r) * (pk.r + player.r)) {
        // combo: each pickup within 4s of the last raises the streak (cap x3)
        combo = comboTimer > 0 ? combo + 1 : 1; comboTimer = 4;
        var mult = Math.min(3, combo);
        if (pk.kind === 'corn') { score += 10 * mult; cornCount++; addFloater(pk.x, pk.y - 20, '+' + (10 * mult) + ' 🌽' + (mult > 1 ? ' x' + mult : ''), '#ffd166'); }
        else if (pk.kind === 'wheat') { score += 25 * mult; cornCount++; addFloater(pk.x, pk.y - 20, '+' + (25 * mult) + ' 🌾' + (mult > 1 ? ' x' + mult : ''), '#ffe08a'); }
        else if (pk.kind === 'feather') {
          score += 30 * mult; cornCount++; boostTimer = 5;
          addFloater(pk.x, pk.y - 20, '+' + (30 * mult) + ' 🪶 SPEED!', '#7ee081');
          burst(pk.x, pk.y, '#ffd166', 14); Sfx.play('power');
        }
        else {
          score += 50 * mult; cornCount++;
          // Pumpkin +1 life now overflows to 5 (HUD shows up to 5 hearts),
          // so it is never a dead pickup at full health.
          if (lives < 5) { lives++; addFloater(pk.x, pk.y - 20, '+' + (50 * mult) + ' 🎃 +1 ❤', '#ff9e5e'); }
          else addFloater(pk.x, pk.y - 20, '+' + (50 * mult) + ' 🎃 MAX ❤', '#ff9e5e');
        }
        if (combo >= 2) Sfx.play('combo', combo); else if (pk.kind !== 'feather') Sfx.play('pickup');
        burst(pk.x, pk.y, '#ffd166', 10);
        pickups.splice(p, 1); updateHUD();
      }
    }
    hayTimer -= dt;
    if (hayTimer <= 0 && hays.length < 5) { spawnHay(); hayTimer = rand(9, 14); }

    for (var q = particles.length - 1; q >= 0; q--) {
      var pt = particles[q];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt;
      if (pt.life <= 0) particles.splice(q, 1);
    }
    // dash trail: fading afterimages while dashing
    if (dashTime > 0) trail.push({ x: player.x, y: player.y, life: 0.35 });
    for (var tr2 = trail.length - 1; tr2 >= 0; tr2--) {
      trail[tr2].life -= dt;
      if (trail[tr2].life <= 0) trail.splice(tr2, 1);
    }
    for (var f = floaters.length - 1; f >= 0; f--) {
      floaters[f].y -= 34 * dt; floaters[f].life -= dt * 0.9;
      if (floaters[f].life <= 0) floaters.splice(f, 1);
    }
    updateHUD();
  }

  function draw() {
    ctx.save();
    if (shake > 0) ctx.translate(rand(-shake, shake) * 0.5, rand(-shake, shake) * 0.5);
    Draw.background(ctx, W, H, zone, animT);
    for (var b = 0; b < bushes.length; b++) Draw.bush(ctx, bushes[b], animT);
    for (var i = 0; i < hays.length; i++) {
      var hb = hays[i];
      if (hb.kind === 'pot') Draw.pot(ctx, hb);
      else {
        ctx.fillStyle = '#e8c84a'; ctx.beginPath(); ctx.arc(hb.x, hb.y, hb.r, 0, 6.29); ctx.fill();
        ctx.strokeStyle = '#b8962e'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(hb.x, hb.y, hb.r - 7, 0, 6.29); ctx.stroke();
        ctx.beginPath(); ctx.arc(hb.x, hb.y, hb.r - 14, 0, 6.29); ctx.stroke();
      }
    }
    if (gateOpen) {
      Draw.gate(ctx, gate, animT);
      // Golden arrow on the gate's edge, pointing at the gate — the player
      // can see WHERE the open gate is without hunting for it.
      var ax = gateSide === 'left' ? 26 : W - 26;
      var adir = gateSide === 'left' ? -1 : 1;
      ctx.save();
      ctx.fillStyle = 'rgba(255,209,102,0.95)'; ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ax + adir * 20, gate.y);
      ctx.lineTo(ax - adir * 12, gate.y - 18);
      ctx.lineTo(ax - adir * 12, gate.y + 18);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd166'; ctx.font = 'bold 14px Verdana'; ctx.textAlign = 'center';
      ctx.strokeStyle = '#4a2c10'; ctx.lineWidth = 4;
      ctx.strokeText('GATE', ax, gate.y - 28); ctx.fillText('GATE', ax, gate.y - 28);
      ctx.restore();
    }
    for (var p = 0; p < pickups.length; p++) Draw.pickup(ctx, pickups[p]);
    for (var tp = 0; tp < traps.length; tp++) Draw.trap(ctx, traps[tp], animT);
    for (var o = 0; o < ovens.length; o++) Draw.oven(ctx, ovens[o]);
    for (var k = 0; k < knives.length; k++) Draw.knife(ctx, knives[k]);
    // dash trail under the characters
    for (var tr3 = 0; tr3 < trail.length; tr3++) {
      ctx.globalAlpha = Math.max(0, trail[tr3].life * 1.6);
      ctx.fillStyle = boostTimer > 0 ? '#ffd166' : '#ffe9a8';
      ctx.beginPath(); ctx.ellipse(trail[tr3].x, trail[tr3].y, 18, 12, 0, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
    var fAngle = Math.atan2(player.y - farmer.y, player.x - farmer.x);
    Draw.farmer(ctx, farmer.x, farmer.y, farmer.r, animT, farmer.mode, fAngle);
    Draw.turkey(ctx, player.x, player.y, player.z, player.r, player.leg, player.dir, animT, invincible > 0 && state === 'playing', player.squash || 1, boostTimer > 0);
    for (var q = 0; q < particles.length; q++) {
      var pt = particles[q];
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = 'bold 16px Verdana'; ctx.textAlign = 'center';
    for (var f = 0; f < floaters.length; f++) {
      var fl = floaters[f];
      ctx.globalAlpha = Math.max(0, fl.life);
      ctx.fillStyle = fl.color; ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;
    if (dashTime > 0) {
      ctx.strokeStyle = 'rgba(255,209,102,0.9)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(player.x - player.vx * 0.08, player.y - player.vy * 0.08); ctx.lineTo(player.x, player.y); ctx.stroke();
    }
    ctx.restore();
    if (flash > 0) { ctx.fillStyle = 'rgba(255,40,40,' + (flash * 0.7) + ')'; ctx.fillRect(0, 0, W, H); }
    if (bannerT > 0 && state === 'playing') {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(W / 2 - 290, 48, 580, 42);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.strokeRect(W / 2 - 290, 48, 580, 42);
      ctx.fillStyle = '#ffd166'; ctx.font = 'bold 20px Verdana'; ctx.textAlign = 'center';
      ctx.fillText(banner, W / 2, 77);
    }
    if (spottedNow && state === 'playing') {
      ctx.font = 'bold 30px Verdana'; ctx.textAlign = 'center';
      ctx.strokeStyle = '#4a0f08'; ctx.lineWidth = 6;
      ctx.strokeText('👁 SPOTTED! RUN!', W / 2, 132);
      ctx.fillStyle = '#ff3b30'; ctx.fillText('👁 SPOTTED! RUN!', W / 2, 132);
    }
    if (hiddenNow && state === 'playing') {
      ctx.font = 'bold 22px Verdana'; ctx.textAlign = 'center';
      ctx.strokeStyle = '#1e3a12'; ctx.lineWidth = 5;
      ctx.strokeText('🌿 HIDDEN — stay still, he is searching…', W / 2, 132);
      ctx.fillStyle = '#7ee081'; ctx.fillText('🌿 HIDDEN — stay still, he is searching…', W / 2, 132);
    } else if (hiddenT > 0 && state === 'playing') {
      ctx.font = 'bold 20px Verdana'; ctx.textAlign = 'center';
      ctx.strokeStyle = '#1e3a12'; ctx.lineWidth = 5;
      ctx.strokeText('🌿 HIDING… hold still!', W / 2, 132);
      ctx.fillStyle = '#c9f2c9'; ctx.fillText('🌿 HIDING… hold still!', W / 2, 132);
    }
    if (snareTimer > 0 && state === 'playing') {
      ctx.font = 'bold 24px Verdana'; ctx.textAlign = 'center';
      ctx.strokeStyle = '#4a0f08'; ctx.lineWidth = 6;
      ctx.strokeText('🪤 SNARED! Hold on, then SHIFT / CLICK to break free!', W / 2, 164);
      ctx.fillStyle = '#ff6b6b'; ctx.fillText('🪤 SNARED! Hold on, then SHIFT / CLICK to break free!', W / 2, 164);
    }
    if (boostTimer > 0 && state === 'playing') {
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(W / 2 - 230, 178, 460, 28);
      ctx.font = 'bold 17px Verdana'; ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd166';
      ctx.fillText('🪶 GOLDEN FEATHER — SPEED BOOST ' + Math.ceil(boostTimer) + 's!', W / 2, 198);
    }
  }

  function loop(t) {
    requestAnimationFrame(loop);
    var dt = Math.min(0.05, (t - lastTime) / 1000 || 0.016);
    lastTime = t;
    if (state === 'playing') update(dt);
    else if (state === 'title' || state === 'over' || state === 'escaped') animT += dt;
    draw();
  }
  requestAnimationFrame(loop);
  updateHUD();

  function canvasPos(e) {
    var rect = canvas.getBoundingClientRect();
    return { x: (e.clientX - rect.left) * (W / rect.width), y: (e.clientY - rect.top) * (H / rect.height) };
  }
  window.addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    keys[k] = true;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) e.preventDefault();
    if (k === ' ') doJump();
    if (k === 'shift') doDash();
    if (k === 'p' || k === 'escape') togglePause();
    if (k === 'm') { var on = Sfx.toggle(); el('soundBtn').textContent = on ? '🔊 Sound: On' : '🔇 Sound: Off'; }
    if (k === 'r' && (state === 'over' || state === 'escaped' || state === 'paused')) startGame();
    if (k === 'enter' && state === 'title') startGame();
  });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener('mousemove', function (e) { var p = canvasPos(e); mouse.x = p.x; mouse.y = p.y; mouse.active = true; });
  canvas.addEventListener('mousedown', function (e) { var p = canvasPos(e); mouse.x = p.x; mouse.y = p.y; mouse.active = true; doDash(); });
  el('startBtn').addEventListener('click', startGame);
  el('restartBtn').addEventListener('click', startGame);
  el('restartBtnEsc').addEventListener('click', startGame);
  el('restartBtn2').addEventListener('click', function () { if (state !== 'title') startGame(); });
  el('resumeBtn').addEventListener('click', togglePause);
  el('pauseBtn').addEventListener('click', togglePause);
  el('dashBtn').addEventListener('click', doDash);
  el('jumpBtn').addEventListener('click', doJump);
  el('soundBtn').addEventListener('click', function () { var on = Sfx.toggle(); this.textContent = on ? '🔊 Sound: On' : '🔇 Sound: Off'; });

  // demo / screenshot modes via URL (?demo=1, ?over=1, ?escaped=1)
  (function () {
    try {
      var q = new URLSearchParams(window.location.search);
      if (q.get('demo') === '1') {
        startGame();
        // tense mid-chase staging: farmer close behind, SPOTTED, combo x3, feather boost live
        player.x = 520; player.y = 340;
        farmer.x = 360; farmer.y = 280; farmer.mode = 'chase'; farmer.stun = 1.5; spottedNow = true;
        farmer.lastSeenX = 520; farmer.lastSeenY = 340;
        ovens.push({ x: 760, y: 180, vx: -80, w: 78, h: 62, fire: 1 });
        knives.push({ x: 700, y: 420, vx: -260, vy: -20, rot: 0.7, vr: 4, r: 16 });
        pickups.push({ x: 620, y: 300, kind: 'corn', bob: 0, r: 18 });
        pickups.push({ x: 640, y: 250, kind: 'feather', bob: 1, r: 18 });
        pickups.push({ x: 380, y: 430, kind: 'pumpkin', bob: 1, r: 18 });
        traps.push({ x: 700, y: 480, arm: 0, life: 7, armed: true, r: 26 });
        score = 1480; cornCount = 8; elapsed = 24; distance = 180; level = 2;
        combo = 3; comboTimer = 4; boostTimer = 4.5;
        showBanner('👁 SPOTTED! The farmer is right behind you — RUN!', 99);
        updateHUD();
      } else if (q.get('over') === '1') {
        startGame(); score = 1840; elapsed = 47; distance = 320; lives = 0; zone = 'kitchen'; updateHUD(); gameOver();
      } else if (q.get('escaped') === '1') {
        startGame(); score = 2340; elapsed = 78; distance = 410; zone = 'kitchen'; updateHUD(); escaped();
      }
    } catch (e) { /* URL params unavailable — ignore */ }
  })();

  // expose a tiny test hook (no network, no storage)
  window.TurkeyRunTest = {
    start: startGame, state: function () { return state; },
    player: player, farmer: farmer,
    setScore: function (v) { score = v; },
    getScore: function () { return score; },
    lives: function () { return lives; },
    combo: function () { return combo; },
    boost: function () { return boostTimer; },
    snare: function () { return snareTimer; },
    snareHeld: function () { return snareHeld; },
    hiddenT: function () { return hiddenT; },
    dashCooldown: function () { return dashCooldown; },
    gate: gate,
    gateSide: function () { return gateSide; },
    hays: function () { return hays; },
    setLives: function (v) { lives = v; },
    setElapsed: function (v) { elapsed = v; },
    setDashCooldown: function (v) { dashCooldown = v; },
    spawnHay: spawnHay,
    traps: function () { return traps; },
    pickups: function () { return pickups; },
    dash: doDash,
    // Full snapshot for headless playtesting: positions of every hazard,
    // pickup, trap and bush, plus timers. Read-only copy.
    getState: function () {
      return {
        state: state, score: Math.floor(score), lives: lives,
        elapsed: elapsed, level: 1 + Math.floor(elapsed / 20),
        zone: elapsed >= 40 ? 'kitchen' : 'farmyard',
        gateOpen: gateOpen, gateSide: gateSide, combo: combo, boostTimer: boostTimer,
        snareTimer: snareTimer, snareHeld: snareHeld, hiddenT: hiddenT, dashCooldown: dashCooldown,
        player: { x: player.x, y: player.y, z: player.z },
        farmer: { x: farmer.x, y: farmer.y, mode: farmer.mode },
        knives: knives.map(function (k) { return { x: k.x, y: k.y, vx: k.vx, vy: k.vy }; }),
        ovens: ovens.map(function (o) { return { x: o.x, y: o.y, vx: o.vx, w: o.w, h: o.h }; }),
        pickups: pickups.map(function (p) { return { x: p.x, y: p.y, kind: p.kind }; }),
        traps: traps.map(function (t) { return { x: t.x, y: t.y, armed: t.armed }; }),
        bushes: bushes.map(function (b) { return { x: b.x, y: b.y, r: b.r }; }),
        hays: hays.map(function (hb) { return { x: hb.x, y: hb.y, r: hb.r, kind: hb.kind }; }),
        gate: { x: gate.x, y: gate.y, side: gate.side },
        hidden: hiddenNow, spotted: spottedNow,
        lastHit: lastHit, hitCount: hitCount
      };
    }
  };
})();
