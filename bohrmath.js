/* Schrägbohrung – Geometrie & Sensor-Mathematik
 * Koordinaten (von außen auf die Wand geschaut): x = rechts, y = oben, z = in die Wand hinein.
 * Welt: W3C-DeviceOrientation-Rahmen (z = oben). Gerät: W3C-Gerätekoordinaten.
 */
(function (root) {
  'use strict';
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;

  const v = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: (a) => Math.hypot(a[0], a[1], a[2]),
    norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  };

  // Rotationsmatrix Gerät -> Welt aus alpha/beta/gamma (W3C: R = Rz(a)·Rx(b)·Ry(g))
  function rotFromEuler(alpha, beta, gamma) {
    const a = (alpha || 0) * D2R, b = (beta || 0) * D2R, g = (gamma || 0) * D2R;
    const cA = Math.cos(a), sA = Math.sin(a), cB = Math.cos(b), sB = Math.sin(b), cG = Math.cos(g), sG = Math.sin(g);
    return [
      [cA * cG - sA * sB * sG, -cB * sA, cA * sG + cG * sA * sB],
      [cG * sA + cA * sB * sG, cA * cB, sA * sG - cA * cG * sB],
      [-cB * sG, sB, cB * cG],
    ];
  }
  const mv = (R, a) => [
    R[0][0] * a[0] + R[0][1] * a[1] + R[0][2] * a[2],
    R[1][0] * a[0] + R[1][1] * a[1] + R[1][2] * a[2],
    R[2][0] * a[0] + R[2][1] * a[1] + R[2][2] * a[2],
  ];
  const mtv = (R, a) => [ // R^T · a
    R[0][0] * a[0] + R[1][0] * a[1] + R[2][0] * a[2],
    R[0][1] * a[0] + R[1][1] * a[1] + R[2][1] * a[2],
    R[0][2] * a[0] + R[1][2] * a[1] + R[2][2] * a[2],
  ];
  const mtm = (A, B) => { // A^T · B
    const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++)
      C[i][j] = A[0][i] * B[0][j] + A[1][i] * B[1][j] + A[2][i] * B[2][j];
    return C;
  };

  // Montagearten: Bohrachse in Gerätekoordinaten + Bildschirm-"oben"-Achse
  const MOUNTS = {
    A: { name: 'Hochkant, Display zu dir', axis: [0, 0, -1], screenUp: [0, 1, 0] },
    B: { name: 'Flach oben, Oberkante zum Bohrfutter', axis: [0, 1, 0], screenUp: [0, 0, 1] },
  };

  // Wandkalibrierung: Rückseite des Handys liegt flach an der Wand, Display zum Benutzer.
  function wallFrame(Rcal) {
    const n = v.norm(mv(Rcal, [0, 0, -1]));        // in die Wand hinein
    let r = v.cross(n, [0, 0, 1]);                  // rechts (von außen gesehen)
    if (v.len(r) < 0.2) {                           // Decke/Boden: "rechts" = Gerät-x
      const x = mv(Rcal, [1, 0, 0]);
      r = v.sub(x, v.mul(n, v.dot(x, n)));
    }
    r = v.norm(r);
    const u = v.norm(v.cross(r, n));                // oben in der Wandebene
    return { r, u, n };
  }

  // Planung: Versatz (cm) des Austrittspunkts relativ zum Ansatzpunkt, Wanddicke d (cm)
  function plan(dx, dy, d) {
    const L = Math.hypot(dx, dy, d);
    const tilt = Math.acos(d / L) * R2D;                 // Gesamtneigung zur Wandsenkrechten
    let dir = Math.atan2(dx, dy) * R2D; if (dir < 0) dir += 360; // 0° = nach oben, 90° = rechts
    return {
      dx, dy, d, L, tilt, dir,
      angH: Math.atan2(dx, d) * R2D,  // Seitenwinkel (Draufsicht)
      angV: Math.atan2(dy, d) * R2D,  // Höhenwinkel (Seitenansicht)
      clock: ((Math.round(dir / 30) + 11) % 12) + 1,
    };
  }
  function offsetsFromAngles(angH, angV, d) {
    return { dx: d * Math.tan(angH * D2R), dy: d * Math.tan(angV * D2R) };
  }
  // Bezugskanten-Hilfe: Abstände von gemeinsamer senkrechter Kante (innen/außen), Höhen über gemeinsamer Höhe
  function offsetsFromReference(aIn, aOut, hIn, hOut, awaySign) {
    return { dx: (aIn - aOut) * awaySign, dy: hIn - hOut };
  }

  // Live: Bohrachse in Wandkoordinaten und vorhergesagter Austritt
  function live(R, frame, axisDev, mount, target) {
    const b = v.norm(mv(R, axisDev));
    const bw = [v.dot(b, frame.r), v.dot(b, frame.u), v.dot(b, frame.n)];
    const res = {
      bw,
      angH: Math.atan2(bw[0], bw[2]) * R2D,
      angV: Math.atan2(bw[1], bw[2]) * R2D,
      valid: bw[2] > 0.17, // < 80° zur Wandsenkrechten
    };
    if (!res.valid) return res;
    res.exitX = target.d * bw[0] / bw[2];
    res.exitY = target.d * bw[1] / bw[2];
    res.errX = res.exitX - target.dx;    // + = Austritt zu weit rechts
    res.errY = res.exitY - target.dy;    // + = Austritt zu hoch
    res.err = Math.hypot(res.errX, res.errY);
    // Fehler in Bildschirmkoordinaten (damit die Anzeige auch bei verdrehter Maschine stimmt)
    const E = v.add(v.mul(frame.r, res.errX), v.mul(frame.u, res.errY));
    const sx = mv(R, [1, 0, 0]), sy = mv(R, MOUNTS[mount].screenUp);
    const px = v.dot(E, sx), py = v.dot(E, sy), pl = Math.hypot(px, py);
    res.scrX = pl > 1e-9 ? px / pl * res.err : 0;  // Richtung vom Bildschirm, Betrag = echter Fehler
    res.scrY = pl > 1e-9 ? py / pl * res.err : 0;
    return res;
  }

  // Achs-Kalibrierung: Maschine dreht um die (feste) Bohrachse.
  // Für jede Messung gilt R0·a = Ri·a -> a ist Drehachse von Δ = R0^T·Ri.
  function axisFromRotations(Rs, defaultAxis) {
    if (Rs.length < 10) return null;
    const R0 = Rs[0];
    let sum = [0, 0, 0], maxAng = 0, used = 0;
    for (let i = 1; i < Rs.length; i++) {
      const D = mtm(R0, Rs[i]);
      let w = [D[2][1] - D[1][2], D[0][2] - D[2][0], D[1][0] - D[0][1]]; // = 2·sin(θ)·Achse
      const s = v.len(w) / 2; if (s < Math.sin(8 * D2R)) continue;
      const tr = D[0][0] + D[1][1] + D[2][2];
      maxAng = Math.max(maxAng, Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2))) * R2D);
      if (v.dot(w, defaultAxis) < 0) w = v.mul(w, -1);
      sum = v.add(sum, w); used++;
    }
    if (used < 5 || maxAng < 25) return { ok: false, maxAng };
    const a = v.norm(sum);
    // Streuung: wie gut bleibt R_i·a konstant?
    const ref = mv(R0, a); let worst = 0;
    for (const R of Rs) worst = Math.max(worst, Math.acos(Math.min(1, v.dot(mv(R, a), ref))) * R2D);
    const offset = Math.acos(Math.min(1, v.dot(a, defaultAxis))) * R2D;
    return { ok: true, axis: a, offset, spread: worst, maxAng };
  }

  const api = { v, rotFromEuler, mv, mtv, mtm, MOUNTS, wallFrame, plan, offsetsFromAngles, offsetsFromReference, live, axisFromRotations, D2R, R2D };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BM = api;
})(typeof self !== 'undefined' ? self : this);
