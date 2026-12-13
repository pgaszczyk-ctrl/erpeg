// Procedural meshes from the Rury prototype. Only the game owns movement and interactions.
import * as T from 'three';
import { previewRury } from './rury';
import { zasoby } from '../content/zasoby';
import { weather } from '../weather';
import { makeWeather } from './sky';
import { PX_PER_M as P, ROAD_KINDS, distToPolyline } from '../map/CityMap';
import { ruryPrzyUlicy } from '../map/rury09';
import { GEN_DOTS } from '../map/ziemia09';
export function createWorld(host) {
  const { city, player: actor, mapView } = host,
    S = 80;
  const ox = Math.floor(actor.x / (S * P)) * S * P,
    oy = Math.floor(actor.y / (S * P)) * S * P;
  const X = (x) => (x - ox) / P,
    Z = (y) => (y - oy) / P;
  const datum = city.terrain?.heightAt(ox, oy);
  const baseH = Number.isFinite(datum) ? datum : 0;
  const height = (x, z) => {
    let h = city.terrain?.heightAt(x * P + ox, z * P + oy);
    return Number.isFinite(h) ? h - baseH : 0;
  };
  const { sin, cos, PI, abs, hypot, floor, max, min, round, atan2 } = Math,
    clamp = (v, l, h) => max(l, min(h, v)),
    mix = (a, b, p) => a + p * (b - a),
    V = (...v) => new T.Vector3(...v),
    C = (c) => new T.Color(c);
  let state = 187;
  function rand() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const pick = (a) => a[floor(rand() * a.length)];
  const renderer = new T.WebGLRenderer({
    antialias: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
  const screen = renderer.domElement;
  const container = document.getElementById('game');
  const params = new URLSearchParams(location.search);
  const controlsStyle = document.createElement('style');
  controlsStyle.textContent = `html body.hud-kompakt #hud-ster{
    --kr:calc(18px * var(--k) + env(safe-area-inset-right) + min(40px, 5vw))!important;
    --kb:calc(12px * var(--k) + env(safe-area-inset-bottom) + min(20px, 5vh))!important}
    html.exp-obrot body.hud-kompakt #hud-ster{--kr:calc(18px * var(--k) + min(40px,5vh))!important;--kb:calc(12px * var(--k) + min(20px,5vw))!important}`;
  container.append(controlsStyle);
  const meter = params.get('fps3d') === '1' ? document.createElement('output') : null;
  if (meter) {
    meter.style.cssText =
      'position:absolute;top:clamp(54px,9vh,76px);left:50%;transform:translateX(-50%);background:#102332cc;color:#fff4cd;border-radius:4px;padding:3px 7px;font:12px monospace;pointer-events:none;z-index:4';
    container.append(meter);
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.08, 590);
  scene.fog = new T.FogExp2(0xf3ecd9, 0.0053);
  const hemi = new T.HemisphereLight(0xf7f4ff, 0xffd1c5, 1.52),
    sun = new T.DirectionalLight(0xffedc5, 2.36);
  scene.add(hemi, sun, sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -54, right: 54, bottom: -54, top: 54, near: 1, far: 220 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.044;
  sun.shadow.bias = -0.00023;
  const sky = new T.Mesh(
    new T.SphereGeometry(490, 24, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { night: { value: 0 } },
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;uniform float night;
float hash(vec2 p){return fract(sin(dot(mod(p,483.),vec2(23.3,12.737)))*42341.);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){vec3 d=normalize(dir);float h=max(d.y,0.);vec3 c=mix(vec3(1.,.884,.68),vec3(.118,.414,.91),smoothstep(-.05,.48,h));vec2 p=d.xz/(h+.09)*1.5;float n=noise(p)+.43*noise(p*2.7)+.16*noise(p*7.);c=mix(c,mix(vec3(.84,.80,.85),vec3(1.0,.95,.814),smoothstep(.84,1.18,n)),smoothstep(.855,.92,n)*smoothstep(.005,.15,h));vec3 nc=mix(vec3(.096,.149,.271),vec3(.007,.016,.047),smoothstep(-.1,.38,h));nc+=step(.9975,hash(floor(p*53.)))*smoothstep(.01,.22,h)*.86;gl_FragColor=vec4(mix(c,nc,night),1.);
#include <colorspace_fragment>
}`,
    }),
  );
  scene.add(sky);
  const atmosphere = makeWeather(scene);
  function canvas(w, h = w) {
    let e = document.createElement('canvas');
    e.width = w;
    e.height = h;
    return e.getContext('2d', { willReadFrequently: true });
  }
  function paint(c, clr, x, y, w, h) {
    c.fillStyle = clr;
    c.fillRect(x, y, w, h);
  }
  function grain(c, k = 14) {
    let w = c.canvas.width,
      h = c.canvas.height,
      p = c.getImageData(0, 0, w, h);
    for (let i = 0; i < p.data.length; i += 4) {
      let a = (rand() - 0.5) * k;
      for (let j = 0; j < 3; j++) p.data[i + j] += a;
    }
    c.putImageData(p, 0, 0);
  }
  function tex(c) {
    let t = new T.CanvasTexture(c.canvas);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }
  function mat(map, extra = {}) {
    return new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, map, ...extra });
  }
  const flat = mat(null),
    lit = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    wood = 0x77432d,
    gold = 0xd49b49,
    teal = 0x36797b,
    iron = 0x383947;
  function stone(type) {
    let c = canvas(256),
      roof = type == 2;
    paint(c, ['#98765d', '#796956', '#433940'][type], 0, 0, 256, 256);
    let w = roof ? 16 : 32,
      h = roof ? 16 : type ? 16 : 22;
    for (let j = 0; j < 256; j += h)
      for (let i = -w; i < 256; i += w) {
        let x = i + ((floor(j / h) % 2) * w) / 2,
          y = j;
        let clr = pick(
          [
            ['#dbb486', '#dbb991', '#ccb090', '#dfb685', '#c8a07b', '#e6c095'],
            ['#ac9882', '#c8ab8a', '#a99581', '#bca78d'],
            ['#ddd7d2', '#cdc8be', '#d5d2cd', '#d8ccbf', '#d9d4ca'],
          ][type],
        );
        paint(c, clr, x + 1, y + 1, w - 2, h - 2);
        paint(c, '#fff2bb65', x + 2, y + 2, w - 5, 2);
        paint(c, '#43223344', x + 2, y + h - 4, w - 2, 3);
        for (let k = 0; k < 8; k++)
          paint(c, rand() < 0.5 ? '#46272718' : '#ffe6ad32', x + rand() * w, y + rand() * h, rand() * 8, rand() * 3);
      }
    grain(c, 32);
    return tex(c);
  }
  const pathTex = stone(0),
    rock = mat(stone(1)),
    roofMat = mat(stone(2));
  let grass = canvas(256);
  paint(grass, '#92ac43', 0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {
    let x = rand() * 256,
      y = rand() * 256;
    paint(grass, pick(['#daea6f55', '#58732c55', '#a0b74577', '#43590338']), x, y, 1 + rand() * 5, rand() * 6);
  }
  grain(grass, 26);
  const gtex = tex(grass);
  const ambientNight = { value: 0 };
  const canopy = mat(null),
    clipAt = { value: 0 };
  canopy.onBeforeCompile = (s) => {
    s.uniforms.cut = clipAt;
    s.fragmentShader =
      'uniform float cut;\n' +
      s.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
if(vViewPosition.z<cut && (vViewPosition.z<1.6 || length(vViewPosition.xy-vec2(0.,0.07*vViewPosition.z)) < 0.97+vViewPosition.z*.13))discard;`,
      );
  };

  const faces = [],
    houses = [];
  function facade(bg, shutter, door = false, style = 0) {
    let c = canvas(192, 192),
      f = (...a) => paint(c, ...a);
    f(bg, 0, 0, 192, 192);
    for (let j = 0; j < 700; j++)
      f(rand() < 0.5 ? '#75372212' : '#fffad51f', rand() * 192, rand() * 192, rand() * 16, rand() * 6);
    function beam(x, y, w, h, b = '#74432f') {
      f('#41233160', x + 3, y + 5, w, h);
      f(b, x, y, w, h);
      f('#ffde953d', x + 1, y + 1, w - 2, 2);
      f('#351e2744', x + w - 3, y + 1, 3, h);
    }
    if (style === 1 || style === 3)
      for (let y = 0; y < 192; y += 13)
        for (let x = -(y % 2) * 17; x < 192; x += 36) {
          f(style === 1 ? '#582e3055' : '#42607233', x, y, 36, 13);
          f(pick(['#facfa035', '#41213e30', '#ffffff18']), x + 1, y + 1, 34, 11);
        }
    beam(0, 0, 9, 192);
    beam(186, 0, 6, 192);
    beam(0, 0, 192, 10);
    beam(0, 181, 192, 11);
    f('#3b192946', 0, 8, 192, 10);
    f('#3b192918', 0, 18, 192, 9);
    if (door) {
      beam(43, 38, 106, 154, '#543029');
      for (let x = 51; x < 140; x += 11) beam(x, 46, 10, 146, '#945735');
      f('#372537', 61, 55, 70, 44);
      for (let x = 64; x < 130; x += 17) f('#ffc765', x, 60, 13, 34);
      for (let y of [106, 164]) beam(50, y, 91, 7, '#3b3040');
      f('#efbd52', 115, 130, 10, 10);
    } else {
      beam(54, 36, 84, 108);
      f('#382938', 60, 42, 72, 93);
      let gr = c.createLinearGradient(0, 47, 0, 128);
      gr.addColorStop(0, '#2c3041');
      gr.addColorStop(0.58, '#50717a');
      gr.addColorStop(1, '#ffb45e');
      for (let x of [65, 99])
        for (let y of [48, 91]) {
          f(gr, x, y, 28, 37);
          f('#ffdda84d', x + 2, y + 3, 4, 30);
        }
      if (style === 1 || style === 3) {
        for (let x of [38, 139]) beam(x, 35, 15, 104, style === 1 ? '#473c40' : '#efe0b3');
        for (let i = 0; i < 5; i++) beam(39 + 11 * i, 35 - 4 * i, 114 - 22 * i, 6, style === 1 ? '#efbb7f' : '#ebdfce');
        for (let y of [65, 106]) beam(63, y, 67, 4, '#42303a');
        for (let x of [78, 111]) beam(x, 47, 3, 81, '#714836');
      } else if (style === 2) {
        for (const x of [19, 159]) beam(x, 12, 12, 157, '#325150');
        beam(21, 166, 149, 10, '#386967');
        beam(18, 19, 152, 8, '#325150');
        for (let x = 43; x < 157; x += 23) beam(x, 24, 7, 9, '#e2b155');
      } else
        for (let x of [20, 140]) {
          beam(x, 44, 32, 93, shutter);
          for (let y = 53; y < 133; y += 8) f('#23192755', x + 3, y, 25, 3);
          for (let y of [49, 124]) beam(x, y, 31, 5, shutter);
        }
      beam(49, 138, 94, 10, '#dab685');
      f('#54272b46', 54, 149, 84, 7);
      if (rand() < 0.58) {
        beam(57, 143, 78, 15);
        for (let i = 0; i < 50; i++)
          f(pick(['#54672b', '#8b972c', '#68772c', '#bd3829', '#ffb736']), 57 + rand() * 73, 128 + rand() * 14, 8, 8);
      }
    }
    grain(c, 19);
    let mask = canvas(192);
    paint(mask, 'black', 0, 0, 192, 192);
    if (!door) for (let x of [65, 99]) for (let y of [48, 91]) paint(mask, '#ffb455', x, y, 28, 37);
    let m = mat(tex(c), { emissiveMap: tex(mask), emissive: 0xffffff, emissiveIntensity: 0 });
    faces.push(m);
    return m;
  }
  const walls = [
      ['#ffdfa8', '#396965'],
      ['#c16b57', '#35666a'],
      ['#81b5a5', '#8c4231'],
      ['#acb8bd', '#4f643c'],
      ['#f0c992', '#53798a'],
    ].map(([bg, shutter], i) => facade(bg, shutter, false, i)),
    door = facade('#edc38e', '#333', true);
  // Distance in view space is independent of aspect ratio, screen DPI and zoom.
  // An apartment gets a stable light mask from its floor and facade coordinates.
  for (const m of [rock, flat, roofMat, ...faces]) {
    m.customProgramCacheKey = () => (m === door ? 'door' : m.emissiveMap ? 'window' : 'scenery');
    m.onBeforeCompile = (shader) => {
      shader.uniforms.eyeDepth = clipAt;
      shader.fragmentShader =
        'uniform float eyeDepth;\n' +
        shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          `
        #include <clipping_planes_fragment>
        float depth=vViewPosition.z;
        if(depth<eyeDepth-.26){
          vec2 dir=vViewPosition.xy/max(.01,depth);
          float frontal=smoothstep(.22,.94,abs(vNormal.z));
          float extent=mix(mix(.31,.91,frontal),.135,smoothstep(8.,45.,eyeDepth));
          float edge=length((dir-vec2(0.,.11))*vec2(.81,1.)) - extent;
          if(depth<1.38 || edge<0.) discard;
          if(edge<.07 && fract(dot(floor(gl_FragCoord.xy),vec2(.5,.375)))>edge/.07)discard;
        }`,
        );
      if (m.emissiveMap && m !== door)
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <map_fragment>',
            `
        #include <map_fragment>
        vec2 bay=fract(vMapUv);
        vec2 wallCell=floor(vMapUv);
        float curtain=fract(sin(dot(wallCell,vec2(34.15,87.84)))*2614.9);
        if(bay.x>.32&&bay.x<.68&&bay.y>.32&&bay.y<.76){
          if(curtain<.18&&bay.y>.42+curtain*1.65)diffuseColor.rgb=vec3(.22,.086,.041)*(.71+.29*step(.15,fract(bay.y*24.)));
          else if(curtain>.64)diffuseColor.rgb*=vec3(.64,.83,1.14);
        }
      `,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `
        vec2 room=floor(vEmissiveMapUv);
        float seed=fract(sin(dot(room,vec2(17.231,67.721)))*19453.57);
        if(seed<.39&&curtain>.13){
          #include <emissivemap_fragment>
          totalEmissiveRadiance*=mix(vec3(1.,.58,.27),vec3(.95,1.,1.24),seed*2.5);
        }else totalEmissiveRadiance=vec3(0.);
      `,
          );
    };
  }
  let groups = new Map(),
    cell = 0,
    chunked = [];
  function sector(x, z, layer = 0) {
    cell = 1000 * layer;
  }
  function batch(m) {
    let k = m.id * 10000 + cell;
    if (!groups.has(k)) groups.set(k, { m, cell, p: [], c: [], u: [], i: [] });
    return groups.get(k);
  }
  const colors = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, C(c));
    return colors.get(c);
  }
  function poly(m, c, vs, uv) {
    let g = batch(m),
      i = g.p.length / 3,
      cl = color(c);
    for (let j = 0; j < vs.length; j++) {
      g.p.push(...vs[j]);
      g.c.push(cl.r, cl.g, cl.b);
      g.u.push(...(uv?.[j] || [0, 0]));
    }
    g.i.push(i, i + 1, i + 2);
    if (vs.length == 4) g.i.push(i + 2, i + 3, i);
  }
  function quad(m, c, a, b, d, e, w = 1, h = 1) {
    poly(
      m,
      c,
      [a, b, d, e],
      [
        [0, 0],
        [w, 0],
        [w, h],
        [0, h],
      ],
    );
  }
  function flush() {
    for (let g of groups.values()) {
      let geo = new T.BufferGeometry();
      for (let [n, a, k] of [
        ['position', g.p, 3],
        ['color', g.c, 3],
        ['uv', g.u, 2],
      ])
        geo.setAttribute(n, new T.Float32BufferAttribute(a, k));
      geo.setIndex(g.i);
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      let obj = new T.Mesh(geo, floor(g.cell / 1000) == 2 ? canopy : g.m);
      scene.add(obj);
      obj.receiveShadow = true;
      obj.castShadow = g.m != lit;
      obj.userData.layer = floor(g.cell / 1000);
      chunked.push(obj);
    }
    groups.clear();
  }
  const cube = new T.BoxGeometry(),
    ball = new T.DodecahedronGeometry(1, 0),
    pine = new T.ConeGeometry(1, 1, 7).toNonIndexed(),
    oct = new T.OctahedronGeometry(1),
    tmp = V(),
    M = new T.Matrix4(),
    Q = new T.Quaternion(),
    E = new T.Euler();
  function solid(geo, c, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0, m = flat) {
    let g = batch(m),
      i = g.p.length / 3,
      cl = color(c),
      p = geo.attributes.position;
    M.compose(tmp.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), V(w, h, d));
    for (let j = 0; j < p.count; j++) {
      tmp.fromBufferAttribute(p, j).applyMatrix4(M);
      g.p.push(tmp.x, tmp.y, tmp.z);
      g.c.push(cl.r, cl.g, cl.b);
      g.u.push(0, 0);
    }
    if (geo.index) for (let k of geo.index.array) g.i.push(i + k);
    else for (let j = 0; j < p.count; j++) g.i.push(i + j);
  }
  const box = (...a) => solid(cube, ...a),
    orb = (...a) => solid(ball, ...a);
  const center = (r) => [0, 1].map((i) => r.reduce((a, b) => a + b[i], 0) / r.length);
  function edge(a, b) {
    let dx = b[0] - a[0],
      dz = b[1] - a[1],
      l = hypot(dx, dz);
    return [l, dx / l, dz / l, -atan2(dz, dx)];
  }
  function house([r, l, type, name], idx, entryPoint, details, snow) {
    const style = floor(rand() * walls.length),
      metal = [0x398179, 0xc66831, 0xc38d3a, 0x446482, 0x9d3e2e][style];
    let [x, z] = center(r),
      bottom = min(...r.map((p) => height(...p))),
      base = max(...r.map((p) => height(...p))) + 0.17;
    let closest = Infinity,
      front = -1,
      offset = 0;
    for (let j = 0; j < r.length; j++) {
      let a = r[j],
        b = r[(j + 1) % r.length],
        [len, dx, dz] = edge(a, b);
      if (len < 2) continue;
      let t = clamp((entryPoint[0] - a[0]) * dx + (entryPoint[1] - a[1]) * dz, 0, len);
      let d = hypot(a[0] + t * dx - entryPoint[0], a[1] + t * dz - entryPoint[1]);
      if (d < closest) {
        closest = d;
        front = j;
        offset = t;
      }
    }
    let sides = r.map((a, i) => edge(a, r[(i + 1) % r.length])),
      main = sides.reduce((a, b) => (a[0] > b[0] ? a : b)),
      [len, ux, uz, rot] = main;
    let size = type == 'school' ? 3 : clamp(l > 4 ? round(3 + (l - 4) * 0.35) : l, 1, 6),
      hh = 2.84 * size,
      top = base + hh;
    let proj = r.map(([X, Z]) => (X - x) * uz - (Z - z) * ux),
      middle = (max(...proj) + min(...proj)) / 2,
      span = max(1, (max(...proj) - min(...proj)) / 2),
      rh = min([5.4, 1.1, 4, 2.1, 6][style], span * [0.91, 0.24, 0.63, 0.39, 0.86][style]),
      tint = C([0xbb5434, 0x4f616b, 0x3c847f, 0x425983, 0x993c46][style]).lerp(C(0xf4f8ff), snow * 0.95),
      wall = walls[style];
    houses.push({
      r,
      x,
      z,
      top,
      name,
      idx,
      bounds: [
        min(...r.map((p) => p[0])),
        min(...r.map((p) => p[1])),
        max(...r.map((p) => p[0])),
        max(...r.map((p) => p[1])),
      ],
    });
    function ridge(p) {
      return (p[0] - x) * uz - (p[1] - z) * ux - middle;
    }
    function up(p) {
      return top + 0.1 + rh * (1 - abs(ridge(p)) / span);
    }
    sector(x, z);
    for (let ids of T.ShapeUtils.triangulateShape(
      r.map((q) => new T.Vector2(...q)),
      [],
    )) {
      let tri = ids.map((i) => r[i]);
      for (let sign of [1, -1]) {
        let vs = [];
        tri.forEach((p, i) => {
          let b = tri[(i + 1) % 3],
            a1 = sign * ridge(p),
            a2 = sign * ridge(b);
          if (a1 >= 0) vs.push(p);
          if ((a1 > 0 && a2 < 0) || (a1 < 0 && a2 > 0))
            vs.push([mix(p[0], b[0], a1 / (a1 - a2)), mix(p[1], b[1], a1 / (a1 - a2))]);
        });
        if (vs.length >= 3)
          poly(
            roofMat,
            tint,
            vs.map((p) => [p[0], up(p), p[1]]),
            vs.map(([u, v]) => [(u * ux + v * uz) / 4, (u * uz - v * ux) / 4]),
          );
      }
    }
    for (let j = 0; j < r.length; j++) {
      let [L, dx, dz, ang] = sides[j],
        a = r[j],
        b = r[(j + 1) % r.length],
        point = (d, y, o = 0) => [a[0] + dx * d - dz * o, y, a[1] + dz * d + dx * o];
      if (L < 0.01) continue;
      let n = max(1, round(L / [3.7, 2.75, 4.4, 3.2, 3.9][style])),
        w = L / n;
      quad(
        rock,
        0xffffff,
        point(0, bottom - 3),
        point(L, bottom - 3),
        point(L, base),
        point(0, base),
        L / 5,
        (base - bottom + 3) / 5,
      );
      quad(
        L > 1.8 ? wall : flat,
        L > 1.8 ? 0xffffff : 0xba724b,
        point(0, base),
        point(L, base),
        point(L, top),
        point(0, top),
        n,
        size,
      );
      if (L > 1.8) {
        const uv = batch(wall).u,
          shift = abs((idx * 13 + j * 23) % 173);
        for (let i = uv.length - 8; i < uv.length; i += 2) uv[i] += shift;
      }
      let cuts = [0, L],
        d1 = ridge(a),
        d2 = ridge(b);
      if (d1 * d2 < 0) cuts.splice(1, 0, (L * d1) / (d1 - d2));
      for (let k = 1; k < cuts.length; k++) {
        let u = cuts[k - 1],
          v = cuts[k],
          y = up([a[0] + u * dx, a[1] + u * dz]),
          Y = up([a[0] + v * dx, a[1] + v * dz]);
        quad(
          flat,
          [0xe3aa70, 0xb46045, 0x558d7d, 0xafb6c2, 0xdfb57b][style],
          point(u, top),
          point(v, top),
          point(v, Y),
          point(u, y),
        );
        box(
          wood,
          ...point((u + v) / 2, (y + Y) / 2),
          hypot(v - u, Y - y) + 0.26,
          0.22,
          0.46,
          ang,
          0,
          atan2(Y - y, v - u),
        );
      }
      // A single landmark per roof. Keep the outline even in distant sectors.
      if (sides[j] === main && L > 8 && inside(houses.at(-1), x, z) && span > 2.1) {
        const y = up([x, z]);
        if (style === 2 || style === 3) {
          solid(tube, 0x745143, x, y - 0.24, z, 1.41, 3.4, 1.41);
          for (const d of [0.2, 1.31]) solid(tube, gold, x, y + d, z, 1.51, 0.14, 1.51);
          solid(pine, snow > 0.56 ? 0xdbeaf4 : metal, x, y + 2.6, z, 1.98, 2.64, 1.98);
          orb(gold, x, y + 3.99, z, 0.23, 0.33, 0.23);
          box(iron, x, y + 4.55, z, 0.08, 1.1, 0.08);
          box(0xc5482c, x + 0.55, y + 4.86, z, 1.1, 0.48, 0.06);
        } else if (style === 1) {
          solid(tube, teal, x, y + 0.35, z, 1.9, 3.4, 1.9);
          for (const d of [-0.21, 1.93]) solid(tube, 0xcf884a, x, y + d, z, 2, 0.22, 2);
          orb(metal, x, y + 2, z, 1.9, 0.76, 1.9);
          section(0xaf602e, [x, y + 2.65, z], [x, y + 3.52, z], 0.26);
          section(0xaf602e, [x, y + 3.48, z], [x + 2.12, y + 3.48, z], 0.26);
        }
      }
      if (!details) continue;
      // Long facades alternate street-level arcades, striped awnings and vents.
      if (L > 8 && size > 1) {
        const fabric = [0x287a67, 0x964230, 0x99512c, 0x584575, 0x9b3429][style];
        for (let bay = 0; bay < n; bay++) {
          const mid = (bay + 0.5) * w;
          if (j === front && abs(mid - offset) < w * 1.25) continue;
          const variant = abs((bay + j + idx) % 6);
          if (variant === 1 || variant === 2) {
            for (let t = -2; t <= 2; t++) {
              const at = mid + t * w * 0.145,
                stripe = t % 2 ? 0xf9db99 : fabric;
              box(stripe, ...point(at, base + 2.35, 0.49), w * 0.146, 0.12, 1.13, ang, 0.32);
              box(stripe, ...point(at, base + 2.11, 1), w * 0.146, 0.23, 0.09, ang);
            }
          } else if (variant === 4) {
            box(iron, ...point(mid, base + 1.4, 0.07), w * 0.62, 2.25, 0.12, ang);
            for (const sign of [-1, 1])
              box(metal, ...point(mid + sign * w * 0.31, base + 1.4, 0.17), 0.16, 2.42, 0.19, ang);
            for (let k = 0; k < 6; k++)
              box(wood, ...point(mid, base + 0.5 + k * 0.35, 0.19), w * 0.61, 0.18, 0.16, ang, 0.34);
            solid(torus, gold, ...point(mid, base + 1.47, 0.34), 0.56, 0.56, 0.56, ang);
            for (let k = 0; k < 3; k++)
              box(gold, ...point(mid, base + 1.47, 0.34), 1.08, 0.078, 0.084, ang, 0, (k * PI) / 3);
          }
        }
      }
      if (L > 5 && (style === 2 || style === 4)) {
        for (let i = 1; i < n; i += 3) {
          const d = (i + 0.5) * w;
          if (size > 1) {
            const y = base + 2.83;
            box(wood, ...point(d, y, 0.49), w * 0.88, 0.19, 1.06, ang);
            box(metal, ...point(d, y + 0.82, 0.95), w * 0.88, 0.12, 0.14, ang);
            for (let f = -3; f <= 3; f++) box(iron, ...point(d + w * 0.14 * f, y + 0.41, 0.95), 0.066, 0.79, 0.07, ang);
            box(0x536e37, ...point(d, y + 0.82, 1.13), w * 0.52, 0.31, 0.32, ang);
            for (let f = -2; f <= 2; f++)
              orb(f % 2 ? 0xffbe53 : 0xd64b37, ...point(d + 0.32 * f, y + 1, 1.16), 0.15, 0.135, 0.15);
          }
        }
      }
      if (style === 1 && L > 5) {
        const a = point(1.02, base + 0.4, 0.28),
          b = point(1.02, top + 0.55, 0.28);
        section(0xb46a3c, a, b, 0.21);
        section(0xb46a3c, b, point(L - 0.5, top + 0.55, 0.28), 0.21);
        for (let i = 0; i < size; i++)
          section(gold, point(1.02, base + i * 2.84 + 0.7, 0.28), point(1.02, base + i * 2.84 + 0.93, 0.28), 0.26);
        const mid = point(L * 0.5, top - 0.24, 0.38);
        solid(torus, gold, ...mid, 0.81, 0.81, 0.81, ang);
        for (let k = 0; k < 4; k++) box(0xb68746, ...mid, 1.55, 0.085, 0.11, ang, 0, (k * PI) / 4);
      }
      if (L > 2) {
        if (j === front) {
          w = min(3.35, L);
          let d = clamp(offset, w / 2, L - w / 2),
            f = d / w - 0.5,
            entry = height(...point(d, 0)) + 0.05;
          quad(
            door,
            0xffffff,
            point(f * w, entry, 0.055),
            point((f + 1) * w, entry, 0.055),
            point((f + 1) * w, entry + 2.86, 0.055),
            point(f * w, entry + 2.86, 0.055),
          );
          box(0x79402c, ...point(d, entry + 2.72, 0.45), w, 0.16, 1.3, ang, 0.22);
          for (let st = 0; st < 7; st++) {
            const mid = d + ((st - 3) * w) / 7,
              c = st % 2 ? metal : 0xffe3af;
            box(c, ...point(mid, entry + 2.78, 0.52), w / 7 + 0.012, 0.11, 1.36, ang, 0.22);
            box(c, ...point(mid, entry + 2.49, 1.17), w / 7, 0.26, 0.09, ang);
          }
          box(0xa08266, ...point(d, entry - 0.13, 0.45), w * 0.74, 0.34, 1, ang);
          if (L > 13 && d < L - 3) {
            let b = d + w * 0.64;
            box(wood, ...point(b, entry + 3.89, 0.81), 0.14, 0.16, 1.77, ang);
            let flag = idx % 2 ? 0xa73b25 : 0x1b6966;
            box(flag, ...point(b, entry + 2.99, 1), 0.093, 1.66, 1.07, ang);
            box(gold, ...point(b, entry + 2.27, 1), 0.104, 0.093, 1.06, ang);
            box(gold, ...point(b, entry + 3.35, 1), 0.104, 0.079, 1.06, ang);
            solid(oct, 0xffd173, ...point(b, entry + 2.86, 1), 0.103, 0.38, 0.28, ang);
          }
        }
        if (L > 9 && style !== 3)
          for (let dd = 4; dd < L - 1; dd += 22) {
            let p = point(dd, top, -1.62);
            if (!inside(houses[houses.length - 1], p[0], p[2])) continue;
            box(0xa54e33, ...p, 1.05, 4.6, 0.89, ang);
            p[1] += 2.35;
            box(0x583333, ...p, 1.32, 0.32, 1.15, ang);
          }
      }
      sector(x, z, 1);
      if (L > 5 && L < 20 && abs(d1 - d2) > L * 0.65) {
        let ch = L / 2,
          peak = up([a[0] + ch * dx, a[1] + ch * dz]);
        if (peak > top + 1.6) {
          box(wood, ...point(ch, (top + peak) / 2, 0.08), 0.2, peak - top, 0.2, ang);
          for (let m of [-1, 1])
            box(
              wood,
              ...point(ch + m * L * 0.13, top + (peak - top) * 0.34, 0.09),
              hypot(L * 0.26, (peak - top) * 0.67),
              0.15,
              0.18,
              ang,
              0,
              -m * atan2((peak - top) * 0.67, L * 0.26),
            );
        }
      }
      if (L > 2) {
        box(wood, ...point(0, base + hh / 2), 0.28, hh + 0.3, 0.3, ang);
        for (let s = 1; s <= size; s++) box(wood, ...point(L / 2, base + 2.84 * s - 0.055), L, 0.17, 0.22, ang);
        if (L > 6) {
          box(0xb6753f, ...point(0.55, base + hh / 2, 0.22), 0.15, hh, 0.15, ang);
          for (let s = 0; s < size; s++)
            box(0xedb34e, ...point(0.55, base + 2.84 * s + 0.65, 0.22), 0.23, 0.16, 0.22, ang);
        }
      }
      sector(x, z);
    }
  }
  function clockTower(x, z) {
    sector(x, z);
    let y = height(x, z);
    let base = y + 28;
    box(0xe5ac67, x, y + 12, z, 9, 32, 9);
    for (let i of [-4.5, 4.5])
      for (let j of [-4.5, 4.5]) {
        box(0x884331, x + i, y + 14, z + j, 0.84, 30, 0.84);
        solid(pine, teal, x + i, base + 1.6, z + j, 1, 4, 1);
      }
    for (let dy of [-18, -11, -7, -0.5, 0]) box(dy == 0 ? gold : wood, x, base + dy, z, 10.3, 0.46, 10.3);
    solid(pine, teal, x, base + 5, z, 8.5, 11, 8.5);
    solid(pine, 0x236670, x, base + 8, z, 4.4, 11, 4.4);
    box(gold, x, base + 14, z, 0.27, 5, 0.27);
    orb(gold, x, base + 16, z, 1, 1, 1);
    for (let k = 0; k < 4; k++) {
      let a = (k * PI) / 2;
      function at(u, v, d = 4.62) {
        return [x + sin(a) * d + cos(a) * u, base - 3.85 + v, z + cos(a) * d - sin(a) * u];
      }
      for (let [r, c, l] of [
        [3.1, wood, 4.56],
        [2.91, gold, 4.67],
        [2.55, 0xffe0a1, 4.79],
      ])
        solid(new T.CylinderGeometry(r, r, 0.2, 28), c, ...at(0, 0, l), 1, 1, 1, a, PI / 2);
      for (let i = 0; i < 12; i++)
        box(
          wood,
          ...at(sin((i * PI) / 6) * 2.12, cos((i * PI) / 6) * 2.12, 4.93),
          0.13,
          0.45,
          0.12,
          a,
          0,
          (-i * PI) / 6,
        );
      for (let t of [1, -0.8]) box(iron, ...at(0.86 * sin(t), 0.86 * cos(t), 5), 0.18, 1.94, 0.17, a, 0, -t);
      for (let i of [-2, 0, 2]) box(0x3f5154, ...at(i, -10), 1, 4, 0.28, a);
    }
  }
  function tree(x, z, snow = 0) {
    let s = 0.62 + rand() * 0.51,
      h = height(x, z),
      c = pick([0x769334, 0x88aa33, 0x577d39, 0x638433, 0x9ca934, 0x417045, 0x7b9631, 0x9aab40, 0xbc8730]);
    if (snow > 0.18) c = C(c).lerp(C(0xc2d8df), snow * 0.59);
    sector(x, z, 2);
    box(0x62412d, x, h + 1.88 * s, z, 0.52 * s, 4.9 * s, 0.49 * s, rand() * 3, 0, 0.08);
    for (let k of [-1, 1])
      box(0x6a4328, x + k * 0.62 * s, h + 3.16 * s, z, 0.26 * s, 1.7 * s, 0.24 * s, 0, 0.12, -k * 0.68);
    if (rand() < 0.15) {
      for (let i = 0; i < 3; i++)
        solid(pine, c, x, h + (3.4 + 1.56 * i) * s, z, (2.3 - 0.43 * i) * s, 4.9 * s, (2.3 - 0.43 * i) * s, rand() * 7);
      return;
    }
    let t = rand() * 6.28;
    for (let i = 0; i < 3; i++) {
      let a = t + 2.1 * i,
        b = 1.38 * s;
      orb(
        C(c).multiplyScalar(0.77 + rand() * 0.31),
        x + b * sin(a),
        h + (4.2 + rand()) * s,
        z + b * cos(a),
        2.08 * s,
        2.1 * s,
        2.07 * s,
        a,
        0.23,
      );
    }
    if (snow > 0.35) orb(0xe3edf7, x, h + 7.61 * s, z, 2.18 * s, 1.15 * s, 2.18 * s);
    orb(C(c).multiplyScalar(1.19), x, h + 6.37 * s, z, 2.55 * s, 2.1 * s, 2.59 * s, t, 0.3);
  }
  let lampList = [];
  function lamp(x, z) {
    sector(x, z, 1);
    let y = height(x, z);
    const on = abs(sin(x * 1.17 + z * 0.91)) > 0.26;
    if (on) lampList.push([x, y + 3.46, z]);
    box(iron, x, y + 1.6, z, 0.13, 3.54, 0.13);
    box(iron, x, y + 0.3, z, 0.39, 0.79, 0.39);
    for (let d of [0.7, 2.4, 2.93, 3.8]) box(gold, x, y + d, z, 0.25, 0.13, 0.25);
    box(iron, x, y + 3.01, z, 0.57, 0.11, 0.57);
    box(on ? 0xffcd6a : 0x42545b, x, y + 3.39, z, 0.44, 0.69, 0.44, 0, 0, 0, on ? lit : flat);
    for (let dx of [-0.24, 0.24]) for (let dz of [-0.24, 0.24]) box(iron, x + dx, y + 3.39, z + dz, 0.052, 0.74, 0.052);
    solid(pine, 0x296067, x, y + 3.94, z, 0.56, 0.52, 0.56);
    orb(gold, x, y + 4.25, z, 0.098, 0.16, 0.098);
  }
  const matCache = new Map();
  function part(parent, shape, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    if (!matCache.has(c)) matCache.set(c, new T.MeshLambertMaterial({ color: c, flatShading: true }));
    let o = new T.Mesh(shape, matCache.get(c));
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(rx, ry, rz);
    parent.add(o);
    return o;
  }
  function group(parent, x = 0, y = 0, z = 0) {
    let a = new T.Group();
    a.position.set(x, y, z);
    parent.add(a);
    return a;
  }
  const disk = new T.CylinderGeometry(1, 1, 1, 16),
    torus = new T.TorusGeometry(1, 0.13, 6, 24);
  // Rigid parts share one coloured mesh per joint. The existing polygon batcher
  // is empty between tiles, so this needs no additional geometry library.
  const rigidMat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const pedestrianMat = rigidMat.clone();
  const strideClock = { value: 0 };
  pedestrianMat.onBeforeCompile = (shader) => {
    shader.uniforms.walkTime = strideClock;
    shader.vertexShader =
      'uniform float walkTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      if(position.y<.45&&abs(position.x)<.31){
        float stride=sin(walkTime*5.2)*sign(position.x);
        transformed.z+=.17*stride*(1.-position.y*2.);
        transformed.y+=.087*max(stride,0.);
      }
    `,
      );
  };
  const templates = new Map();
  function pack(joint, kind) {
    const parts = joint.children.filter((o) => o.isMesh);
    if (parts.length < 2) return;
    const cached = templates.get(kind);
    joint.remove(...parts);
    if (cached) {
      joint.add(new T.Mesh(cached, rigidMat));
      return;
    }
    sector(0, 0);
    for (const o of parts) {
      const { x, y, z } = o.rotation.clone().reorder('YXZ');
      solid(o.geometry, o.material.color, ...o.position, ...o.scale, y, x, z);
    }
    const g = groups.values().next().value;
    const mesh = new T.BufferGeometry();
    mesh.setAttribute('position', new T.Float32BufferAttribute(g.p, 3));
    mesh.setAttribute('color', new T.Float32BufferAttribute(g.c, 3));
    mesh.setIndex(g.i);
    mesh.computeVertexNormals();
    groups.clear();
    if (kind) templates.set(kind, mesh);
    joint.add(new T.Mesh(mesh, rigidMat));
  }
  function hero() {
    let root = group(scene),
      body = group(root),
      head = group(body, 0, 1.51, -0.02),
      arms = [],
      legs = [],
      blue = 0x156173,
      brown = 0x5b3126,
      skin = 0xf5ab72,
      hair = 0x803022,
      red = 0xe8351a;
    head.scale.set(0.86, 0.91, 0.86);
    part(body, ball, blue, 0, 0.92, 0, 0.34, 0.44, 0.245);
    part(body, cube, blue, 0, 0.75, 0, 0.53, 0.27, 0.39);
    part(body, cube, brown, 0, 0.785, 0, 0.57, 0.102, 0.41);
    part(body, cube, gold, 0, 0.785, -0.212, 0.12, 0.099, 0.034);
    part(head, ball, skin, 0, 0, -0.045, 0.395, 0.393, 0.388);
    part(head, ball, hair, 0, 0.177, 0.084, 0.459, 0.376, 0.439, 0.1, 0.4);
    for (let j = 0; j < 11; j++) {
      let t = (j * 2 * PI) / 11;
      part(
        head,
        oct,
        [0x983020, 0xa84417, 0xc05b1d, 0x9d361a][j % 4],
        sin(t) * 0.335,
        0.135 + 0.07 * rand() - 0.17 * cos(t),
        cos(t) * 0.326,
        0.167,
        0.224 + rand() * 0.112,
        0.158,
        0.22,
        t,
        0.34,
      );
    }
    for (let j = 0; j < 7; j++)
      part(
        head,
        oct,
        pick([0xd96d29, 0xb43e16, 0xf59035]),
        rand() * 0.4 - 0.2,
        0.393 + rand() * 0.072,
        rand() * 0.35 - 0.18,
        0.132,
        0.219,
        0.119,
        0.45,
        j,
        0.63,
      );
    // Pilot goggles, loose forelock, stepped locks and a side braid.
    part(head, disk, brown, 0, 0.196, 0.059, 0.492, 0.093, 0.466);
    for (const a of [-1, 1]) {
      part(head, torus, gold, 0.17 * a, 0.2, -0.37, 0.158, 0.158, 0.158, 0, -0.32 * a);
      part(head, disk, 0x194358, 0.17 * a, 0.2, -0.37, 0.145, 0.05, 0.145, PI / 2, -0.33 * a);
      part(head, cube, 0x8eeade, 0.17 * a - 0.02, 0.241, -0.411, 0.078, 0.043, 0.031);
      part(head, cube, 0xffddb5, a * 0.14 - 0.016, -0.02, -0.409, 0.027, 0.032, 0.016);
      part(head, cube, 0xbf603f, a * 0.236, -0.127, -0.313, 0.075, 0.026, 0.046, 0, -0.47 * a);
      part(head, oct, skin, 0.395 * a, -0.009, 0.025, 0.113, 0.135, 0.091, 0, 0, -0.62 * a);
      part(head, torus, gold, 0.42 * a, -0.122, 0.046, 0.054, 0.062, 0.047, 0, 1.3);
      for (let j = 0; j < 4; j++) {
        part(
          head,
          cube,
          [0xb8401c, 0xcc5a21, 0xe57a2f, 0xa73a16][j],
          a * (0.068 + j * 0.088),
          0.037 + 0.024 * j,
          0.469 - 0.018 * j * j,
          0.112,
          0.37 - 0.035 * j,
          0.12,
          0.19,
          0.15 * a * j,
          0.15 * a,
        );
      }
      part(body, oct, blue, 0.193 * a, 0.595, 0.132, 0.216, 0.327, 0.17, 0.13, 0, 0.24 * a);
      part(body, cube, 0xeaac42, 0.233 * a, 0.488, 0.242, 0.193, 0.038, 0.045, 0.02, 0, 0.28 * a);
      part(body, cube, brown, 0.145 * a, 0.96, -0.221, 0.076, 0.409, 0.06, 0, 0, 0.53 * a);
    }
    part(head, oct, 0xdc6424, -0.14, 0.49, 0.111, 0.111, 0.325, 0.125, 0.59, 0, 0.9);
    part(head, oct, 0xfaa03d, -0.04, 0.51, 0.105, 0.07, 0.224, 0.103, 0.33, 0, 0.39);
    for (let i = 0; i < 4; i++)
      part(head, ball, i === 2 ? gold : 0xa84520, 0.31 + i * 0.038, -0.135 - i * 0.088, 0.31, 0.095, 0.092, 0.093);
    part(body, ball, red, 0, 1.163, -0.017, 0.394, 0.156, 0.321);
    let tail = group(body, -0.23, 1.18, 0.23);
    part(tail, cube, red, -0.18, 0.014, 0.134, 0.43, 0.134, 0.091, 0.18, 0.61, -0.18);
    part(tail, cube, red, -0.435, 0.058, 0.259, 0.26, 0.115, 0.074, 0, 0.3, -0.24);
    part(tail, cube, 0xfa7526, -0.62, 0.092, 0.279, 0.23, 0.112, 0.046, 0, 0, -0.1);
    part(tail, cube, 0xb32019, -0.37, -0.083, 0.225, 0.465, 0.064, 0.05, 0, 0.34, 0.14);
    part(tail, cube, 0xffbc46, -0.554, 0.086, 0.3, 0.043, 0.119, 0.052, 0, 0, -0.105);
    for (let s of [-1, 1]) {
      part(head, ball, 0x211e2c, s * 0.143, -0.04, -0.376, 0.043, 0.073, 0.034);
      part(head, ball, skin, s * 0.369, -0.042, 0, 0.074, 0.104, 0.063);
      let arm = group(body, s * 0.317, 1.09, 0);
      arms.push(arm);
      part(arm, ball, blue, 0, -0.166, 0, 0.105, 0.215, 0.126);
      part(arm, ball, gold, 0, -0.023, 0, 0.153, 0.104, 0.168);
      part(arm, ball, brown, 0, -0.375, -0.049, 0.108, 0.154, 0.12);
      part(arm, disk, 0xba7136, 0, -0.29, -0.023, 0.108, 0.086, 0.117);
      let leg = group(body, s * 0.147, 0.642, 0);
      legs.push(leg);
      part(leg, ball, 0x36324b, 0, -0.215, 0, 0.119, 0.234, 0.14);
      part(leg, disk, brown, 0, -0.444, -0.031, 0.111, 0.266, 0.132);
      part(leg, ball, 0x813e24, 0, -0.545, -0.075, 0.149, 0.112, 0.206);
      part(leg, cube, 0x30222b, 0, -0.613, -0.071, 0.254, 0.074, 0.356);
      part(leg, disk, 0xac5528, 0, -0.337, -0.016, 0.132, 0.087, 0.145);
    }
    {
      part(body, disk, 0x478384, 0, 0.732, 0.391, 0.089, 0.631, 0.089, 0, 0, PI / 2);
      for (const d of [-1, 1]) part(body, disk, 0x552c22, d * 0.193, 0.735, 0.39, 0.096, 0.047, 0.096, 0, 0, PI / 2);
      part(body, disk, gold, -0.295, 0.928, 0.278, 0.078, 0.207, 0.078);
      part(body, ball, 0x77cabc, -0.294, 0.915, 0.28, 0.086, 0.074, 0.086);
      part(body, cube, 0x542a24, 0, 0.943, 0.259, 0.522, 0.55, 0.233);
      part(body, cube, 0xa7582b, 0, 0.946, 0.308, 0.494, 0.5, 0.186);
      part(body, cube, 0xc07937, 0, 1.074, 0.34, 0.538, 0.208, 0.172);
      for (let s of [-1, 1]) part(body, cube, brown, s * 0.195, 0.957, 0.412, 0.048, 0.449, 0.037);
      part(body, disk, 0x263e47, 0, 0.969, 0.438, 0.144, 0.034, 0.144, PI / 2);
      part(body, torus, 0xffbe47, 0, 0.969, 0.463, 0.142, 0.142, 0.142);
      for (let a of [0, PI / 2]) part(body, oct, 0xffcf5a, 0, 0.969, 0.477, 0.039, 0.127, 0.02, 0, 0, a);
    }
    let shade = part(root, disk, 0x33172a, 0, 0.046, 0, 0.516, 0.015, 0.394);
    shade.material = new T.MeshBasicMaterial({ transparent: true, opacity: 0.32, color: 0x30152d, depthWrite: false });
    for (const joint of [body, head, tail, ...arms, ...legs]) pack(joint);
    return { root, body, head, tail, arms, legs, shade };
  }
  function animate(h, t, s) {
    let v = sin(t) * s;
    h.arms[0].rotation.x = v * 0.84 - 0.11;
    h.arms[1].rotation.x = -v * 0.84 - 0.11;
    h.legs[0].rotation.x = -v * 0.75;
    h.legs[1].rotation.x = v * 0.75;
    h.body.position.y = 0.018 + abs(v) * 0.105 + 0.018 * sin(t * 0.4);
    h.body.rotation.x = -s * 0.12;
    h.tail.rotation.x = 0.25 * sin(t * 1.1);
    h.tail.rotation.z = 0.17 * sin(t * 0.71) - 0.22;
    h.tail.rotation.y = 0.26 * cos(t * 0.7) + 0.24 + s * 0.32;
    h.head.rotation.y = sin(t * 0.38) * 0.071;
  }
  const player = hero();
  const armour = group(player.body);
  part(armour, cube, 0x446176, 0, 0.966, 0, 0.61, 0.28, 0.46);
  for (const d of [-1, 1]) part(armour, cube, gold, d * 0.197, 0.98, -0.239, 0.045, 0.29, 0.042);
  const helm = group(player.head);
  part(helm, ball, 0x42526a, 0, 0.24, 0.02, 0.57, 0.53, 0.53);
  part(helm, disk, gold, 0, 0.078, 0.01, 0.552, 0.097, 0.526);
  part(helm, oct, 0xf7902e, 0, 0.69, 0.083, 0.086, 0.25, 0.27);
  const boots = player.legs.map((leg) => part(leg, cube, gold, 0, -0.413, -0.019, 0.269, 0.08, 0.314));
  pack(armour);
  pack(helm);
  const prompt = document.createElement('span');
  prompt.style.cssText =
    'position:absolute;left:0;top:0;pointer-events:none;color:#fff4c9;font:600 14px system-ui;text-shadow:0 1px 3px #000;background:#172333dd;padding:3px 8px;border-radius:4px;white-space:nowrap;max-width:45%;overflow:hidden;text-overflow:ellipsis';
  prompt.hidden = true;
  const danger = prompt.cloneNode();
  danger.style.background = '#6d2221eb';
  danger.style.fontSize = '12px';
  container.append(prompt, danger);
  const avatarLight = new T.PointLight(0xffcc88, 0, 4.7);
  scene.add(avatarLight);
  function inside(h, x, z, pad = 0) {
    let b = h.bounds;
    if (x < b[0] - pad || x > b[2] + pad || z < b[1] - pad || z > b[3] + pad) return false;
    let r = h.r,
      v = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      let [a, b] = r[i],
        [c, d] = r[j],
        u = c - a,
        w = d - b;
      if (b > z != d > z && x < a + (u * (z - b)) / w) v = !v;
      if (pad) {
        let k = clamp(((x - a) * u + (z - b) * w) / (u * u + w * w), 0, 1);
        if ((x - a - k * u) ** 2 + (z - b - k * w) ** 2 < pad * pad) return true;
      }
    }
    return v;
  }
  // Indexed by map cells. Each cell owns its meshes and road mask, but shares
  // atlases, avatar parts and shaders. World coordinates remain in CityMap.
  const tiles = new Map(),
    foliage = new Map(),
    grassTime = { value: 0 },
    walker = { value: new T.Vector2() },
    blades = mat(null);
  blades.onBeforeCompile = (s) => {
    s.uniforms.clock = grassTime;
    s.uniforms.walker = walker;
    s.vertexShader =
      'uniform float clock;uniform vec2 walker;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 vec2 radial=position.xz-walker; float bend=1.-smoothstep(.0,1.05,length(radial));
 transformed.xz+=uv.y*(radial*bend*.87+vec2(.055*sin(clock*1.6+position.x*1.2+position.z*.6),.02));
 transformed.y-=uv.y*.19*bend;`,
      );
  };
  const tube = new T.CylinderGeometry(1, 1, 1, 8, 1, false);
  function section(c, a, b, r) {
    const v = V(...b).sub(V(...a)),
      l = v.length();
    if (l < 0.001) return;
    const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), v.normalize()), 'YXZ');
    solid(tube, c, ...a.map((q, i) => (q + b[i]) / 2), r, l, r, e.y, e.x, e.z);
  }
  function pipes(line, bounds, owns, roads, segments) {
    const paths = ruryPrzyUlicy(
      line.pts,
      line.id,
      max(line.width, 3 * P) + 3 * P,
      (x, y, r = 4) => city.isFree(x, y, r, r) && !roads.some((q) => distToPolyline(q.pts, x, y) < q.width / 2 + r),
      500 * P,
      bounds,
    );
    for (let { pts } of paths) {
      let prev = null;
      for (let i = 0; i < pts.length; i += 2) {
        let x = X(pts[i]),
          z = Z(pts[i + 1]),
          last = i + 2 === pts.length;
        if (prev && !last && hypot(prev[0] - x, prev[2] - z) < 3.8) continue;
        const y = height(x, z),
          end = [x, y + 0.91, z];
        if (prev && owns((prev[0] + x) / 2, (prev[2] + z) / 2)) {
          sector(x, z, 1);
          segments.push([prev, end]);
          const decor = (Math.imul(line.id, 1531) >>> 0) % 5;
          if (decor === 1 || decor === 3) {
            const c = decor === 1 ? 0x78442c : 0x2d5157;
            box(c, x, y + 0.44, z, 0.19, 1.16, 0.19);
            solid(pine, decor === 1 ? 0x975032 : gold, x, y + 1.09, z, 0.2, 0.24, 0.2);
            for (const drop of [0.15, 0.52])
              section(c, [prev[0], prev[1] - drop, prev[2]], [x, end[1] - drop, z], 0.072);
            if (decor === 3)
              for (let t of [0.2, 0.4, 0.6, 0.8]) {
                const q = end.map((v, k) => mix(prev[k], v, t));
                box(iron, q[0], q[1] - 0.31, q[2], 0.067, 0.87, 0.067);
                solid(oct, gold, q[0], q[1] + 0.13, q[2], 0.086, 0.16, 0.086);
              }
            prev = end;
            continue;
          }
          section(0xb56338, prev, end, 0.153);
          section(0x397778, [prev[0], prev[1] - 0.4, prev[2]], [x, y + 0.51, z], 0.085);
          section(iron, [x, y - 0.22, z], end, 0.109);
          section(0x634231, [x, y - 0.1, z], [x, y + 0.21, z], 0.26);
          section(gold, [x, y + 0.16, z], [x, y + 0.24, z], 0.28);
          orb(0xbc663a, ...end, 0.18, 0.18, 0.18);
          for (let t of [0.09, 0.91]) {
            let p = (f) => end.map((q, i) => mix(prev[i], q, f));
            section(0xe5a945, p(t - 0.024), p(t + 0.024), 0.204);
          }
          if (i % 10 === 0) {
            section(gold, end, [x, y + 1.26, z], 0.08);
            solid(torus, 0xb32c1c, x, y + 1.29, z, 0.31, 0.31, 0.31, 0, PI / 2);
            box(iron, x, y + 1.29, z, 0.58, 0.04, 0.05);
            box(iron, x, y + 1.29, z, 0.05, 0.04, 0.58);
          }
        }
        prev = end;
      }
    }
  }
  const lampsNear = Array.from({ length: 6 }, () => V(0, -500, 0));
  function makeTile(i, j, detail) {
    const sx = i * S,
      sz = j * S,
      x0 = ox + sx * P,
      y0 = oy + sz * P,
      x1 = x0 + S * P,
      y1 = y0 + S * P;
    const owns = (x, z) => floor(x / S) === i && floor(z / S) === j;
    const box = { x0: x0 - 20 * P, y0: y0 - 20 * P, x1: x1 + 20 * P, y1: y1 + 20 * P };
    const { lines, buildings, areas } = city.query(box),
      roads = lines.filter((l) => ROAD_KINDS.has(l.kind));
    const mask = canvas(256),
      season = mapView.poraW(x0, y0),
      snow = mapView.sniegW(x0, y0);
    mask.scale(256 / (P * S), 256 / (P * S));
    mask.translate(-x0, -y0);
    paint(mask, 'black', x0, y0, S * P, S * P);
    function path(pts) {
      mask.beginPath();
      for (let i = 0; i < pts.length; i += 2) mask.lineTo(pts[i], pts[i + 1]);
    }
    for (let a of areas)
      if (['water', 'river', 'lake', 'pond'].includes(a.kind)) {
        path(a.rings[0]);
        mask.fillStyle = '#00f';
        mask.fill();
      }
    mask.lineJoin = mask.lineCap = 'round';
    for (let l of roads) {
      path(l.pts);
      mask.strokeStyle = '#fff';
      mask.lineWidth = l.width;
      mask.stroke();
    }
    for (let b of buildings) {
      path(b.rings[0]);
      mask.fillStyle = '#fff';
      mask.fill();
    }
    let bitmap = mask.getImageData(0, 0, 256, 256).data;
    let clear = (x, z) => {
      if (x < sx || x >= sx + S || z < sz || z >= sz + S) return false;
      let k = (floor(((x - sx) * 256) / S) + 256 * floor(((z - sz) * 256) / S)) * 4;
      return bitmap[k] < 40 && bitmap[k + 2] < 40;
    };
    const maskTex = tex(mask);
    maskTex.colorSpace = T.NoColorSpace;
    maskTex.wrapS = maskTex.wrapT = T.ClampToEdgeWrapping;
    let terrainMat = new T.MeshLambertMaterial({ map: gtex, vertexColors: true });
    terrainMat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, {
        road: { value: pathTex },
        layers: { value: maskTex },
        origin: { value: new T.Vector2(sx, sz) },
        lamps: { value: lampsNear },
        night: { value: ambientNight },
        snow: { value: snow },
        tone: { value: C(season === 'jesien' ? 0xffbf61 : season === 'zima' ? 0xe3cc97 : 0xffffff) },
      });
      s.fragmentShader =
        'uniform sampler2D road,layers;uniform vec2 origin;uniform float night,snow;uniform vec3 lamps[6],tone;\n' +
        s.fragmentShader
          .replace(
            '#include <map_fragment>',
            `vec4 l=texture2D(layers,vMapUv);
 vec3 turf=texture2D(map,vMapUv*16.).rgb*tone;
 vec3 street=texture2D(road,vMapUv*18.).rgb;
 vec3 land=mix(turf,street,smoothstep(.15,.83,l.r));
 land=mix(land,vec3(.85,.91,1.),snow*(1.-l.r*.61));
 diffuseColor.rgb*=mix(land,vec3(.08,.38,.55),max(l.b-l.r,0.));`,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `if(night>.05){vec2 at=origin+vec2(vMapUv.x,1.-vMapUv.y)*80.; for(int k=0;k<6;k++){vec2 d=lamps[k].xz-at;totalEmissiveRadiance+=night*vec3(.47,.22,.047)*exp(-dot(d,d)*.11);}}`,
          );
    };
    const geo = new T.PlaneGeometry(S, S, 32, 32);
    geo.rotateX(-PI / 2);
    geo.translate(sx + S / 2, 0, sz + S / 2);
    const pos = geo.attributes.position,
      cols = [];
    for (let k = 0; k < pos.count; k++) {
      let x = pos.getX(k),
        z = pos.getZ(k);
      pos.setY(k, height(x, z));
      let v = 0.92 + 0.07 * sin(x * 0.31 + z * 0.13) + 0.06 * sin(z * 0.46);
      cols.push(v, v, v);
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    let land = new T.Mesh(geo, terrainMat);
    land.receiveShadow = true;
    scene.add(land);
    houses.length = 0;
    chunked = [];
    lampList = [];
    for (let b of buildings) {
      if (b.open || !owns(X((b.x0 + b.x1) / 2), Z((b.y0 + b.y1) / 2))) continue;
      let r = [],
        pts = b.rings[0];
      for (let k = 0; k < pts.length; k += 2) {
        let x = X(pts[k]),
          z = Z(pts[k + 1]);
        if (!r.length || hypot(x - r.at(-1)[0], z - r.at(-1)[1]) > 0.19) r.push([x, z]);
      }
      if (r.length > 2 && hypot(r[0][0] - r.at(-1)[0], r[0][1] - r.at(-1)[1]) < 0.2) r.pop();
      if (r.length < 3) continue;
      if (T.ShapeUtils.area(r.map((q) => new T.Vector2(...q))) > 0) r.reverse();
      state = (Math.imul(b.seed || b.id || round(pts[0]), 2654435761) ^ Math.imul(round(pts[1]), 31337)) >>> 0;
      let d = city.entranceOf(b);
      house([r, b.levels || 2, '', b.name], b.id, [X(d.x), Z(d.y)], detail, snow);
      if (b.levels >= 9 && b.id % 5 === 0) clockTower(...center(r));
    }
    const segments = [],
      paths = [];
    if (detail) {
      for (let road of roads) {
        if (road.bridge || !['minor', 'medium', 'service', 'major', 'pedestrian', 'path'].includes(road.kind)) continue;
        if (road.kind !== 'major' && road.kind !== 'path') pipes(road, box, owns, roads, segments);
        let left = 6,
          side = road.id % 2 ? 1 : -1;
        for (let k = 2; k < road.pts.length; k += 2) {
          let a = [X(road.pts[k - 2]), Z(road.pts[k - 1])],
            b = [X(road.pts[k]), Z(road.pts[k + 1])],
            [l, u, v] = edge(a, b);
          if (l === 0) continue;
          // Walkers use a short, free stretch of an actual street.
          if (l > 6 && buildings.length > 0) {
            for (let d = 0; d < l - 5; d += 25) {
              const span = min(24, l - d),
                offset = side * min(1.35, (road.width / P) * 0.28);
              const x = a[0] + u * (d + span * 0.5) - v * offset,
                z = a[1] + v * (d + span * 0.5) + u * offset;
              if (!owns(x, z)) continue;
              const half = span * 0.43;
              let free = true;
              for (let j = -half; j <= half + 0.1; j += 1.3)
                if (!city.isFree(ox + (x + u * j) * P, oy + (z + v * j) * P, 1, 1)) {
                  free = false;
                  break;
                }
              if (free) paths.push({ x, z, u, v, half, seed: abs((Math.imul(road.id, 137) + k * 127 + d * 53) % 997) });
            }
          }
          if (road.kind === 'path') continue;
          let d = (road.width / 2 / P + 0.61) * side;
          while (left < l) {
            let x = a[0] + u * left - v * d,
              z = a[1] + v * left + u * d;
            if (owns(x, z) && clear(x, z) && !lampList.some((p) => hypot(p[0] - x, p[2] - z) < 10)) lamp(x, z);
            left += 22;
          }
          left -= l;
        }
      }
    }
    // Far silhouettes are scenery only. Close trunks come from the game's actual collision/harvest grid.
    state = (i * 52627 + j * 25739 + 15331) >>> 0;
    if (!detail)
      for (let k = 0; k < 18; k++) {
        let x = sx + rand() * S,
          z = sz + rand() * S;
        if (clear(x, z)) tree(x, z, snow);
      }
    flush();
    const objects = chunked,
      lights = lampList;
    return {
      i,
      j,
      detail,

      segments,
      paths,
      objects,
      lights,
      box,
      clear,
      revision: city.terrain?.revision,
      snow,
      dispose() {
        scene.remove(land);
        geo.dispose();
        terrainMat.dispose();
        maskTex.dispose();
        for (let o of objects) {
          scene.remove(o);
          o.geometry.dispose();
        }
      },
    };
  }
  let nextTreeSurvey = 0;
  let lastCell = '',
    todo = [],
    nextSurvey = 0,
    lastTrees = '',
    treeObjects = [],
    lights = [];
  const stopTiles = city.onTile((b) => {
    for (let t of tiles.values())
      if (b.x1 >= t.box.x0 && b.y1 >= t.box.y0 && b.x0 <= t.box.x1 && b.y0 <= t.box.y1) t.dirty = true;
    lastCell = '';
  });
  function updateWorld(x, z, now) {
    let i = floor(x / S),
      j = floor(z / S),
      key = i + ',' + j;
    if (key !== lastCell || now > nextSurvey) {
      lastCell = key;
      nextSurvey = now + 1800;
      todo = [];
      for (let [k, t] of tiles)
        if (max(abs(t.i - i), abs(t.j - j)) > 4) {
          t.dispose();
          tiles.delete(k);
        }
      for (let a = i - 4; a <= i + 4; a++)
        for (let b = j - 4; b <= j + 4; b++) {
          let k = a + ',' + b,
            d = hypot(a + 0.5 - x / S, b + 0.5 - z / S),
            t = tiles.get(k),
            detail = max(abs(a - i), abs(b - j)) <= 1;
          if (d > 4.65) continue;
          if (
            !t ||
            t.dirty ||
            t.detail !== detail ||
            t.revision !== city.terrain?.revision ||
            abs(t.snow - mapView.sniegW(ox + a * S * P, oy + b * S * P)) > 0.1
          )
            todo.push({ k, a, b, d, detail });
        }
      todo.sort((a, b) => a.d - b.d);
    }
    if (todo.length) {
      let { k, a, b, detail } = todo.shift();
      tiles.get(k)?.dispose();
      let tile = makeTile(a, b, detail);
      tiles.set(k, tile);
      for (const [key, p] of foliage) {
        if (p.i * 12 > (a + 1) * S || p.j * 12 > (b + 1) * S || (p.i + 1) * 12 < a * S || (p.j + 1) * 12 < b * S)
          continue;
        if (p.mesh) {
          scene.remove(p.mesh);
          p.mesh.geometry.dispose();
        }
        foliage.delete(key);
      }

      lights = [];
      for (let t of tiles.values())
        if (t.detail) {
          lights.push(...t.lights);
        }
      if (detail) renderer.shadowMap.needsUpdate = true;
    }
    if (now < nextTreeSurvey) return;
    nextTreeSurvey = now + 380;
    const local = mapView.korony.blisko(actor.x, actor.y, P * 95);
    const sig = round(mapView.sniegW(actor.x, actor.y) * 10) + '|' + local.map(({ t }) => t.x + '_' + t.y).join(',');
    if (lastTrees !== sig) {
      lastTrees = sig;
      for (let o of treeObjects) {
        scene.remove(o);
        o.geometry.dispose();
      }
      chunked = [];
      for (let { t } of local) {
        let x = X(t.x / GEN_DOTS),
          z = Z(t.y / GEN_DOTS);
        state = (t.x * 567 + t.y) >>> 0;
        if (t.g.startsWith('krzak')) {
          sector(x, z, 2);
          orb(0x628331, x, height(x, z) + 0.39, z, 0.91, 0.7, 0.87);
        } else tree(x, z, mapView.sniegW(t.x / GEN_DOTS, t.y / GEN_DOTS));
      }
      flush();
      treeObjects = chunked;
      renderer.shadowMap.needsUpdate = true;
    }
  }
  const rings = Array.from({ length: 25 }, (_, i) => [(i % 5) - 2, floor(i / 5) - 2]).sort(
    ([x, y], [a, b]) => x * x + y * y - a * a - b * b,
  );
  function meadow(x, z) {
    const a = floor(x / 12),
      b = floor(z / 12);
    for (const [k, p] of foliage)
      if (max(abs(p.i - a), abs(p.j - b)) > 2) {
        if (p.mesh) {
          scene.remove(p.mesh);
          p.mesh.geometry.dispose();
        }
        foliage.delete(k);
      }
    for (const [di, dj] of rings) {
      const i = a + di,
        j = b + dj;
      let key = i + ':' + j;
      if (foliage.has(key)) continue;
      state = (i * 22497 + j * 8843) >>> 0;
      sector(0, 0, 1);
      for (let k = 0; k < 157; k++) {
        let u = i * 12 + 12 * rand(),
          v = j * 12 + 12 * rand(),
          t = tiles.get(floor(u / S) + ',' + floor(v / S));
        if (!t || !t.clear(u, v)) continue;
        const wild = sin(0.44 * u + sin(0.18 * v)) + cos(0.51 * v + sin(0.34 * u)) + 0.4 * sin(0.93 * (u + v));
        const thick = wild > 0.76,
          winter = t.snow > 0.42;
        if ((winter && (!thick || k % 3)) || (!thick && k > 95)) continue;
        for (let f = 0; f < (thick ? 11 : 6); f++) {
          let A = u + rand() - 0.5,
            D = v + rand() - 0.5,
            Y = height(A, D) - 0.07,
            L = (thick ? 0.79 + rand() * 0.83 : 0.37 + rand() * 0.49) * (winter ? 0.64 : 1);
          if (!t.clear(A, D)) continue;
          const lean = (rand() - 0.5) * 0.49;
          poly(
            blades,
            winter
              ? pick([0x957649, 0xb9a777])
              : thick
                ? pick([0x356531, 0x537831, 0x739536, 0x94b336])
                : pick([0x759234, 0x7d9427, 0xa7b64e]),
            [
              [A - 0.066, Y, D],
              [A + 0.074, Y, D + 0.05],
              [A + lean, Y + L, D - 0.052],
            ],
            [
              [0, 0],
              [0, 0],
              [0, 1],
            ],
          );
          if (!winter && f === 0 && rand() < 0.32)
            solid(
              oct,
              pick([0xffc635, 0xfff0bc, 0xf17232]),
              A + lean,
              Y + L,
              D - 0.052,
              0.094,
              0.069,
              0.086,
              0,
              0,
              0,
              blades,
            );
        }
      }
      if (!groups.size) {
        foliage.set(key, { i, j });
        continue;
      }
      chunked = [];
      flush();
      let mesh = chunked[0];
      mesh.castShadow = false;
      foliage.set(key, { mesh, i, j });
      return;
    }
  }
  const entities = new Map(),
    weapon = group(player.arms[1], 0, -0.415, -0.07);
  part(weapon, cube, 0x8b542c, 0, 0, -0.41, 0.077, 0.085, 1.04);
  const blade = part(weapon, oct, 0xefebc2, 0, 0, -0.79, 0.084, 0.114, 0.64);
  const guard = part(weapon, cube, gold, 0, 0, -0.24, 0.095, 0.35, 0.086);
  const bow = group(player.arms[1], 0, -0.415, -0.12);
  for (const d of [-1, 1]) part(bow, cube, 0x90542e, 0, d * 0.33, -0.03, 0.076, 0.78, 0.08, d * 0.53);
  part(bow, cube, 0xf1d493, 0, 0, 0.169, 0.018, 1.33, 0.018);
  pack(bow);
  const gem = part(weapon, oct, 0x71f0fb, 0, 0, -0.998, 0.128, 0.15, 0.23);
  function model(kind) {
    const root = group(scene);
    if (kind === 'door') {
      part(root, cube, 0x5e4235, 0, 0.13, 0, 1.92, 0.26, 1.57);
      for (let d of [-0.64, 0.64]) part(root, cube, gold, d, 0.3, 0, 0.084, 0.086, 1.5);
      for (let k = 0; k < 6; k++) part(root, cube, iron, 0, 0.28, -0.6 + k * 0.23, 1.26, 0.1, 0.079);
      for (const d of [-1, 1]) {
        part(root, cube, wood, d * 0.84, 0.55, 0.69, 0.15, 1.05, 0.15);
        part(root, ball, 0xffcb61, d * 0.84, 1.14, 0.69, 0.14, 0.22, 0.14);
        part(root, cube, gold, d * 0.18, 1.14, 0, 0.51, 0.14, 0.14, 0, 0, d * 0.78);
      }
      part(root, cube, 0xffdb73, 0, 1.52, 0, 0.16, 0.94, 0.16);
    } else if (kind === 'shot' || kind === 'loot') {
      part(root, oct, kind === 'shot' ? 0x7affff : 0xffcc34, 0, kind === 'shot' ? 1.21 : 0.46, 0, 0.19, 0.32, 0.19);
    } else if (kind === 'tree') {
      part(root, torus, gold, 0, 1, 0, 0.38, 0.38, 0.38);
    } else {
      let enemy = kind === 'enemy' || kind === 'bandit';
      const variant = kind.startsWith('walker') ? Number(kind.slice(6)) : 0;
      const coat = [0x366765, 0xb14635, 0x297589, 0x92537b, 0xc88931, 0x455280][variant];
      if (!enemy) {
        part(root, disk, coat, 0, 0.58, 0, 0.36, 0.33, 0.32);
        part(root, disk, 0x663b25, 0, 0.76, 0, 0.35, 0.075, 0.29);
        part(root, ball, variant % 2 ? 0xf9bd57 : 0xd85b33, 0, 1.04, 0, 0.43, 0.13, 0.4);
        part(root, disk, variant % 2 ? coat : iron, 0, 1.88, 0, 0.55, 0.085, 0.54);
        if (variant % 2) {
          part(root, ball, coat, 0.06, 1.93, 0, 0.49, 0.21, 0.49);
          part(root, ball, gold, 0.17, 2.13, 0, 0.1, 0.1, 0.1);
        } else {
          part(root, disk, iron, 0, 2.09, 0, 0.36, 0.42, 0.36);
          part(root, disk, gold, 0, 1.99, 0, 0.38, 0.07, 0.38);
        }
        part(root, cube, wood, 0.28, 0.8, 0.25, 0.34, 0.37, 0.31);
      }
      part(root, ball, enemy ? 0x8a3026 : coat, 0, 0.72, 0, 0.34, 0.45, 0.28);
      part(root, ball, enemy ? 0xb1663e : 0xf2ab77, 0, 1.39, 0, 0.49, 0.5, 0.49);
      part(root, ball, enemy ? 0x59323b : 0x7c4527, 0, 1.6, 0.083, 0.538, 0.424, 0.49);
      for (let side of [-1, 1]) {
        part(root, cube, 0x241527, 0.168 * side, 1.36, -0.448, 0.064, 0.13, 0.04);
        part(root, cube, wood, 0.166 * side, 0.22, -0.035, 0.25, 0.41, 0.37);
        part(root, ball, 0x583929, 0.355 * side, 0.72, 0, 0.116, 0.25, 0.155);
        if (kind === 'enemy') part(root, pine, 0xffddaa, 0.36 * side, 1.94, 0, 0.14, 0.44, 0.14, 0, 0, -0.32 * side);
      }
      if (enemy) {
        if (kind === 'bandit') {
          part(root, disk, 0x63242b, 0, 1.76, 0, 0.62, 0.125, 0.6);
          part(root, ball, 0x932621, 0, 1.91, 0, 0.48, 0.29, 0.45);
          part(root, cube, 0x352333, 0, 1.17, -0.37, 0.78, 0.28, 0.24);
          part(root, cube, gold, 0.34, 1.81, -0.43, 0.16, 0.16, 0.13);
          part(root, ball, 0x94251a, 0, 1.05, 0, 0.48, 0.17, 0.42);
        }
        const hp = group(root, 0, 2.58, 0);
        part(hp, cube, 0x381524, 0, 0, 0, 1.39, 0.159, 0.05);
        root.userData.bar = part(hp, cube, 0xfc523b, 0, 0, 0.044, 1.32, 0.1, 0.044);
      }
    }
    pack(root, kind);
    if (kind.startsWith('walker')) root.children[0].material = pedestrianMat;
    return root;
  }
  const mark = part(scene, torus, 0xffbe35, 0, 0, 0, 0.76, 0.76, 0.76, PI / 2);
  let passers = [],
    nextWalkers = -1,
    attackKind = 0,
    combo = 0;
  function refreshWalkers(x, z) {
    passers = [];
    const near = [...tiles.values()].flatMap((t) => t.paths).filter((p) => hypot(p.x - x, p.z - z) < 62);
    const d = (p) => (p.x - x) ** 2 + (p.z - z) ** 2;
    near.sort((a, b) => d(a) - d(b));
    for (const p of near) {
      if (passers.some((q) => hypot(p.x - q.x, p.z - q.z) < 8)) continue;
      passers.push(p);
      if (passers.length === 14) break;
    }
  }
  let attackTime = -10,
    walk = 0,
    time = 0;
  function actors(s, x, z, dt) {
    let v = clamp(hypot(actor.vel.x, actor.vel.y) / (P * 6), 0, 1);
    walk += dt * (2 + v * 9);
    animate(player, walk, v);
    player.root.rotation.y = atan2(-actor.facing.x, -actor.facing.y);
    const gear = s.equipment;
    armour.visible = !!gear.zbroja;
    helm.visible = !!gear.helm;
    for (const o of boots) o.visible = !!gear.buty;
    bow.visible = s.weaponKind === 'luk';
    gem.visible = s.weaponKind === 'magia';
    blade.visible = guard.visible = !gem.visible && gear.bron !== 'kijek';
    weapon.visible = !!gear.bron && !bow.visible;
    // Only the pose changes. Damage, eligibility and cooldown remain in GameScene.
    const swing = clamp((time - attackTime) / (attackKind >= 4 ? 0.53 : 0.36), 0, 1);
    const arm = player.arms[1],
      body = player.body;
    arm.rotation.y = arm.rotation.z = body.rotation.y = body.rotation.z = body.position.z = 0;
    if (swing < 1) {
      const f = sin(PI * swing),
        sweep = sin(2 * PI * swing);
      player.arms[0].rotation.x -= 0.83 * f;
      player.legs[1].rotation.x += 0.38 * f;
      if (attackKind < 2) {
        // Left and right sweeps
        const side = attackKind === 0 ? 1 : -1;
        arm.rotation.set(0.44 * f, side * 1.52 * sweep, 0.99 * f);
        body.rotation.y = side * 0.87 * sweep;
        body.rotation.z = side * 0.26 * f;
      } else if (attackKind === 2) {
        // Step and lunge
        arm.rotation.set(1.02 * f, -0.28 * f, 0.21 * f);
        body.rotation.x -= 0.48 * f;
        body.position.z = -0.49 * f * f;
        weapon.rotation.x = -0.57 * f;
      } else if (attackKind === 3) {
        // Rising cut
        arm.rotation.set(-1.27 * sweep + 0.62 * f, 0.82 * sweep, 0.55 * f);
        body.position.y += 0.32 * f * f;
        body.rotation.y = -0.7 * sweep;
        player.legs[0].rotation.x -= 0.91 * f;
      } else if (attackKind === 4) {
        // Charged descending slash
        arm.rotation.set(1.69 * sweep + 0.79 * f, 0.65 * sweep, 0.72 * f);
        body.rotation.x += 0.44 * sweep;
        body.position.y += 0.51 * f * f;
        body.rotation.y = 1.09 * sweep;
      } else {
        // Whirl
        body.rotation.y = 2 * PI * swing * swing * (3 - 2 * swing);
        arm.rotation.set(0.22 * f, -1.32 * f, 1.39 * f);
        body.position.y += 0.15 * f;
      }
    }
    if (swing === 1 || attackKind !== 2) weapon.rotation.x = 0;
    mark.visible = false;
    let showLabel = false;
    for (let [key, o] of entities) o.visible = false;
    function put(key, p, kind) {
      const u = X(p.x),
        v = Z(p.y);
      if (!Number.isFinite(u + v) || hypot(x - u, z - v) > 82) return;
      let o = entities.get(key);
      if (!o) {
        o = model(kind);
        entities.set(key, o);
      }
      o.visible = true;
      o.position.set(u, height(u, v) + 0.035, v);
      if (kind === 'enemy' || kind === 'bandit') {
        o.rotation.y = atan2(u - x, v - z);
        o.userData.bar.parent.quaternion.copy(o.quaternion).invert().multiply(camera.quaternion);
        o.userData.largest = max(o.userData.largest || 1, p.hp);
        o.userData.bar.scale.x = 1.32 * clamp(p.hp / o.userData.largest, 0, 1);
      } else if (kind === 'person') o.rotation.y = atan2(u - x, v - z);
      if (kind === 'loot' || kind === 'shot') o.rotation.y = time * 2;
      if (kind === 'door' || kind === 'enemy' || kind === 'bandit') o.scale.setScalar(clamp(dist / 24, 1, 2.2));
      return o;
    }
    let closest = 42 * P,
      foe;
    const lookout = preview?.();
    for (const e of lookout ? [...s.enemies, lookout] : s.enemies)
      if (e.visible && !e.isDead) {
        const o = put(e, e, e.kindId === 'bandyta' ? 'bandit' : 'enemy');
        if (!o || e.peaceful || !e.nazwaWalki) continue;
        const d = hypot(e.x - actor.x, e.y - actor.y);
        if (d < closest) {
          const q = project(e.x, e.y, 2.88 * o.scale.y);
          if (q.x > 44 && q.x < w - 44 && q.y > 32 && q.y < h - 40) {
            closest = d;
            foe = { q, name: e.nazwaWalki };
          }
        }
      }
    for (let p of s.pickups) if (p.active && p.visible) put(p, p, 'loot');
    for (let p of s.shots) put(p, p, 'shot');
    for (let p of s.entrances) put('dungeon:' + p.id, p, 'door');
    if (time >= nextWalkers) {
      refreshWalkers(x, z);
      nextWalkers = time + 0.58;
    }
    for (const p of passers) {
      const step = time * (1.12 + (p.seed % 8) * 0.087) + p.seed * 0.41;
      const phase = (step / p.half) % 4,
        offset = p.half * (1 - abs(phase - 2)),
        sign = phase < 2 ? 1 : -1;
      const o = put(p, { x: ox + P * (p.x + p.u * offset), y: oy + P * (p.z + p.v * offset) }, 'walker' + (p.seed % 6));
      if (!o) continue;
      // A passer-by yields to the camera sight line without affecting game collisions.
      const dx = o.position.x - x,
        dz = o.position.z - z;
      const along = sin(yaw) * dx + cos(yaw) * dz;
      const across = cos(yaw) * dx - sin(yaw) * dz;
      const obscures = along > -0.5 && along < dist * cos(pitch) + 0.6 && abs(across) < 0.7;
      o.scale.setScalar(0.78 + 0.055 * (p.seed % 5));
      o.children[0].visible = !obscures;
      o.rotation.set(0, atan2(-sign * p.u, -sign * p.v), 0.055 * sin(step * 4));
      o.position.y += abs(sin(step * 4)) * 0.063;
    }
    const persons = new Set();
    for (let p of [...s.people, ...actor.scene.folk.peopleEnRoute3d()]) {
      const id = round(p.x) + ':' + round(p.y);
      if (!persons.has(id)) {
        put(p, p, 'person');
        persons.add(id);
      }
    }
    for (let p of s.targets) {
      if (p.ukryty) continue;
      let u = X(p.x),
        v = Z(p.y);
      if (p.kind === 'talk' && !persons.has(round(p.x) + ':' + round(p.y))) put(p.id, p, 'person');
      if (p.id === s.selected) {
        const q = project(p.x, p.y, p.kind === 'talk' ? 2.37 : 1.75);
        if (q.x > 0 && q.x < w && q.y > 0 && q.y < h) {
          showLabel = true;
          if (prompt.textContent !== p.label) prompt.textContent = p.label;
          prompt.style.transform = 'translate(' + round(q.x) + 'px,' + round(q.y) + 'px) translate(-50%,-100%)';
        }
        mark.visible = true;
        mark.position.set(u, height(u, v) + 0.14, v);
      }
    }
    prompt.hidden = !showLabel;
    danger.hidden = !foe;
    if (foe) {
      if (danger.textContent !== foe.name) danger.textContent = foe.name;
      danger.style.transform = 'translate(' + round(foe.q.x) + 'px,' + round(foe.q.y) + 'px) translate(-50%,-100%)';
    }
    for (let [k, o] of entities)
      if (!o.visible) {
        scene.remove(o);
        entities.delete(k);
      }
  }
  let x = X(actor.x),
    z = Z(actor.y),
    yaw = 1.11,
    pitch = 1.09,
    dist = 67,
    desired = dist,
    desiredPitch = pitch,
    lift = 0,
    night = -1;
  const preview = previewRury(actor, city, yaw, params);
  let w = 0,
    h = 0,
    ratio = 1,
    lastX = Infinity,
    lastZ = Infinity,
    lastStream = -1,
    frames = 0,
    windowStart = performance.now(),
    fps = 0;
  function resize() {
    w = container.clientWidth || innerWidth;
    h = container.clientHeight || innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(1);
    renderer.setSize(round(w * ratio), round(h * ratio), false);
  }
  let first = true,
    lastCameraTime = performance.now();
  function tick(s, dt) {
    x = X(actor.x);
    z = Z(actor.y);
    time += dt;
    if (w !== container.clientWidth || h !== container.clientHeight) resize();
    frames++;
    let now = performance.now(),
      elapsed = now - windowStart;
    if (frames === 1 && first) windowStart = now;
    else if (elapsed > 1200) {
      fps = (1000 * frames) / elapsed;
      windowStart = now;
      frames = 0;
      const r = clamp(ratio + (fps < 53 ? -0.12 : fps > 58 ? 0.06 : 0), 0.64, 1.18);
      if (r !== ratio) {
        ratio = r;
        resize();
      }
      screen.dataset.fps = String(round(fps));
      if (meter) meter.textContent = round(fps) + ' FPS';
    }
    if (now - lastStream > 240 || todo.length || !tiles.size) {
      updateWorld(x, z, now);
      // Cover the initial camera footprint before switching off Phaser.
      if (first) {
        first = false;
        for (let i = 1; i < 9 && todo.length; i++) updateWorld(x, z, now);
      }
      lastStream = now;
    }
    if (dist < 48) meadow(x, z);
    for (let p of foliage.values()) if (p.mesh) p.mesh.visible = dist < 48;
    grassTime.value = strideClock.value = time;
    walker.value.set(x, z);
    const cameraDt = clamp((now - lastCameraTime) / 1000, 0, 0.15);
    lastCameraTime = now;
    dist = mix(dist, desired, 1 - Math.exp(-cameraDt * 7));
    pitch = mix(pitch, desiredPitch, 1 - Math.exp(-cameraDt * 9));
    let y = height(x, z);
    player.root.position.set(x, y + 0.02, z);
    player.root.scale.setScalar(clamp(dist / 24, 1, 2.4));
    player.shade.rotation.x = -(height(x, z + 0.45) - height(x, z - 0.45));
    player.shade.rotation.z = height(x + 0.45, z) - height(x - 0.45);
    if (hypot(x - lastX, z - lastZ) > 9 || renderer.shadowMap.needsUpdate) {
      lastX = x;
      lastZ = z;
      sun.position.set(x + 38, y + 77, z + 53);
      sun.target.position.set(x, y, z);
      renderer.shadowMap.needsUpdate = true;
      lights.sort((a, b) => (a[0] - x) ** 2 + (a[2] - z) ** 2 - (b[0] - x) ** 2 - (b[2] - z) ** 2);
      lampsNear.forEach((v, i) => (lights[i] ? v.fromArray(lights[i]) : v.set(1e6, 0, 1e6)));
    }
    let target = clamp(s.dark, 0, 1);
    if (night < 0) night = target + 0.0001;
    if (dist > 20) pitch = max(pitch, min(1.05, 0.44 + 0.012 * (dist - 20)));
    // Never push the lens through the hero in a narrow lane. Raise it for
    // terrain and cut only the portion of a foreground surface masking the hero.
    const vy = y + 1.32,
      fx = sin(yaw) * cos(pitch),
      fz = cos(yaw) * cos(pitch),
      fy = sin(pitch);
    let rise = 0;
    for (let i = 1; i <= 12; i++) {
      const k = (dist * i) / 12;
      rise = max(rise, ((height(x + fx * k, z + fz * k) + 0.52 - vy - fy * k) * 12) / i);
    }
    lift = max(rise, mix(lift, rise, 1 - Math.exp(-cameraDt * 6)));
    camera.position.set(x + fx * dist, vy + fy * dist + lift, z + fz * dist);
    camera.lookAt(x, vy + max(0.29, dist * 0.068), z);
    sky.position.copy(camera.position);
    clipAt.value = camera.position.distanceTo(player.root.position) - 0.05;
    if (night != target) {
      night += clamp(target - night, -dt * 1.4, dt * 1.4);
      hemi.intensity = mix(1.52, 0.46, night);
      hemi.color.copy(C(0xf7f4ff)).lerp(C(0x7796ff), night);
      sun.intensity = mix(2.36, 0.48, night);
      sun.color.copy(C(0xffedc5)).lerp(C(0x849cff), night);
      scene.fog.color.copy(C(0xf3ecd9)).lerp(C(0x273759), night);
      sky.material.uniforms.night.value = ambientNight.value = night;
      faces.forEach((m) => (m.emissiveIntensity = max(0, night - 0.18) * 1.46));
      lit.color.copy(C(0x46647a)).lerp(C(0xfffaf3), clamp((night - 0.32) * 1.8, 0, 1));
    }
    actors(s, x, z, dt);
    avatarLight.position.set(x + fx * 1.6, y + 2.85, z + fz * 1.6);
    avatarLight.intensity = night * 6;
    atmosphere.update(weather, camera, time, night, scene.fog, dist);
    renderer.render(scene, camera);
  }
  const ray = new T.Raycaster();
  function toWorld(sx, sy) {
    ray.setFromCamera(new T.Vector2((sx / w) * 2 - 1, 1 - (sy / h) * 2), camera);
    const dir = ray.ray.direction,
      start = ray.ray.origin;
    let t = 0;
    for (; t < 220; t += max(0.25, t * 0.042)) {
      const a = start.x + t * dir.x,
        b = start.z + t * dir.z;
      if (start.y + t * dir.y <= height(a, b)) break;
    }
    return { x: ox + P * (start.x + dir.x * t), y: oy + P * (start.z + dir.z * t) };
  }
  function project(px, py, lift = 0) {
    const a = X(px),
      b = Z(py),
      v = V(a, height(a, b) + lift, b).project(camera);
    if (v.z > 1 || v.z < -1) {
      let u = a - x,
        d = b - z;
      return { x: w / 2 + (cos(yaw) * u - sin(yaw) * d) * 1000, y: h / 2 + (sin(yaw) * u + cos(yaw) * d) * 1000 };
    }
    return { x: ((1 + v.x) * w) / 2, y: ((1 - v.y) * h) / 2 };
  }
  function dispose() {
    stopTiles();
    controlsStyle.remove();
    prompt.remove();
    danger.remove();
    meter?.remove();
    screen.remove();
    const materials = new Set([flat, lit, canopy, rock, roofMat, blades, ...faces, ...matCache.values()]);
    scene.traverse((o) => {
      o.geometry?.dispose();
      if (o.material) materials.add(o.material);
    });
    for (let t of tiles.values()) t.dispose();
    for (let m of materials) {
      m.map?.dispose();
      m.emissiveMap?.dispose();
      m.dispose();
    }
    for (const mesh of templates.values()) mesh.dispose();
    rigidMat.dispose();
    pedestrianMat.dispose();
    pathTex.dispose();
    sun.shadow.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return {
    screen,
    tick,
    dispose,
    project,
    toWorld,
    hit(
      strong = zasoby.mocnyAt === zasoby.czas,
      spin = strong && ['zamach', 'krag', 'lodowa_fala', 'blask'].includes(actor.scene.umiejetnosc().id),
    ) {
      attackKind = spin ? 5 : strong ? 4 : combo++ % 4;
      attackTime = time;
    },
    turn(dx, dy) {
      yaw -= dx * 0.006;
      desiredPitch = clamp(desiredPitch + dy * 0.004, -0.055, 1.42);
    },
    zoom(factor) {
      desired = clamp(desired * factor, 3.8, 100);
      desiredPitch = clamp(0.17 + (desired - 7) * 0.024, 0.14, 1.15);
    },
    toggle() {
      desired = desired < 14 ? 33 : desired < 45 ? 79 : 7.1;
      desiredPitch = desired > 45 ? 1.09 : desired > 14 ? 0.89 : 0.19;
      return desired < 14;
    },
    axes(u, v) {
      return { x: cos(yaw) * u + sin(yaw) * v, y: -sin(yaw) * u + cos(yaw) * v };
    },
    stats() {
      const pipe = [...tiles.values()]
        .flatMap((t) => t.segments)
        .map(([a, b]) => ({ x: ox + (P * (a[0] + b[0])) / 2, y: oy + (P * (a[2] + b[2])) / 2 }))
        .sort((a, b) => hypot(a.x - actor.x, a.y - actor.y) - hypot(b.x - actor.x, b.y - actor.y))[0];
      return {
        walkers: passers.length,
        weather: weather.kind,
        eyeDistance: camera.position.distanceTo(player.root.position),
        attack: attackKind,
        pipe,
        tiles: tiles.size,
        queue: todo.length,
        fps,
        yaw,
        dist,
        triangles: renderer.info.render.triangles,
        calls: renderer.info.render.calls,
        pipes: [...tiles.values()].reduce((sum, t) => sum + t.segments.length, 0),
      };
    },
  };
}
