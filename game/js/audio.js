/* Turkey Run — audio. WebAudio only, no audio files. */
(function () {
  var audioCtx = null;
  var soundOn = true;
  function beep(freq, dur, type, vol) {
    if (!soundOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.08, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + dur);
    } catch (e) { /* audio unavailable — game continues silently */ }
  }
  function slide(freqA, freqB, dur, type, vol) {
    if (!soundOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freqA, audioCtx.currentTime);
      o.frequency.exponentialRampToValueAtTime(freqB, audioCtx.currentTime + dur);
      g.gain.setValueAtTime(vol || 0.08, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + dur);
    } catch (e) { /* audio unavailable — game continues silently */ }
  }
  window.TurkeySfx = {
    isOn: function () { return soundOn; },
    toggle: function () { soundOn = !soundOn; return soundOn; },
    beep: beep,
    play: function (name, n) {
      if (name === 'pickup') { beep(660, 0.09, 'sine', 0.09); setTimeout(function () { beep(880, 0.1, 'sine', 0.09); }, 70); }
      else if (name === 'hit') { beep(160, 0.25, 'sawtooth', 0.12); }
      else if (name === 'dash') { beep(440, 0.12, 'triangle', 0.07); }
      else if (name === 'jump') { beep(300, 0.12, 'sine', 0.06); setTimeout(function () { beep(520, 0.1, 'sine', 0.06); }, 60); }
      else if (name === 'spotted') { beep(220, 0.15, 'square', 0.08); setTimeout(function () { beep(220, 0.15, 'square', 0.08); }, 160); }
      else if (name === 'level') { beep(523, 0.1, 'sine', 0.09); setTimeout(function () { beep(784, 0.14, 'sine', 0.09); }, 90); }
      else if (name === 'escape') { beep(523, 0.12, 'sine', 0.09); setTimeout(function () { beep(659, 0.12, 'sine', 0.09); }, 110); setTimeout(function () { beep(784, 0.2, 'sine', 0.09); }, 220); }
      else if (name === 'power') { slide(300, 1200, 0.22, 'triangle', 0.1); setTimeout(function () { beep(1046, 0.14, 'sine', 0.09); }, 160); }
      else if (name === 'combo') { var f = 620 + (n || 1) * 90; beep(f, 0.08, 'sine', 0.09); setTimeout(function () { beep(f + 180, 0.1, 'sine', 0.09); }, 60); }
      else if (name === 'trap') { beep(180, 0.12, 'square', 0.08); setTimeout(function () { beep(140, 0.12, 'square', 0.08); }, 120); }
      else if (name === 'snare') { slide(500, 120, 0.3, 'sawtooth', 0.11); }
      else if (name === 'over') { beep(392, 0.2, 'triangle', 0.1); setTimeout(function () { beep(262, 0.35, 'triangle', 0.1); }, 180); }
    }
  };
})();
