/* Turkey Run — all drawing. Canvas only, no images, no external assets. */
(function () {
  function drawBackground(ctx, W, H, zone, animT) {
    if (zone === 'kitchen') {
      // warm checkerboard tile floor, high contrast so characters pop
      ctx.fillStyle = '#e8c98a'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#c98f4e';
      for (var ty = 0; ty < H; ty += 60) for (var tx = 0; tx < W; tx += 60) {
        if (((tx + ty) / 60) % 2 === 0) ctx.fillRect(tx, ty, 60, 60);
      }
      ctx.strokeStyle = 'rgba(122,74,33,0.55)'; ctx.lineWidth = 2;
      for (var gx = 0; gx <= W; gx += 60) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
      for (var gy = 0; gy <= H; gy += 60) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
      // kitchen counter along the top, with pots and a hanging pan
      ctx.fillStyle = '#7a3b1e'; ctx.fillRect(0, 0, W, 52);
      ctx.fillStyle = '#a8542a'; ctx.fillRect(0, 48, W, 8);
      ctx.fillStyle = '#3a3a42';
      ctx.beginPath(); ctx.arc(700, 26, 22, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(790, 26, 18, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#dfe6ee';
      ctx.beginPath(); ctx.arc(880, 30, 20, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#333'; ctx.beginPath(); ctx.arc(880, 30, 20, 0, 6.29); ctx.stroke();
      ctx.fillStyle = '#fff3d6'; ctx.font = 'bold 16px Verdana'; ctx.textAlign = 'left';
      ctx.fillText('KITCHEN — the ovens are closer here. Find the back door!', 16, 32);
      // rug in the middle, gives the floor a focal point
      ctx.fillStyle = '#b3402e'; ctx.beginPath(); ctx.ellipse(W / 2, H - 90, 190, 34, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(W / 2, H - 90, 170, 26, 0, 0, 6.29); ctx.stroke();
      return;
    }
    // FARMYARD: warm autumn sky band, distant hills (parallax), green field
    var sky = ctx.createLinearGradient(0, 0, 0, 120);
    sky.addColorStop(0, '#ffd98a'); sky.addColorStop(1, '#ffb35c');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 120);
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(850, 52, 34, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,179,92,0.8)'; ctx.beginPath(); ctx.arc(850, 52, 44, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#a8642e';
    ctx.beginPath(); ctx.moveTo(0, 120);
    ctx.quadraticCurveTo(240 + Math.sin(animT * 0.1) * 8, 74, 480, 120);
    ctx.quadraticCurveTo(720 - Math.sin(animT * 0.1) * 8, 88, W, 120);
    ctx.lineTo(W, 150); ctx.lineTo(0, 150); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6db33f'; ctx.fillRect(0, 118, W, H - 118);
    // dirt path across the field (parallax: drifts slowly with time)
    ctx.fillStyle = '#d9b380';
    ctx.beginPath(); ctx.ellipse(300, 470, 190, 44, 0.15, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(760, 180, 200, 48, -0.12, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(540, 330, 100, 30, 0, 0, 6.29); ctx.fill();
    // grass tufts — darker, so the turkey (brown) and farmer (red) stand out
    ctx.strokeStyle = '#4a8a2e'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (var i = 0; i < 34; i++) {
      var gx2 = (i * 173) % W, gy2 = 150 + (i * 97) % (H - 170);
      ctx.beginPath(); ctx.moveTo(gx2, gy2); ctx.lineTo(gx2 - 4, gy2 - 11); ctx.moveTo(gx2 + 5, gy2); ctx.lineTo(gx2 + 9, gy2 - 12); ctx.stroke();
    }
    // big red barn, top-left — the farm reads instantly at small size
    ctx.fillStyle = '#b3402e'; ctx.fillRect(18, 130, 130, 84);
    ctx.fillStyle = '#7a2a1e'; ctx.beginPath(); ctx.moveTo(10, 132); ctx.lineTo(83, 96); ctx.lineTo(156, 132); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3d6'; ctx.fillRect(62, 168, 42, 46);
    ctx.strokeStyle = '#7a2a1e'; ctx.lineWidth = 3; ctx.strokeRect(62, 168, 42, 46);
    ctx.beginPath(); ctx.moveTo(62, 168); ctx.lineTo(104, 214); ctx.moveTo(104, 168); ctx.lineTo(62, 214); ctx.stroke();
    ctx.fillStyle = '#fff3d6'; ctx.font = 'bold 16px Verdana'; ctx.textAlign = 'left'; ctx.fillText('BARN', 56, 152);
    // fence along the bottom
    ctx.fillStyle = '#8a5a2b';
    for (var fx = 20; fx < W; fx += 70) ctx.fillRect(fx, H - 30, 10, 30);
    ctx.fillRect(0, H - 26, W, 8); ctx.fillRect(0, H - 14, W, 6);
    // drifting autumn leaves
    for (var l = 0; l < 8; l++) {
      var lx = ((l * 173 + animT * 22) % (W + 40)) - 20, ly = 150 + l * 52 + Math.sin(animT + l * 1.7) * 10;
      ctx.fillStyle = l % 2 ? 'rgba(230,120,40,0.85)' : 'rgba(200,60,40,0.8)';
      ctx.beginPath(); ctx.ellipse(lx, ly, 7, 4, 0.6, 0, 6.29); ctx.fill();
    }
  }

  // squash: 1 = normal, >1 = stretched (rising), <1 = squashed (landing).
  // boost: true = golden-feather speed boost, turkey glows gold.
  function drawTurkey(ctx, x, y, z, r, leg, dir, animT, blink, squash, boost) {
    var sq = squash || 1;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(x, y + r + 12 - z * 0.15, r * (1 - z / 300) * 1.1, 7, 0, 0, 6.29); ctx.fill();
    ctx.save(); ctx.translate(x, y - z);
    ctx.scale(2 - sq > 1.25 ? 1.25 : 2 - sq, sq > 1.25 ? 1.25 : sq);
    if (blink && Math.floor(animT * 12) % 2 === 0) ctx.globalAlpha = 0.45;
    if (boost) {
      ctx.strokeStyle = 'rgba(255,209,102,0.9)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.55, 0, 6.29); ctx.stroke();
    }
    // tail fan — big, high-contrast, reads as "turkey" at a glance
    var cols = ['#e07b39', '#d94f30', '#f2a541', '#c94f2e', '#e88a3a'];
    for (var i = -2; i <= 2; i++) {
      ctx.save(); ctx.rotate(i * 0.46);
      ctx.fillStyle = cols[i + 2];
      ctx.beginPath(); ctx.ellipse(-r * 1.05, -2, r * 1.1, r * 0.5, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#7a2a1e'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }
    // running legs + flapping wing
    ctx.strokeStyle = '#e8a33d'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    var s1 = Math.sin(leg) * 7, s2 = Math.sin(leg + 3.14) * 7;
    ctx.beginPath(); ctx.moveTo(-6, r * 0.7); ctx.lineTo(-6 + s1, r + 10); ctx.moveTo(6, r * 0.7); ctx.lineTo(6 + s2, r + 10); ctx.stroke();
    // body with dark outline so it pops off the green field
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.15, r * 0.95, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#4a2c10'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#a06a35';
    ctx.beginPath(); ctx.ellipse(4, 2, r * 0.75, r * 0.6, 0, 0, 6.29); ctx.fill();
    // wing, flaps with the run cycle
    var flap = Math.sin(leg) * 6;
    ctx.fillStyle = '#6e451f';
    ctx.beginPath(); ctx.ellipse(-4, -2 + flap * 0.4, r * 0.6, r * 0.42, -0.4 + flap * 0.02, 0, 6.29); ctx.fill();
    // head, beak, wattle, eye
    ctx.fillStyle = '#c98a4b';
    ctx.beginPath(); ctx.arc(r * 0.8, -r * 0.8, r * 0.55, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#4a2c10'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#f2a541';
    ctx.beginPath(); ctx.moveTo(r * 1.1, -r * 0.85); ctx.lineTo(r * 1.6, -r * 0.62); ctx.lineTo(r * 1.1, -r * 0.45); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d94f30';
    ctx.beginPath(); ctx.ellipse(r, -r * 0.4, 4.5, 8, 0.3, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(r * 0.9, -r * 0.95, 4, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(r * 0.92, -r * 0.97, 1.4, 0, 6.29); ctx.fill();
    ctx.restore();
  }

  // angle: direction the farmer faces (for the vision cone), radians.
  function drawFarmer(ctx, x, y, r, animT, farmerState, angle) {
    ctx.save(); ctx.translate(x, y);
    var bob = Math.sin(animT * 10) * 2;
    var a = (angle === undefined ? 0 : angle);
    if (farmerState === 'chase') {
      ctx.fillStyle = 'rgba(255,60,60,0.16)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 170, a - 0.55, a + 0.55); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,60,60,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 170, a - 0.55, a + 0.55); ctx.closePath(); ctx.stroke();
    }
    // ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(0, r + 12, r * 1.05, 7, 0, 0, 6.29); ctx.fill();
    // legs, body (red plaid), overalls, arms reaching
    ctx.strokeStyle = '#2e4a7a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-8, 8); ctx.lineTo(-11, r + 7 + bob); ctx.moveTo(8, 8); ctx.lineTo(11, r + 7 - bob); ctx.stroke();
    ctx.fillStyle = '#c0392b'; ctx.fillRect(-r, -12 + bob, r * 2, 28);
    ctx.strokeStyle = '#4a0f08'; ctx.lineWidth = 3; ctx.strokeRect(-r, -12 + bob, r * 2, 28);
    ctx.strokeStyle = '#7a1f14'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-r, -2 + bob); ctx.lineTo(r, -2 + bob); ctx.moveTo(-r, 6 + bob); ctx.lineTo(r, 6 + bob); ctx.stroke();
    ctx.fillStyle = '#2e4a7a'; ctx.fillRect(-r + 4, 2 + bob, r * 2 - 8, 15);
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 7;
    var reach = Math.sin(animT * 8) * 5;
    ctx.beginPath(); ctx.moveTo(-r + 2, -6 + bob); ctx.lineTo(-r - 16, -2 + bob + reach); ctx.moveTo(r - 2, -6 + bob); ctx.lineTo(r + 16, -2 + bob - reach); ctx.stroke();
    // head, straw hat, angry brows, moustache
    ctx.fillStyle = '#f2c89b'; ctx.beginPath(); ctx.arc(0, -r - 2 + bob, r * 0.58, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#4a2c10'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#e8c84a';
    ctx.beginPath(); ctx.ellipse(0, -r - 13 + bob, r * 1.15, 8, 0, 0, 6.29); ctx.fill();
    ctx.fillRect(-r * 0.6, -r - 32 + bob, r * 1.2, 20);
    ctx.strokeStyle = '#222'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-11, -r - 8 + bob); ctx.lineTo(-3, -r - 4 + bob); ctx.moveTo(11, -r - 8 + bob); ctx.lineTo(3, -r - 4 + bob); ctx.stroke();
    ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-10, -r + 3 + bob, 20, 5);
    if (farmerState === 'search') {
      ctx.fillStyle = '#ffd166'; ctx.font = 'bold 24px Verdana'; ctx.textAlign = 'center';
      ctx.strokeStyle = '#4a2c10'; ctx.lineWidth = 4;
      ctx.strokeText('?', 0, -r - 46 + bob); ctx.fillText('?', 0, -r - 46 + bob);
    }
    if (farmerState === 'chase') {
      ctx.fillStyle = '#ff3b30'; ctx.font = 'bold 15px Verdana'; ctx.textAlign = 'center';
      ctx.fillText('!', 0, -r - 44 + bob);
    }
    ctx.restore();
  }

  function drawOven(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(0, o.h / 2 + 8, o.w / 2, 6, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#3a3a42'; ctx.fillRect(-o.w / 2, -o.h / 2, o.w, o.h);
    ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.strokeRect(-o.w / 2, -o.h / 2, o.w, o.h);
    ctx.fillStyle = '#22222a'; ctx.fillRect(-o.w / 2, -o.h / 2, o.w, 14);
    var glow = 0.6 + Math.sin(o.fire) * 0.3;
    ctx.fillStyle = 'rgba(255,' + Math.floor(120 + glow * 80) + ',30,' + glow + ')';
    ctx.fillRect(-o.w / 2 + 10, -6, o.w - 20, 28);
    ctx.strokeStyle = '#222'; ctx.lineWidth = 3; ctx.strokeRect(-o.w / 2 + 10, -6, o.w - 20, 28);
    ctx.fillStyle = '#ff6b2e';
    ctx.beginPath(); ctx.moveTo(-16, 14); ctx.quadraticCurveTo(-8, -4, 0, 14); ctx.quadraticCurveTo(8, -4, 16, 14); ctx.fill();
    // wheels, so it reads as rolling
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(-o.w / 2 + 12, o.h / 2 + 4, 7, 0, 6.29); ctx.arc(o.w / 2 - 12, o.h / 2 + 4, 7, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ff8c42'; ctx.font = 'bold 13px Verdana'; ctx.textAlign = 'center';
    ctx.strokeStyle = '#4a0f08'; ctx.lineWidth = 3;
    ctx.strokeText('HOT!', 0, -o.h / 2 - 8); ctx.fillText('HOT!', 0, -o.h / 2 - 8);
    ctx.restore();
  }

  function drawKnife(ctx, k) {
    ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.rot);
    // motion glint
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-38, 0); ctx.stroke();
    ctx.fillStyle = '#dfe6ee';
    ctx.beginPath(); ctx.moveTo(-24, -6); ctx.lineTo(10, -8); ctx.lineTo(28, 0); ctx.lineTo(10, 8); ctx.lineTo(-24, 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5a6a7a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-20, -4); ctx.lineTo(6, -6); ctx.lineTo(6, -2); ctx.lineTo(-20, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a4a21'; ctx.fillRect(-38, -7, 15, 14);
    ctx.strokeStyle = '#4a2c10'; ctx.lineWidth = 2; ctx.strokeRect(-38, -7, 15, 14);
    ctx.restore();
  }

  function drawPickup(ctx, p) {
    ctx.save(); ctx.translate(p.x, p.y + Math.sin(p.bob) * 3);
    // soft glow ring so pickups read at small size
    ctx.strokeStyle = 'rgba(255,209,102,0.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 21, 0, 6.29); ctx.stroke();
    if (p.kind === 'corn') {
      ctx.fillStyle = '#2e7d32'; ctx.beginPath(); ctx.ellipse(-8, 4, 6, 12, 0.5, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.ellipse(0, 0, 11, 16, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#e8a800';
      for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) { ctx.beginPath(); ctx.arc(i * 5, j * 7, 1.8, 0, 6.29); ctx.fill(); }
    } else if (p.kind === 'wheat') {
      ctx.strokeStyle = '#8a5a1a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(0, -12); ctx.stroke();
      ctx.fillStyle = '#f2c14e';
      for (var k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse(-8 + (k % 2) * 16, -10 + k * 5, 7, 4, (k % 2 ? -0.6 : 0.6), 0, 6.29); ctx.fill(); ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 1; ctx.stroke(); }
    } else if (p.kind === 'feather') {
      // golden feather — speed boost pickup
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.ellipse(0, 0, 8, 18, 0.5, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(-6, 14); ctx.stroke();
      ctx.fillStyle = '#ff9e2e'; ctx.font = 'bold 12px Verdana'; ctx.textAlign = 'center';
      ctx.fillText('⚡', 0, -22);
    } else {
      ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.arc(0, 0, 16, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#8a3a00'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(-5, 0, 9, -1.2, 1.2); ctx.arc(5, 0, 9, 1.9, 4.3); ctx.stroke();
      ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(3, -21); ctx.stroke();
    }
    ctx.restore();
  }

  function drawBush(ctx, b, animT) {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(b.x, b.y + 20, b.r, 8, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#2e5a1e';
    ctx.beginPath(); ctx.arc(b.x - 16, b.y + 4, 24, 0, 6.29); ctx.arc(b.x + 16, b.y + 4, 24, 0, 6.29); ctx.arc(b.x, b.y - 12, 26, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#57a83e';
    ctx.beginPath(); ctx.arc(b.x - 9, b.y - 7, 15, 0, 6.29); ctx.arc(b.x + 11, b.y - 2, 13, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#7ee081';
    ctx.beginPath(); ctx.arc(b.x - 2, b.y - 12, 7, 0, 6.29); ctx.arc(b.x + 14, b.y - 8, 6, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Verdana'; ctx.textAlign = 'center';
    ctx.strokeStyle = '#1e3a12'; ctx.lineWidth = 3;
    ctx.strokeText('HIDE', b.x, b.y + 30); ctx.fillText('HIDE', b.x, b.y + 30);
  }

  function drawGate(ctx, gate, animT) {
    var pulse = 0.7 + Math.sin(animT * 5) * 0.3;
    ctx.fillStyle = 'rgba(255,209,102,' + pulse + ')';
    ctx.fillRect(gate.x, gate.y - gate.h / 2, gate.w, gate.h);
    ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 3; ctx.strokeRect(gate.x, gate.y - gate.h / 2, gate.w, gate.h);
    ctx.fillStyle = '#7a4a21'; ctx.fillRect(gate.x + 4, gate.y - gate.h / 2, 4, gate.h);
    ctx.fillStyle = '#3d2a12'; ctx.font = 'bold 14px Verdana'; ctx.textAlign = 'center';
    ctx.save(); ctx.translate(gate.x + gate.w / 2, gate.y); ctx.rotate(-Math.PI / 2);
    ctx.fillText(gate.side === 'left' ? '← ESCAPE' : 'ESCAPE →', 0, 5); ctx.restore();
  }

  // Kitchen obstacle: a cracked pot on a stool. Same size/collision as a
  // hay bale, but it belongs in a kitchen — no hay after 40 seconds.
  function drawPot(ctx, hb) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(hb.x, hb.y + hb.r * 0.7, hb.r, 8, 0, 0, 6.29); ctx.fill();
    // stool legs + seat
    ctx.fillStyle = '#6e451f';
    ctx.fillRect(hb.x - hb.r * 0.7, hb.y + 4, 6, hb.r * 0.6);
    ctx.fillRect(hb.x + hb.r * 0.7 - 6, hb.y + 4, 6, hb.r * 0.6);
    ctx.fillRect(hb.x - hb.r * 0.8, hb.y - 2, hb.r * 1.6, 8);
    // cracked pot body
    ctx.fillStyle = '#4a4a52';
    ctx.beginPath(); ctx.ellipse(hb.x, hb.y - hb.r * 0.35, hb.r * 0.75, hb.r * 0.55, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#22222a'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#dfe6ee';
    ctx.beginPath(); ctx.ellipse(hb.x, hb.y - hb.r * 0.8, hb.r * 0.8, 8, 0, 0, 6.29); ctx.fill();
    // crack
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(hb.x - 6, hb.y - hb.r * 0.9); ctx.lineTo(hb.x + 2, hb.y - hb.r * 0.5); ctx.lineTo(hb.x - 3, hb.y - hb.r * 0.2); ctx.stroke();
  }

  // Farmer's snare trap: telegraphed ring, then armed. Fair: visible, slow to arm, dash breaks free.
  function drawTrap(ctx, t, animT) {
    ctx.save(); ctx.translate(t.x, t.y);
    var pulse = t.armed ? (0.55 + Math.sin(animT * 8) * 0.25) : (0.35 + Math.sin(animT * 4) * 0.15);
    ctx.strokeStyle = 'rgba(255,59,48,' + pulse + ')'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, 6.29); ctx.stroke();
    ctx.fillStyle = t.armed ? '#ff3b30' : '#c9a86a';
    for (var i = 0; i < 4; i++) {
      var a = i * 1.5708 + 0.4;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 24); ctx.lineTo(Math.cos(a + 0.3) * 16, Math.sin(a + 0.3) * 16);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Verdana'; ctx.textAlign = 'center';
    ctx.fillText(t.armed ? 'TRAP!' : '…', 0, 36);
    ctx.restore();
  }

  window.TurkeyDraw = {
    background: drawBackground, turkey: drawTurkey, farmer: drawFarmer,
    oven: drawOven, knife: drawKnife, pickup: drawPickup, bush: drawBush, gate: drawGate, trap: drawTrap, pot: drawPot
  };
})();
