/* ===================================================================
   ULTRAFORGE · physics.js — física propia (sin dependencias)
   altura de terreno · colisiones · bloques rígidos destructibles · proyectiles
   =================================================================== */
(()=>{
  const __UF_FACTORY = function (W) {
  'use strict';
  const H = W.H, UF = W.UF, R = W.UFRender, T = W.THREE;
  const P = {};
  W.UFPhys = P;

  const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);

  /* ---------------- rejilla espacial de bloques ---------------- */
  function hashInit(cell) { return { cell: cell || 1.05, map: new Map() }; }
  function hashKey(h, x, y, z) {
    const c = h.cell;
    return ((Math.floor(x / c) + 512) * 1048576) + ((Math.floor(y / c) + 512) * 1024) + (Math.floor(z / c) + 512);
  }
  function hashRebuild(h, blocks) {
    h.map.clear();
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (!b || b.userData.destroyed) continue;
      const k = hashKey(h, b.position.x, b.position.y, b.position.z);
      let a = h.map.get(k); if (!a) { a = []; h.map.set(k, a); }
      a.push(b);
    }
  }
  function hashQuery(h, x, y, z, rad, out) {
    out.length = 0;
    const c = h.cell, r = Math.ceil((rad || 0.6) / c);
    const cx = Math.floor(x / c), cy = Math.floor(y / c), cz = Math.floor(z / c);
    for (let ix = cx - r; ix <= cx + r; ix++) for (let iy = cy - r; iy <= cy + r; iy++) for (let iz = cz - r; iz <= cz + r; iz++) {
      const a = h.map.get(((ix + 512) * 1048576) + ((iy + 512) * 1024) + (iz + 512));
      if (a) for (let i = 0; i < a.length; i++) out.push(a[i]);
    }
    return out;
  }
  P.hash = { init: hashInit, rebuild: hashRebuild, query: hashQuery, key: hashKey };

  /* ---------------- terreno ---------------- */
  P.terrainY = (r, x, z) => R.groundY(r, x, z);

  const _q = [];
  P.blockTopAt = function (r, x, z, feetY, rad, stepH) {
    if (!r.hash) return null;
    rad = rad === undefined ? 0.34 : rad;
    stepH = stepH || 0.62;
    hashQuery(r.hash, x, feetY + 0.5, z, rad + 0.7, _q);
    let best = null;
    for (let i = 0; i < _q.length; i++) {
      const b = _q[i];
      if (b.userData.destroyed) continue;
      const s = (b.userData.size || 1) * 0.5 + rad;
      if (Math.abs(b.position.x - x) > s || Math.abs(b.position.z - z) > s) continue;
      const top = b.position.y + (b.userData.size || 1) * 0.5;
      if (top > feetY - 0.45 && top < feetY + stepH) { if (!best || top > best.top) best = { top: top, block: b }; }
    }
    return best;
  };

  P.blockSolidAt = function (r, x, y, z, rad) {
    if (!r.hash) return null;
    hashQuery(r.hash, x, y, z, (rad || 0.34) + 0.7, _q);
    for (let i = 0; i < _q.length; i++) {
      const b = _q[i]; if (b.userData.destroyed) continue;
      const s = (b.userData.size || 1) * 0.5 + (rad || 0.34);
      if (Math.abs(b.position.x - x) < s && Math.abs(b.position.z - z) < s &&
        y > b.position.y - (b.userData.size || 1) * 0.5 - 0.05 && y < b.position.y + (b.userData.size || 1) * 0.5) return b;
    }
    return null;
  };

  /* ---------------- movimiento del jugador ---------------- */
  P.movePlayer = function (r, p, dt, opt) {
    opt = opt || {};
    const ud = p.userData;
    const rad = ud.radius, hgt = ud.height;
    const g = (r.spec.world.gravity || 26);
    if (opt.gravity !== false) ud.vel.y -= g * dt;
    ud.vel.y = Math.max(ud.vel.y, -60);

    /* eje X */
    const nx = p.position.x + ud.vel.x * dt;
    if (!blockedAxis(r, nx, p.position.y, p.position.z, rad, hgt, opt.stepUp)) p.position.x = nx; else ud.vel.x *= 0.1;
    /* eje Z */
    const nz = p.position.z + ud.vel.z * dt;
    if (!blockedAxis(r, p.position.x, p.position.y, nz, rad, hgt, opt.stepUp)) p.position.z = nz; else ud.vel.z *= 0.1;
    /* límites del mundo: en modo abierto se puede salir del núcleo y
       caminar por el anillo exterior hasta donde llega el terreno */
    const abierto = r.spec.world.open === true && r.hf && r.hf.abierto;
    const lim = abierto ? (r.hf.half - 2) : (r.spec.world.size / 2 - 1.5);
    p.position.x = H.clamp(p.position.x, -lim, lim);
    p.position.z = H.clamp(p.position.z, -lim, lim);

    /* eje Y */
    const ny = p.position.y + ud.vel.y * dt;
    const terrY = P.terrainY(r, p.position.x, p.position.z);
    let ground = terrY, groundBlock = null;
    const bt = P.blockTopAt(r, p.position.x, p.position.z, p.position.y, rad, (opt.stepUp === undefined ? 0.62 : opt.stepUp) + 0.2);
    if (bt) { ground = Math.max(ground, bt.top); groundBlock = bt.block; }

    ud.wasGround = ud.onGround;
    if (ny <= ground + 0.001 && ud.vel.y <= 0.001) {
      if (!ud.onGround && ud.vel.y < -12 && opt.onLand) opt.onLand(-ud.vel.y);
      p.position.y = ground;
      ud.vel.y = 0; ud.onGround = true; ud.coyote = 0.13;
      ud.groundBlock = groundBlock;
    } else {
      p.position.y = ny;
      ud.onGround = false;
      ud.coyote = Math.max(0, (ud.coyote || 0) - dt);
      ud.groundBlock = null;
    }
    /* cabeza contra bloques */
    if (ud.vel.y > 0) {
      const head = P.blockSolidAt(r, p.position.x, p.position.y + hgt * 0.95, p.position.z, rad * 0.7);
      if (head) { ud.vel.y = -1; p.position.y = head.position.y - (head.userData.size || 1) * 0.5 - hgt * 0.95; }
    }
    return ud;
  };

  function blockedAxis(r, x, y, z, rad, hgt, stepUp) {
    stepUp = stepUp === undefined ? 0.62 : stepUp;
    for (let i = 0; i < 3; i++) {
      const yy = y + 0.2 + i * (hgt * 0.4);
      const b = P.blockSolidAt(r, x, yy, z, rad);
      if (b) {
        const top = b.position.y + (b.userData.size || 1) * 0.5;
        if (top - y <= stepUp && i === 0) continue;   /* puede subir el escalón */
        return true;
      }
    }
    return false;
  }

  /* ---------------- salto ---------------- */
  P.jump = function (r, p, power, opt) {
    const ud = p.userData;
    opt = opt || {};
    const can = ud.onGround || (ud.coyote || 0) > 0 || (opt.double && ud.airJumps > 0);
    if (!can) return false;
    if (!ud.onGround && (ud.coyote || 0) <= 0) ud.airJumps--;
    ud.vel.y = power;
    ud.onGround = false; ud.coyote = 0;
    return true;
  };

  /* ---------------- simulación de bloques ---------------- */
  P.stepBlocks = function (r, dt, opt) {
    opt = opt || {};
    const blocks = r.blocks || [];
    if (!blocks.length) return;
    if (!r.hash) r.hash = hashInit(1.05);
    hashRebuild(r.hash, blocks);
    const g = (r.spec.world.gravity || 26) * 0.85;
    const events = [];
    const n = blocks.length;
    for (let i = 0; i < n; i++) {
      const b = blocks[i];
      const u = b.userData;
      if (u.destroyed) continue;
      const s = (u.size || 1) * 0.5;
      const terrY = P.terrainY(r, b.position.x, b.position.z);
      /* ¿soportado? */
      let supportY = terrY + s;
      let supportedBy = null;
      hashQuery(r.hash, b.position.x, b.position.y - s - 0.1, b.position.z, s + 0.12, _q);
      for (let k = 0; k < _q.length; k++) {
        const o = _q[k];
        if (o === b || o.userData.destroyed) continue;
        const os = (o.userData.size || 1) * 0.5;
        if (Math.abs(o.position.x - b.position.x) > s + os - 0.12) continue;
        if (Math.abs(o.position.z - b.position.z) > s + os - 0.12) continue;
        const top = o.position.y + os;
        if (top <= b.position.y - s + 0.34 && top > supportY - 1e-4) { supportY = top + s; supportedBy = o; }
      }
      u.support = supportedBy;
      const restY = Math.max(supportY, terrY + s);
      if (b.position.y > restY + 0.004 || u.vel.y < -0.01) {
        u.vel.y -= g * dt;
        b.position.y += u.vel.y * dt;
        b.position.x += u.vel.x * dt;
        b.position.z += u.vel.z * dt;
        u.vel.x *= (1 - Math.min(1, dt * 1.4));
        u.vel.z *= (1 - Math.min(1, dt * 1.4));
        if (u.angVel && (Math.abs(u.angVel.x) > .01 || Math.abs(u.angVel.z) > .01)) {
          b.rotation.x += u.angVel.x * dt; b.rotation.z += u.angVel.z * dt;
          u.angVel.multiplyScalar(1 - Math.min(1, dt * 1.1));
        }
        const ny = Math.max(P.terrainY(r, b.position.x, b.position.z) + s, restY);
        if (b.position.y <= ny) {
          const impact = Math.abs(u.vel.y);
          b.position.y = ny;
          u.vel.y = impact > 3.2 ? impact * 0.16 : 0;
          u.vel.x *= .55; u.vel.z *= .55;
          if (u.angVel) u.angVel.multiplyScalar(.3);
          if (impact > 7) events.push({ type: 'impact', block: b, power: impact });
          if (impact > 1.4) { b.rotation.x = 0; b.rotation.z = 0; }
        }
        u.sleep = 0;
      } else {
        b.position.y = restY;
        if (u.vel.y < 0) u.vel.y = 0;
        u.sleep += dt;
        /* transmisión de peso: si el bloque de abajo se mueve, este también */
        if (supportedBy && supportedBy.userData.sleep < 0.05) { u.sleep = 0; }
      }
      /* empuje lateral entre bloques superpuestos */
      if (u.sleep < 0.4) {
        hashQuery(r.hash, b.position.x, b.position.y, b.position.z, s + 0.1, _q);
        for (let k = 0; k < _q.length; k++) {
          const o = _q[k];
          if (o === b || o.userData.destroyed) continue;
          const os = (o.userData.size || 1) * 0.5;
          const dx = b.position.x - o.position.x, dz = b.position.z - o.position.z, dy = b.position.y - o.position.y;
          const ox = (s + os) - Math.abs(dx), oz = (s + os) - Math.abs(dz), oy = (s + os) - Math.abs(dy);
          if (ox > 0.02 && oz > 0.02 && oy > 0.02) {
            if (oy < ox && oy < oz) {
              const dir = dy >= 0 ? 1 : -1;
              b.position.y += dir * oy * 0.5; o.position.y -= dir * oy * 0.5;
              if (dir < 0) { u.vel.y = Math.min(u.vel.y, 0); }
            } else if (ox < oz) {
              const dir = dx >= 0 ? 1 : -1;
              const push = ox * 0.5;
              b.position.x += dir * push; o.position.x -= dir * push;
              u.vel.x += dir * push * 6; o.vel && (o.userData.vel.x -= dir * push * 6);
            } else {
              const dir = dz >= 0 ? 1 : -1;
              const push = oz * 0.5;
              b.position.z += dir * push; o.position.z -= dir * push;
              u.vel.z += dir * push * 6; o.userData.vel.z -= dir * push * 6;
            }
            const rel = Math.abs(u.vel.x) + Math.abs(u.vel.z);
            if (rel > 5) events.push({ type: 'impact', block: b, power: rel * 0.6 });
          }
        }
      }
    }
    hashRebuild(r.hash, blocks);
    return events;
  };

  /* ---------------- daño y destrucción ---------------- */
  P.damageBlock = function (r, b, dmg, opt) {
    opt = opt || {};
    const u = b.userData;
    if (u.destroyed || !u.destructible) return false;
    u.hp -= dmg;
    u.flash = 0.14;
    if (u.hp <= 0) {
      u.destroyed = true;
      if (b.parent) b.parent.remove(b);
      return true;
    }
    /* degradado visual */
    const k = H.clamp(u.hp / u.maxHp, 0, 1);
    if (!u.baseMat) u.baseMat = b.material;
    if (!u.crackMat) {
      u.crackMat = b.material.clone();
      u.crackMat.emissive = new T.Color('#ff3d00');
    }
    u.crackMat.emissiveIntensity = (1 - k) * 0.75;
    b.material = u.crackMat;
    return false;
  };

  P.applyImpulse = function (b, dirVec, power) {
    const u = b.userData;
    const m = Math.max(0.4, u.mass || 1);
    u.vel.addScaledVector(dirVec, power / m);
    u.vel.y = Math.max(u.vel.y, power * 0.22 / m);
    if (!u.angVel) u.angVel = V();
    u.angVel.x += (Math.random() - .5) * power * 0.5 / m;
    u.angVel.z += (Math.random() - .5) * power * 0.5 / m;
    u.sleep = 0;
    /* despierta a los vecinos */
    return u;
  };

  /* ---------------- proyectiles ---------------- */
  P.spawnProjectile = function (r, from, dir, opt) {
    opt = opt || {};
    const mesh = opt.mesh || new T.Mesh(new T.SphereGeometry(0.2, 8, 6), new T.MeshBasicMaterial({ color: 0xffd24a }));
    mesh.position.copy(from);
    r.scene.add(mesh);
    const pr = {
      mesh: mesh, pos: from.clone(), prev: from.clone(),
      vel: dir.clone().multiplyScalar(opt.speed || 30),
      gravity: opt.gravity === undefined ? 0.85 : opt.gravity,
      dmg: opt.dmg || 3, life: opt.life || 6, bounce: opt.bounce === undefined ? 0.34 : opt.bounce,
      splash: opt.splash || 0, owner: opt.owner || 'player', kind: opt.kind || 'generic',
      dead: false, trail: opt.trail !== false, sfx: opt.sfx || null
    };
    r.entities.projectiles.push(pr);
    return pr;
  };

  P.stepProjectiles = function (r, dt, handlers) {
    handlers = handlers || {};
    const list = r.entities.projectiles;
    const g = (r.spec.world.gravity || 26);
    const tmp = V();
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      if (p.dead) { if (p.mesh.parent) p.mesh.parent.remove(p.mesh); list.splice(i, 1); continue; }
      p.prev.copy(p.pos);
      p.vel.y -= g * p.gravity * dt;
      tmp.copy(p.vel).multiplyScalar(dt);
      const dist = tmp.length();
      const steps = Math.max(1, Math.min(14, Math.ceil(dist / 0.35)));
      let hit = null;
      for (let s = 1; s <= steps; s++) {
        const q = p.prev.clone().lerp(p.pos.clone().add(tmp), s / steps);
        /* terreno */
        const ty = P.terrainY(r, q.x, q.z);
        if (q.y <= ty + 0.08) { hit = { type: 'terrain', point: q.clone(), normal: V(0, 1, 0), y: ty }; break; }
        /* bloques */
        const b = P.blockSolidAt(r, q.x, q.y, q.z, 0.22);
        if (b) { hit = { type: 'block', block: b, point: q.clone(), normal: tmp.clone().normalize().multiplyScalar(-1) }; break; }
        /* entidades */
        const ents = handlers.collide ? handlers.collide(q, p) : null;
        if (ents) { hit = ents; hit.point = q.clone(); break; }
        p.pos.copy(q);
      }
      if (!hit) p.pos.add(tmp);
      p.mesh.position.copy(p.pos);
      if (p.mesh.rotation) { p.mesh.rotation.x += dt * 7; p.mesh.rotation.z += dt * 5; }
      p.life -= dt;

      if (hit) {
        if (hit.type === 'terrain') {
          if (p.bounce > 0.02 && Math.abs(p.vel.y) > 2.5) {
            p.pos.y = hit.y + 0.12; p.vel.y = -p.vel.y * p.bounce; p.vel.x *= .7; p.vel.z *= .7;
            if (handlers.onBounce) handlers.onBounce(p, hit);
          } else { hit.type = 'ground'; }
        }
        if (handlers.onHit) handlers.onHit(p, hit);
        if (hit.type !== 'terrain' || p.bounce <= 0.02) { p.dead = true; }
      }
      if (p.life <= 0 || p.pos.y < -60) p.dead = true;
      if (p.dead) { if (p.mesh.parent) p.mesh.parent.remove(p.mesh); list.splice(i, 1); }
    }
  };

  /* ---------------- raycast (hitscan) ---------------- */
  P.raycast = function (r, origin, dir, maxDist, opt) {
    opt = opt || {};
    maxDist = maxDist || 120;
    const step = 0.16;
    const p = origin.clone();
    const d = dir.clone().normalize().multiplyScalar(step);
    for (let t = 0; t < maxDist; t += step) {
      p.add(d);
      const ty = P.terrainY(r, p.x, p.z);
      if (p.y <= ty) return { type: 'terrain', point: p.clone(), dist: t };
      const b = P.blockSolidAt(r, p.x, p.y, p.z, 0.2);
      if (b) return { type: 'block', block: b, point: p.clone(), dist: t };
      if (opt.entities) {
        const e = opt.entities(p);
        if (e) return Object.assign({ type: 'entity', point: p.clone(), dist: t }, e);
      }
    }
    return { type: 'none', point: p.clone(), dist: maxDist };
  };

  P.explode = function (r, center, radius, power, handlers) {
    handlers = handlers || {};
    const out = [];
    (r.blocks || []).forEach(b => {
      if (b.userData.destroyed) return;
      const d = b.position.distanceTo(center);
      if (d < radius) {
        const dir = b.position.clone().sub(center).normalize();
        const f = (1 - d / radius);
        P.applyImpulse(b, dir, power * f * 2.2);
        if (handlers.onBlock) handlers.onBlock(b, power * f * 2);
        out.push(b);
      }
    });
    ['enemies', 'friends'].forEach(k => {
      (r.entities[k] || []).forEach(e => {
        if (e.userData.dead || e.userData.alive === false) return;
        const d = e.position.distanceTo(center);
        if (d < radius * 1.1 && handlers.onEntity) handlers.onEntity(e, power * (1 - d / radius));
      });
    });
    if (handlers.onPlayer && r.player) {
      const d = r.player.position.distanceTo(center);
      if (d < radius) handlers.onPlayer(power * (1 - d / radius));
    }
    return out;
  };

  /* soporte: ¿está este bloque sosteniendo a otros? (para cadenas) */
  P.unsupportedAbove = function (r, b) {
    const s = (b.userData.size || 1) * 0.5;
    hashQuery(r.hash, b.position.x, b.position.y + s * 2 + 0.2, b.position.z, s + 0.15, _q);
    return _q.filter(o => o !== b && !o.userData.destroyed);
  };
};
  (globalThis.__UF_MODULE_FACTORIES ||= {})["physics.js"] = __UF_FACTORY;
  __UF_FACTORY(typeof window !== 'undefined' ? window : globalThis);
})();
