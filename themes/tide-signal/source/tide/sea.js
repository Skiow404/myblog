// Both water surfaces share a clock. Cache the sky and mask each wave field once per frame.
(window.tideMount || ((_, start) => start(new AbortController().signal)))('sea', signal => {
  'use strict';
  const root = document.documentElement;
  const zone = document.querySelector('.sky');
  const plane = zone.querySelector('.plane');
  const canvas = zone.querySelector('.swell');
  const sea = document.querySelector('.sea');
  const wake = document.createElement('canvas');
  const sky = canvas.getContext('2d');
  const ink = sea.getContext('2d',{willReadFrequently:true}), shoal = wake.getContext('2d',{willReadFrequently:true});
  if (!sky || !ink || !shoal) return;
  const isDay = () => root.dataset.tide === 'day';
  let crestStart = -1e5, impact = 800;
  let width, center, hull, narrow, backdrop;
  const baseline = 150;

  // Desktop and mobile share a 1000 × 425 coordinate system.
  function daySky(ctx, w, h, compact) {
    ctx.save();
    ctx.setTransform(w / 1000, 0, 0, h / 425, 0, 0);
    const wash = ctx.createLinearGradient(0, 0, 0, 425);
    wash.addColorStop(0, '#d5edf7');
    wash.addColorStop(0.38, '#e6f6f7');
    wash.addColorStop(0.72, '#fff6e1');
    wash.addColorStop(1, '#f7fbfa');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 1000, 425);
    function mist(x, y, rx, ry, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(rx, ry);
      const a = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      a.addColorStop(0, color);
      a.addColorStop(1, color.slice(0, 7) + '00');
      ctx.fillStyle = a;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    mist(865, 67, 555, 235, '#78c8e9aa');
    mist(513, 0, 430, 370, '#ffffff9a');
    const west = ctx.createLinearGradient(0, 0, 1000, 0);
    west.addColorStop(0, '#f7fbfaf5');
    west.addColorStop(0.36, '#f7fbfaab');
    west.addColorStop(0.74, '#f7fbfa00');
    ctx.fillStyle = west;
    ctx.fillRect(0, 0, 1000, 425);
    const x = compact ? 406 : 883, y = compact ? 326 : 219;
    const aspect = 1000 * h / (425 * w), rad = compact ? 23 : 40;
    mist(x, y, 246, 103, '#ffe0a0d6');
    mist(x, y, rad * aspect * 2, rad * 2, '#fff9deeb');
    ctx.beginPath();
    ctx.ellipse(x, y, rad * aspect, rad, 0, 0, Math.PI * 2);
    const sunlight = ctx.createLinearGradient(0, y - rad, 0, y + rad);
    sunlight.addColorStop(0, '#fffdf1');
    sunlight.addColorStop(1, '#ffd38a');
    ctx.fillStyle = sunlight;
    ctx.fill();
    let n = 721;
    const uniform = () => {
      n = n * 16807 % 2147483647;
      return n / 2147483647;
    };
    for (let i = 0; i < 43; i++) {
      const a = 550 + uniform() * 490, b = y - 70 + uniform() * 110;
      mist(a, b, uniform() * 122 + 24, uniform() * 3 + 0.7, '#ffffffb8');
    }
    for (let i = 0; i < 89; i++) {
      const x1 = 440 + uniform() * 565, y1 = 63 + uniform() * 240;
      ctx.fillStyle = '#ffffffc9';
      ctx.beginPath();
      ctx.arc(x1, y1, uniform() * 1.52 + 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let seed = 163;

  function rand() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }
  const {sin, cos, PI, exp, pow} = Math;

  function background(w, h, m) {
    const bg = document.createElement('canvas');
    bg.width = w;
    bg.height = h;
    const ctx = bg.getContext('2d',{willReadFrequently:true});
    ctx.scale(w / 1000, h / 425);
    seed = 67;
    function fill(g, stops) {
      for (const a of stops)
        g.addColorStop(...a);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1000, 425);
    }
    function glow(x, y, r, col) {
      fill(ctx.createRadialGradient(x, y, 0, x, y, r), [
        [
          0,
          col
        ],
        [
          1,
          col.slice(0, 7) + '00'
        ]
      ]);
    }
    function dot(x, y, r, col) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, PI * 2);
      ctx.fill();
    }
    if (isDay())
      daySky(ctx, w, h, m);
    else {
      fill(ctx.createLinearGradient(0, 0, 0, 425), [
        [
          0,
          '#04101d'
        ],
        [
          0.6,
          '#072131'
        ],
        [
          1,
          '#06131d'
        ]
      ]);
      if (m) {
        glow(826, 289, 312, '#008d9955');
        glow(834, 310, 152, '#51efd13d');
        glow(265, 364, 192, '#00829936');
        for (let i = 0; i < 166; i++) {
          const x = rand() * 1050, y = rand() * 330;
          if (x < 655 && y > 70 && y < 236)
            continue;
          ctx.beginPath();
          const r = 0.3 + rand() * 0.7;
          ctx.ellipse(x, y, r * 2.3, r, 0, 0, PI * 2);
          ctx.fillStyle = 'rgba(178,237,255,' + rand() * 0.57 + ')';
          ctx.fill();
        }
      } else {
        glow(777, 267, 330, '#008d996e');
        glow(877, 279, 205, '#51efd135');
        for (let i = 0; i < 380; i++) {
          const x = rand() * 1050, y = rand() * 330;
          if (x < 530 && y > 72 && y < 308)
            continue;
          dot(x, y, 0.25 + rand() * 0.85, 'rgba(178,237,255,' + rand() * 0.62 + ')');
        }
      }
    }
    ctx.beginPath();
    if (m) {
      ctx.setTransform(w / 390, 0, 0, h / 425, 0, 0);
      ctx.moveTo(-5, 271);
      ctx.bezierCurveTo(67, 319, 166, 315, 219, 279);
      ctx.bezierCurveTo(277, 238, 182, 249, 209, 277);
      ctx.bezierCurveTo(230, 302, 267, 272, 292, 249);
      ctx.setLineDash([
        3.4,
        4.4
      ]);
      ctx.lineWidth = 0.9;
    } else {
      ctx.moveTo(421, 291);
      ctx.bezierCurveTo(611, 318, 693, 205, 622, 212);
      ctx.bezierCurveTo(546, 219, 624, 310, 750, 173);
      ctx.setLineDash([
        5,
        5
      ]);
      ctx.lineWidth = 1.15;
    }
    ctx.strokeStyle = isDay() ? '#117377ad' : '#94efdf88';
    ctx.stroke();
    return bg;
  }
  const tideMask = document.createElement('canvas'), silhouette = tideMask.getContext('2d', { willReadFrequently: true });

  function waves(out, t, m, dx, dy) {
    const c = silhouette;
    if (tideMask.width !== out.canvas.width || tideMask.height !== out.canvas.height) {
      tideMask.width = out.canvas.width;
      tideMask.height = out.canvas.height;
    }
    c.setTransform(out.getTransform());
    c.clearRect(0, 0, 1000, 425);
    const passage = Math.max(0, Math.min(1, (performance.now() - crestStart) / 850));
    const gust = reduce.matches ? 0 : sin(passage * PI);
    const ox = 249;
    const light = c.createLinearGradient(0, 0, 985, 0);
    const bright = isDay();
    if (m) {
      light.addColorStop(0, bright ? '#308aa5' : '#51b9dd');
      light.addColorStop(0.26, bright ? '#149895' : '#3dd7c4');
      light.addColorStop(0.52, bright ? '#218d9a' : '#209dac');
      light.addColorStop(0.82, bright ? '#008c7e' : '#a9ffe2');
      light.addColorStop(1, bright ? '#167fa9' : '#51ccef');
    } else {
      light.addColorStop(0, '#00889700');
      light.addColorStop(0.31, bright ? '#70afbf32' : '#00788e2f');
      light.addColorStop(0.67, bright ? '#11989a' : '#37e1ce');
      light.addColorStop(0.84, bright ? '#008c7e' : '#a9ffe2');
      light.addColorStop(1, bright ? '#167fa9' : '#51ccef');
      light.addColorStop(0.505, bright ? '#139aa50b' : '#188c9810');
    }
    c.strokeStyle = c.fillStyle = '#fff';
    c.lineWidth = m ? 1 : 0.78;
    const shapes = [], swells = [];
    for (let x = -12; x <= 1018; x += 5) {
      shapes.push(exp(-pow((x + dx * 40 - (m ? 783 : 846)) / (m ? 214 : 230), 2)));
      swells.push(gust ? gust * (m ? 35 : 62) * exp(-pow((x - (impact + (passage - 0.45) * 600)) / 174, 2)) : 0);
    }
    const rows = m ? 46 : 72;
    for (let i = 0; i <= rows; i++) {
      const z = i / rows;
      const phase = m ? z * 4.6 + t * 0.77 : z * 5 + t * 0.59;
      const y0 = m ? 333 + 81 * z + 31 * z * z + 4 * sin(z * 12 + t) : ox + 218 * z * z + 5 * sin(z * 12 + t);
      const pts = [];
      const first = bright && i === 0 ? new Path2D() : null;
      c.beginPath();
      for (let x = -12, j = 0; x <= 1018; x += 5, j++) {
        const u = x + dx * 40;
        const shape = shapes[j];
        // A low, full-width swell on mobile leaves the introduction clear.
        // On wide screens the crest follows the paper plane to the right.
        let y = y0 - swells[j] * (1 - z);
        if (m) {
          y -= shape * (31 + 8 * dy + 15 * sin(u * 0.012 + t * 0.72 - z * 6)) * (1 - z);
          y += 15 * sin(u * 0.007 - 1 + phase) + 7 * cos(0.014 * u - z * 4 - t * 0.57)
            + 3 * sin(0.021 * u + t * 0.45 + z * 5);
        } else {
          y += (1 - shape) * 75 * (1 - z);
          y += shape * ((52 + dy * 16) * sin(u * 0.0093 + phase + 1.2)
            + 23 * cos(u * 0.016 - t * 0.36 + z * 4.4));
          y += 19 * sin(0.013 * u - z * 6 - t * 0.4) + 6 * cos(0.022 * u + z * 8 + t * 0.2);
        }
        if (first)
          first.lineTo(x, y);
        c.lineTo(x, y);
        if (i % 2 === 0 && (m ? j % 4 === 0 : x % 10 === 8 && x > 315))
          pts.push(x, y);
      }
      if (bright && i === 0) {
        const under = c.createLinearGradient(0, 0, 1000, 0);
        under.addColorStop(0, '#1aa7b400');
        under.addColorStop(0.47, '#1aa7b403');
        under.addColorStop(0.64, '#7ddace66');
        under.addColorStop(1, '#41aece73');
        first.lineTo(1020, 425);
        first.lineTo(-12, 425);
        out.fillStyle = under;
        out.fill(first);
      }
      c.globalAlpha = (0.21 + 0.31 * pow((sin(z * 15 + t) + 1) / 2, 3)) * (1 - z * 0.59);
      c.stroke();
      c.globalAlpha = 0.86 * (1 - z * 0.35);
      for (let j = 0; j < pts.length; j += 2) {
        const x = pts[j], y = pts[j + 1];
        const r = 1.15 + (0.5 + 0.5 * cos(i * 0.81 + x * 0.031 - t * 1.3)) ** 9 * 1.4;
        c.fillRect(x, y, m ? r * 1.8 : r, m ? r * 0.8 : r);
      }
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = light;
    c.fillRect(0, 0, 1000, 425);
    c.globalCompositeOperation = 'source-over';
    out.drawImage(tideMask, 0, 0, 1000, 425);
    const fog = out.createLinearGradient(0, m ? 351 : 301, 0, 425);
    fog.addColorStop(0, bright ? '#f7fbfa00' : '#06131d00');
    fog.addColorStop(1, bright ? '#f7fbfa' : '#06131d');
    out.fillStyle = fog;
    out.fillRect(0, 0, 1000, 425);
  }

  function resizeCanvas(c, g, w, h) {
    const q = Math.min(2, devicePixelRatio || 1);
    c.width = Math.round(w * q);
    c.height = Math.round(h * q);
    g.setTransform(q, 0, 0, q, 0, 0);
  }

  function halo(g, x, y, rx, ry, tint) {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const col = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    col.addColorStop(0, tint);
    col.addColorStop(1, tint.slice(0, 7) + '00');
    g.fillStyle = col;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }

  // Use the same contact point for the hull, its reflection and the expanding wake.
  function paper(g, x, y, a, s, t) {
    const face = (fill, ...p) => {
      g.beginPath();
      g.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2)
        g.lineTo(p[i], p[i + 1]);
      g.closePath();
      g.fillStyle = fill;
      g.fill();
      g.strokeStyle = fill;
      g.lineWidth = 0.45;
      g.stroke();
    };
    const shade = (x, y, X, Y, start, end) => {
      const col = g.createLinearGradient(x, y, X, Y);
      col.addColorStop(0, start);
      col.addColorStop(1, end);
      return col;
    };
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.scale(s, s);
    face('#0d696a', -50, -30, -5, -23, 49, -32, 26, -2, -30, -1);
    face('#219c8b', -50, -30, -7, -27, 49, -32, -5, -9);
    face(shade(-15, -19, 1, -49, isDay() ? '#158e91' : '#6bcbbe', isDay() ? '#68dbbf' : '#f1fffb'), -28, -10, 1, -49, 3, -8);
    face(shade(1, -46, 14, -11, isDay() ? '#039688' : '#66e9cd', isDay() ? '#035160' : '#169285'), 1, -49, 27, -10, 1, -8);
    face('#0b565c', -31, -4, -50, -30, -4, -10, 49, -32, 31, 0);
    face(shade(-49, -29, -4, -2, isDay() ? '#0e978a' : '#d4fff5', isDay() ? '#03495a' : '#47c8b1'), -50, -30, 3, -9, 30, 0, -30, 0);
    face(shade(-25, 0, 46, -29, isDay() ? '#00887f' : '#6ee2c9', isDay() ? '#58d5b6' : '#f1fff9'), -28, 0, 49, -32, 30, 0);
    face(isDay() ? '#118c82' : '#a4f5dd', -28, 0, 5, -2, 30, 0);
    g.lineWidth = 0.85;
    g.strokeStyle = '#effff8';
    g.beginPath();
    g.moveTo(-50, -30);
    g.lineTo(-3, -11);
    g.moveTo(-22, -2);
    g.lineTo(49, -32);
    g.stroke();
    g.restore();
    halo(g, x, y + 1, 63 * s, 7 * s, isDay() ? '#077f8473' : '#53f6d887');
    for (let k = 1; k < 22; k++) {
      const v = k / 22, dx = sin(1.6 * k + t * 2) * 7 * s * (0.35 + v), w = (52 - v * 24 + 18 * cos(1.13 * k - t * 0.4)) * s;
      g.fillStyle = (isDay() ? 'rgba(8,105,124,' : 'rgba(118,244,228,') + 0.38 * (1 - v) ** 2 + ')';
      g.fillRect(x - w / 2 + dx, y + v * 45 * s, w, 1.1 * s);
    }
  }

  function renderWater(t) {
    if (!width)
      return;
    const g = ink, w = width, ty = baseline, sc = hull / 100;
    const bx = center + (sin(t * 0.68) * 3 + drift * 7) * sc, by = ty + sin(t * 1.58) * 1.9 * sc;
    const small = narrow ? 1 : 0;
    g.clearRect(0, 0, w, 240);
    halo(g, bx, ty + 2, Math.min(w * 0.64, 380), 122, isDay() ? '#ffdb9855' : '#008d9469');
    halo(g, bx, ty + 2, hull * 1.27, hull * 0.8, isDay() ? '#ffedbb9e' : '#4be4c53e');
    halo(g, 0, ty + 27, w * 0.68, 90, isDay() ? '#35bebc38' : '#0070833b');
    const light = g.createLinearGradient(0, 0, w, 0);
    light.addColorStop(0, isDay() ? '#0985af' : '#43d2f8');
    light.addColorStop(narrow ? 0.45 : 0.19, isDay() ? '#00808a' : '#25afbb');
    light.addColorStop(center / w, isDay() ? '#079e89' : '#8affdb');
    light.addColorStop(narrow ? 0.9 : 0.71, '#2288a3');
    light.addColorStop(1, isDay() ? '#007998' : '#4db9d8');
    shoal.clearRect(0, 0, w, 240);
    shoal.fillStyle = shoal.strokeStyle = '#fff';
    const total = 31, step = Math.max(4, w / 185);
    const stride = Math.max(440, w);
    for (let row = 0; row < total; row++) {
      const z = row / total, u = z * 2.9 + t * 0.39;
      const dots = [];
      shoal.beginPath();
      for (let col = 0; col < Math.ceil(w / step) + 2; col++) {
        const x = col * step, dx = (x - bx) / stride, f = 1 - exp(-dx * dx * 58);
        const pulse = sin(dx * 15 - u + 1.5) * 13 + cos(dx * 24 + u) * 6 + sin(dx * 7 + u * 0.58) * 7;
        const y = ty - 7 + z * (small ? 47 : 75) + f * (pulse * (1 - z * 0.4) - 5) + sin(27 * dx + t * 1.58 + z * 6) * 2;
        shoal.lineTo(x, y);
        if (col % 2 === 0 && row % 2 === 0)
          dots.push(x, y);
      }
      shoal.globalAlpha = (0.43 + 0.19 * cos(u * 2)) * (1 - z) ** 1.6;
      shoal.lineWidth = 0.7;
      shoal.stroke();
      shoal.globalAlpha = 0.74 * (1 - z) ** 1.36;
      for (let j = 0; j < dots.length; j += 2) {
        const x = dots[j], r = 0.89 + ((1 + cos(row * 3.15 + x * 0.061 - t * 0.98)) * 0.5) ** 8 * 1.05;
        shoal.fillRect(x, dots[j + 1], r, r);
      }
    }
    shoal.globalAlpha = 1;
    shoal.globalCompositeOperation = 'source-in';
    shoal.fillStyle = light;
    shoal.fillRect(0, 0, w, 240);
    shoal.globalCompositeOperation = 'source-over';
    g.drawImage(wake, 0, 0, w, 240);
    g.globalAlpha = 1;
    paper(g, bx, by, -0.063 + 0.038 * sin(t * 1.35) + roll * 0.035, sc, t);
    for (let k = 0; k < 44; k++) {
      const x = bx + hull * 2.4 * sin(k * 37.14 + 0.004 * t), y = ty - 10 - k * 11.34 % 73 + sin(k + t * 0.57) * 3;
      const l = 0.5 + 0.5 * sin(t * 1.4 + k);
      g.fillStyle = (isDay() ? 'rgba(13,112,125,' : 'rgba(162,255,231,') + 0.49 * l + ')';
      g.fillRect(x, y, 1 + k % 3 * 0.28, 1 + k % 3 * 0.28);
    }
    if (surge > 0.005) {
      g.strokeStyle = (isDay() ? 'rgba(0,116,129,' : 'rgba(159,255,228,') + 0.9 * surge + ')';
      g.lineWidth = 1.2;
      g.beginPath();
      g.ellipse(bx, by + 3, (1 - surge) * hull * 1.28 + hull * 0.23, 2 + 9 * (1 - surge), 0, 0, PI * 2);
      g.stroke();
    }
    if (narrow) {
      g.globalCompositeOperation = 'destination-in';
      const fog = g.createLinearGradient(0, ty + 5, 0, ty + 51);
      fog.addColorStop(0, '#fff');
      fog.addColorStop(1, '#fff0');
      g.fillStyle = fog;
      g.fillRect(0, 0, w, 240);
      g.globalCompositeOperation = 'source-over';
    }
  }

  let clock = 0, roll = 0, drift = 0, point = 0, surge = 0;
  let dx = 0, dy = 0, targetX = 0, targetY = 0;
  let frame = 0, last = 0, skyVisible = false, boatVisible = false;
  let skyKey, seaKey, ready = false;

  function resize() {
    if (!ready) return;
    const {width: w, height: h} = zone.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.max(1, 1440 / w));
    const key = [w, h, ratio, root.dataset.tide, reduce.matches].join('/');
    if (w && h && key !== skyKey) {
      skyKey = key;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      backdrop = reduce.matches ? null : background(canvas.width, canvas.height, w <= 635);
    }
    const waterWidth = sea.clientWidth;
    const newKey = [waterWidth, devicePixelRatio].join('/');
    if (waterWidth && newKey !== seaKey) {
      seaKey = newKey;
      width = waterWidth;
      narrow = width <= 900;
      center = width * (narrow ? .71 : .435);
      hull = Math.min(narrow ? 88 : 103, Math.max(64, width * .097));
      resizeCanvas(sea, ink, width, 240);
      resizeCanvas(wake, shoal, width, 240);
    }
    restart();
  }

  function draw(now) {
    frame = 0;
    if (document.hidden || (!skyVisible && !boatVisible)) return;
    const delta = now - last;
    if (!last || delta >= 32) {
      clock += last && !reduce.matches ? Math.min(delta, 70) / 1000 : 0;
      last = now;
      if (skyVisible && backdrop && !reduce.matches) {
        dx += (targetX - dx) * .13;
        dy += (targetY - dy) * .13;
        sky.resetTransform();
        sky.drawImage(backdrop, 0, 0);
        sky.setTransform(canvas.width/1000, 0, 0, canvas.height/425, 0, 0);
        waves(sky, 1.4 + clock * .76, zone.clientWidth <= 635, dx, dy);
        canvas.style.opacity = 1;
        plane.style.translate = dx * 11 + 'px ' + dy * 8 + 'px';
      }
      if (boatVisible && width) {
        roll += (point - roll) * .11;
        drift += (point - drift) * .065;
        surge *= .93;
        renderWater(clock);
        sea.parentElement.classList.add('drawn');
      }
    }
    if (!reduce.matches) frame = requestAnimationFrame(draw);
  }

  function restart() {
    if (!ready) return;
    cancelAnimationFrame(frame);
    last = 0;
    if (reduce.matches) {
      canvas.style.opacity = 0;
      plane.style.translate = 'none';
      roll = drift = surge = point = 0;
    }
    frame = requestAnimationFrame(draw);
  }

  const observer = new IntersectionObserver(entries => {
    for (const item of entries) {
      if (item.target === zone) skyVisible = item.isIntersecting;
      else boatVisible = item.isIntersecting;
    }
    restart();
  });
  observer.observe(zone);
  observer.observe(sea);
  const size = new ResizeObserver(resize);
  size.observe(zone);
  size.observe(sea);
  signal.addEventListener('abort', () => {
    ready = false;
    cancelAnimationFrame(frame);
    observer.disconnect();
    size.disconnect();
  });
  const watchTheme = new MutationObserver(resize);
  watchTheme.observe(root, {attributes:true, attributeFilter:['data-tide']});
  signal.addEventListener('abort', () => watchTheme.disconnect());
  reduce.addEventListener('change', resize, {signal});
  document.addEventListener('visibilitychange', restart, {signal});
  window.addEventListener('pageshow', resize, {signal});

  zone.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || reduce.matches) return;
    const box = zone.getBoundingClientRect();
    targetX = (event.clientX - box.left) / box.width * 2 - 1;
    targetY = (event.clientY - box.top) / box.height * 2 - 1;
  });
  zone.addEventListener('pointerleave', () => { targetX = targetY = 0; });
  zone.addEventListener('click', event => {
    if (reduce.matches || event.target.closest('a')) return;
    const rect = zone.getBoundingClientRect();
    impact = (event.clientX - rect.left) / rect.width * 1000;
    crestStart = performance.now();
    surge = 1;
  });
  const links = [...document.querySelectorAll('.latest li a')];
  links.forEach((link, i) => {
    function ripple() {
      if (reduce.matches) return;
      point = i * 2 / Math.max(1, links.length - 1) - 1;
      surge = 1;
    }
    link.addEventListener('pointerenter', ripple);
    link.addEventListener('focus', ripple);
    link.addEventListener('pointerleave', () => { point = 0; });
    link.addEventListener('blur', () => { point = 0; });
  });
  sea.parentElement.addEventListener('click', () => { if (!reduce.matches) surge = 1; });
  // Keep the matching still while the foreground paper is airborne. Building
  // two wave fields on the same frames as the fold starves mobile devices.
  function begin() {
    if (signal.aborted) return;
    if (root.dataset.sailing==='home') {
      frame = requestAnimationFrame(begin);
      return;
    }
    ready = true;
    resize();
  }
  frame = requestAnimationFrame(() => {
    if (!signal.aborted) frame = requestAnimationFrame(begin);
  });
});
