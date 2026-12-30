/* Three small canvas scenes, no libraries:
   Cell  - the perovskite unit cell around the portrait
   Stage - 216 atoms that rearrange for each research interest
   Sea   - the density surface behind the glass at the bottom of the page */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  // repeatable pseudo-random numbers, so every visit looks the same
  const rnd = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

  // Atoms are drawn from pre-rendered sprites: much cheaper than a gradient per atom
  function ball(light, base, dark) {
    const c = document.createElement('canvas'), S = 96;
    c.width = c.height = S;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(S * .36, S * .32, S * .03, S * .5, S * .5, S * .5);
    gr.addColorStop(0, light); gr.addColorStop(.45, base); gr.addColorStop(1, dark);
    g.fillStyle = gr;
    g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 1, 0, TAU); g.fill();
    return c;
  }

  function fit(cv, maxDpr) {
    const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(window.devicePixelRatio || 1, maxDpr);
    const W = Math.round(w * d), H = Math.round(h * d);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d');
    g.setTransform(d, 0, 0, d, 0, 0);
    return { g, w, h };
  }

  /* ---------- Portrait unit cell ---------- */
  function Cell(back, front, arch) {
    const inks = [ball('#8b9180', '#3a3d35', '#171815'), ball('#d5dac9', '#929b82', '#59614B')];
    const atoms = [], edges = [], octa = [];
    for (let i = 0; i < 8; i++) atoms.push({ p: [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1], r: .135, k: 0 });
    for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) edges.push([i, i | b]);
    [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].forEach(p => atoms.push({ p, r: .085, k: 1 }));
    for (let a = 8; a < 14; a++) for (let b = a + 1; b < 14; b++) if ((a - 8 >> 1) !== (b - 8 >> 1)) octa.push([a, b]);
    atoms.forEach((a, i) => a.from = [(rnd(i) - .5) * 7, (rnd(i + 40) - .5) * 6, (rnd(i + 80) - .5) * 4]);
    let B, F, mid;
    this.resize = () => { B = fit(back, 2); F = fit(front, 2); mid = arch.offsetTop + arch.offsetHeight / 2 - front.offsetTop; };
    this.resize();
    this.draw = (time, born, out, mx, my) => {
      const { w, h } = B, s = Math.min(w * (w < 860 ? .25 : .27), h * .245), cx = w / 2, cy = mid;
      B.g.clearRect(0, 0, w, h); F.g.clearRect(0, 0, w, h);
      const ry = .33 + Math.sin(time * .28) * .1 + mx * .1 + out * .9, rx = .2 + Math.sin(time * .21) * .05 + my * .08;
      const c1 = Math.cos(ry), s1 = Math.sin(ry), c2 = Math.cos(rx), s2 = Math.sin(rx), spread = 1 + out * .75;
      const q = atoms.map((a, i) => {
        const m = 1 - Math.pow(1 - clamp((born - i * .045) / 1.5), 4);
        const x = mix(a.from[0], a.p[0], m) * spread, y = mix(a.from[1], a.p[1], m) * spread * 1.12, z = mix(a.from[2], a.p[2], m) * spread;
        const X = x * c1 + z * s1, Z0 = z * c1 - x * s1, Y = y * c2 - Z0 * s2, Z = y * s2 + Z0 * c2;
        const f = 6 / (6 - Z);
        return { x: cx + X * s * f, y: cy - Y * s * f, z: Z, f, m };
      });
      const fade = 1 - out * .9, solid = smooth((born - 1) / 1.1);
      // keep the face clear: anything in front of it fades away
      const veil = p => { const dx = (p.x - cx) / (s * .62), dy = (p.y - (cy - s * .42)) / (s * .82); return smooth((dx * dx + dy * dy - .75) / .8); };
      const lines = (list, color, lw, base) => {
        for (const [i, j] of list) {
          const a = q[i], b = q[j], fr = (a.z + b.z) / 2 > .05, g = fr ? F.g : B.g;
          const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          g.globalAlpha = base * solid * fade * (fr ? Math.min(veil(a), veil(b), veil(mid)) : 1);
          g.strokeStyle = color; g.lineWidth = lw;
          g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
        }
      };
      lines(edges, '#59614B', 1.4, .75);
      lines(octa, '#929b82', 1, .6);
      q.map((p, i) => i).sort((a, b) => q[a].z - q[b].z).forEach(i => {
        const p = q[i], a = atoms[i], fr = p.z > .05, g = fr ? F.g : B.g, r = a.r * s * p.f;
        g.globalAlpha = clamp(p.m * 1.6) * fade * (fr ? veil(p) : .92);
        g.drawImage(inks[a.k], p.x - r, p.y - r, r * 2, r * 2);
      });
    };
  }

  /* ---------- Research stage ---------- */
  function Stage(cv) {
    const N = 216;
    const inks = [ball('#ffffff', '#dcdfd2', '#8f967f'), ball('#d5dbc8', '#8f9a7c', '#4a523d'), ball('#a9b198', '#626c50', '#2f3528'), ball('#ffffff', '#f6f4df', '#cfcba0')];
    const gas = [], base = [[], [], [], []], rad = [[], [], [], []], ink = [[], [], [], []], bonds = [[], [], [], []], delay = [], drift = [];
    for (let i = 0; i < N; i++) {
      const a = rnd(i) * TAU, u = rnd(i + 300) * 2 - 1, r = 1.1 + rnd(i + 600) * 1.5, k = Math.sqrt(1 - u * u);
      gas.push([Math.cos(a) * k * r, u * r, Math.sin(a) * k * r]);
      delay.push(rnd(i + 900) * .3);
      drift.push([rnd(i + 1200) - .5, rnd(i + 1500) - .5, rnd(i + 1800) - .5]);
    }
    // 0: rock-salt supercell, 6 x 6 x 6
    for (let i = 0; i < N; i++) {
      const x = i % 6, y = (i / 6 | 0) % 6, z = i / 36 | 0, odd = (x + y + z) & 1;
      base[0].push([(x - 2.5) * .31, (y - 2.5) * .31, (z - 2.5) * .31]);
      rad[0].push(odd ? .072 : .045); ink[0].push(odd ? 1 : 0);
      if (x < 5) bonds[0].push([i, i + 1]);
      if (y < 5) bonds[0].push([i, i + 6]);
      if (z < 5) bonds[0].push([i, i + 36]);
    }
    // 1: charge density surface, 18 x 12
    const peaks = [[-.62, -.32, .62], [.02, .2, .9], [.68, -.28, .62], [-.45, .5, .34], [.62, .52, .42]];
    for (let i = 0; i < N; i++) {
      const c = i % 18, r = i / 18 | 0, x = (c - 8.5) * .134, z = (r - 5.5) * .155;
      let y = 0;
      for (const p of peaks) y += p[2] * Math.exp(-((x - p[0]) ** 2 + (z - p[1]) ** 2) / .055);
      base[1].push([x, y - .3, z]);
      rad[1].push(.018 + y * .032); ink[1].push(y > .42 ? 3 : y > .14 ? 0 : 1);
      if (c < 17) bonds[1].push([i, i + 1]);
      if (r < 11) bonds[1].push([i, i + 18]);
    }
    // 2: perovskite. 27 B sites, 108 shared X sites, 64 A sites, the rest hidden
    const a0 = .58, tilt = [], faces = [], index = {};
    let n = 0;
    const put = (p, r, k, t) => { base[2].push(p); rad[2].push(r); ink[2].push(k); tilt.push(t || null); return n++; };
    const cells = [];
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) cells.push([x, y, z, put([x * a0, y * a0, z * a0], .05, 3)]);
    for (const [x, y, z, b] of cells) {
      const v = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(d => {
        const key = [2 * x + d[0], 2 * y + d[1], 2 * z + d[2]].join();
        if (!(key in index)) {
          const s = (x + y + z) & 1 ? -1 : 1;
          index[key] = put([(x + d[0] / 2) * a0, (y + d[1] / 2) * a0, (z + d[2] / 2) * a0], .036, 0, [-d[2] * s, 0, d[0] * s]);
        }
        return index[key];
      });
      v.forEach(i => bonds[2].push([b, i]));
      for (const i of [0, 1]) for (const j of [2, 3]) for (const k of [4, 5]) faces.push([v[i], v[j], v[k], i ^ j ^ k]);
    }
    for (let i = 0; i < 64; i++) put([((i & 3) - 1.5) * a0, ((i >> 2 & 3) - 1.5) * a0, ((i >> 4) - 1.5) * a0], .046, 2);
    while (n < N) put([0, 0, 0], 0, 0);
    // 3: four honeycomb layers of 48, with 24 carriers moving through them
    const L = .165;
    for (let i = 0; i < 192; i++) {
      const l = i / 48 | 0, j = i % 48, c = j % 8, r = j / 8 | 0, up = (r + c) & 1 ? 0 : .5;
      base[3].push([(c - 3.5) * .866 * L * 1.45, (1.5 - l) * .46, (r * 1.5 + up - 4) * L * 1.45]);
      rad[3].push(.036); ink[3].push(l & 1 ? 1 : 2);
      if (c < 7) bonds[3].push([i, i + 1]);
      if (up && r < 5) bonds[3].push([i, i + 8]);
    }
    for (let i = 192; i < N; i++) { base[3].push([(rnd(i) - .5) * 1.3, 0, (rnd(i + 70) - .5) * 1.5]); rad[3].push(.045); ink[3].push(3); }

    const X = new Float32Array(N), Y = new Float32Array(N), Z = new Float32Array(N), R = new Float32Array(N), K = new Uint8Array(N), order = Array.from({ length: N }, (_, i) => i);
    const lineInk = ['#aeb5a0', '#cfd4c3', '#aeb5a0', '#8f9a7c'];
    const pitch = [.36, .62, .3, .34], grow = [1, 1.02, .92, 1];
    let V;
    this.resize = () => { V = fit(cv, window.innerWidth < 860 ? 1.75 : 2); };
    this.resize();

    function place(s, i, time, o) {
      const p = base[s][i];
      let x = p[0], y = p[1], z = p[2];
      if (s === 1) y += Math.sin(x * 5 + time * 1.1) * Math.cos(z * 4 - time * .8) * .035 + (y + .3) * Math.sin(time * 1.3 + x * 3) * .07;
      else if (s === 2) {
        const a = Math.sin(time * .9) * .3 * a0 / 2, t = tilt[i];
        if (t) { x += t[0] * a; z += t[2] * a; } else if (i < 27) y += Math.sin(time * .9 + 1) * .03;
      } else if (s === 3 && i >= 192) {
        const f = (time * .09 + rnd(i + 33)) % 1;
        y = (i & 1 ? 1 : -1) * (f - .5) * 1.75;
      }
      o[0] = x; o[1] = y; o[2] = z;
    }

    const A = [0, 0, 0], C = [0, 0, 0];
    // t: 0..3 across the interests. set: 0 loose atoms, 1 crystal
    this.draw = (time, t, set, mx, my) => {
      const { g, w, h } = V, small = w < 860 && h > w;
      const cx = small ? w / 2 : w * .7, cy = small ? h * .29 : h * .5;
      t = clamp(t, 0, 3);
      const k = Math.min(2, Math.floor(t)), f = t - k;
      const glide = smooth((f - .2) / .6);
      const S = (small ? Math.min(w * .43, h * .25) : Math.min(w * .225, h * .345)) * mix(grow[k], grow[k + 1], glide);
      const ry = .6 + time * .07 + t * .95 + mx * .22, rx = mix(pitch[k], pitch[k + 1], glide) + my * .12;
      const c1 = Math.cos(ry), s1 = Math.sin(ry), c2 = Math.cos(rx), s2 = Math.sin(rx);
      g.clearRect(0, 0, w, h);

      for (let i = 0; i < N; i++) {
        const m = smooth((f - .15 - delay[i]) / .5);
        let x, y, z;
        if (m < 1) { place(k, i, time, A); }
        if (m > 0) { place(k + 1, i, time, C); }
        if (m === 0) { x = A[0]; y = A[1]; z = A[2]; }
        else if (m === 1) { x = C[0]; y = C[1]; z = C[2]; }
        else {
          const b = Math.sin(m * Math.PI) * .55, d = drift[i];
          x = mix(A[0], C[0], m) + d[0] * b; y = mix(A[1], C[1], m) + d[1] * b; z = mix(A[2], C[2], m) + d[2] * b;
        }
        if (set < 1) {
          const e = smooth((set - delay[i]) / .7), q = gas[i], j = time * .25 + i;
          x = mix(q[0] + Math.sin(j) * .1, x, e); y = mix(q[1] + Math.cos(j * 1.3) * .1, y, e); z = mix(q[2], z, e);
        }
        const x1 = x * c1 + z * s1, z1 = z * c1 - x * s1, y1 = y * c2 - z1 * s2, z2 = y * s2 + z1 * c2, p = 4.2 / (4.2 - z2);
        X[i] = cx + x1 * S * p; Y[i] = cy - y1 * S * p; Z[i] = z2;
        R[i] = mix(rad[k][i], rad[k + 1][i], m) * S * p;
        K[i] = m < .5 ? ink[k][i] : ink[k + 1][i];
      }

      const show = s => clamp(1 - Math.abs(t - s) * 4.2) * (s === 0 ? smooth((set - .82) / .18) : 1);

      // light arriving on the layered device
      const sun = show(3);
      if (sun > 0) {
        g.strokeStyle = '#f6f4df'; g.lineWidth = 1.6; g.lineCap = 'round';
        for (let r = 0; r < 4; r++) {
          const head = (time * .28 + r * .27) % 1, ex = cx + (r - 1.5) * S * .42, ey = cy - S * .78, len = S * .95;
          g.globalAlpha = sun * Math.sin(head * Math.PI) * .8;
          g.beginPath();
          for (let q = 0; q <= 26; q++) {
            const u = clamp(head * 1.5 - .5 + q / 52), a = Math.sin(q * .85) * S * .028;
            const px = ex + (1 - u) * len * .5 + a * .9, py = ey - (1 - u) * len * .75 + a * .5;
            q ? g.lineTo(px, py) : g.moveTo(px, py);
          }
          g.stroke();
        }
      }

      // octahedra
      const oct = show(2);
      if (oct > 0) {
        for (let tone = 0; tone < 2; tone++) {
          g.fillStyle = tone ? '#a5af90' : '#626c50';
          g.globalAlpha = oct * (tone ? .13 : .2);
          for (const q of faces) {
            if ((q[3] & 1) !== tone) continue;
            g.beginPath(); g.moveTo(X[q[0]], Y[q[0]]); g.lineTo(X[q[1]], Y[q[1]]); g.lineTo(X[q[2]], Y[q[2]]); g.fill();
          }
        }
      }

      // bonds in two depth groups, each a single stroke
      for (let s = 0; s < 4; s++) {
        const v = show(s);
        if (v <= 0) continue;
        g.strokeStyle = lineInk[s];
        for (let near = 0; near < 2; near++) {
          g.globalAlpha = v * (near ? .5 : .2); g.lineWidth = near ? 1.1 : .8;
          g.beginPath();
          for (const [a, b] of bonds[s]) if ((Z[a] + Z[b] > 0) === !!near) { g.moveTo(X[a], Y[a]); g.lineTo(X[b], Y[b]); }
          g.stroke();
        }
      }

      order.sort((a, b) => Z[a] - Z[b]);
      for (const i of order) {
        const r = R[i];
        if (r < .3) continue;
        let a = clamp(.72 + Z[i] * .38, .22, 1);
        if (i >= 192 && sun > 0) { const e = Math.sin(((time * .09 + rnd(i + 33)) % 1) * Math.PI); a = mix(a, clamp(e * 2.4), sun); }
        // loose atoms stay out of the way of the intro text
        if (set < 1) a *= mix(small ? clamp((h * .5 - Y[i]) / (h * .12), .07, 1) : clamp((X[i] - w * .46) / (w * .1), .07, 1), 1, smooth(set * 1.6 - .5));
        g.globalAlpha = a;
        g.drawImage(inks[K[i]], X[i] - r, Y[i] - r, r * 2, r * 2);
      }
      g.globalAlpha = 1;
    };
  }

  /* ---------- Surface behind the glass ---------- */
  function Sea(cv) {
    const dot = ball('#f2f2ec', '#8d987a', '#59614B');
    let V, cols, rows, P;
    this.resize = () => { V = fit(cv, 1.5); cols = V.w < 860 ? 15 : 34; rows = 16; P = new Float32Array(cols * rows * 3); };
    this.resize();
    this.draw = time => {
      const { g, w, h } = V;
      g.clearRect(0, 0, w, h);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const d = r / (rows - 1), u = c / (cols - 1) - .5, i = (r * cols + c) * 3;
        const wave = Math.sin(u * 9 + time * .5 + d * 3) + Math.cos(d * 7 - time * .4 + u * 4);
        P[i] = w / 2 + u * w * mix(1.05, 1.9, d);
        P[i + 1] = h * mix(.16, 1.04, Math.pow(d, 1.25)) - wave * mix(10, 40, d);
        P[i + 2] = mix(1.6, 6.5, d) * (1 + wave * .2);
      }
      g.strokeStyle = '#59614B'; g.lineWidth = 1; g.globalAlpha = .26;
      g.beginPath();
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 3;
        if (c < cols - 1) { g.moveTo(P[i], P[i + 1]); g.lineTo(P[i + 3], P[i + 4]); }
        if (r < rows - 1) { const j = i + cols * 3; g.moveTo(P[i], P[i + 1]); g.lineTo(P[j], P[j + 1]); }
      }
      g.stroke();
      g.globalAlpha = .85;
      for (let i = 0; i < P.length; i += 3) { const s = P[i + 2]; g.drawImage(dot, P[i] - s, P[i + 1] - s, s * 2, s * 2); }
    };
  }

  window.Lattice = { Cell, Stage, Sea, clamp };
})();
