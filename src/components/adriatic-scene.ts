import type { Palette, Stop } from "./adriatic-palette";

// Coordinates are shared by the coastline, ship and wave field, before the
// responsive crop. The distant waterline is the origin for the moving parts.
export const width = 2172;
export const horizon = 434;
export const depth = 290;
// The coast runs on behind the water so that no seam shows at the horizon.
export const overlap = 8;
export const shipX = 1491;
export const lamps = [1408, 1566];

export function swellPhase(x: number, time: number) {
  return (x - shipX) * 0.011 - time * 1.48;
}

export function lampPower(time: number) {
  return [
    0.8 + 0.17 * Math.sin(time * 2) + 0.03 * Math.sin(time * 7),
    0.78 + 0.15 * Math.cos(time * 2.7) + 0.07 * Math.sin(time * 5),
  ];
}

export function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

type Brush = CanvasRenderingContext2D;

function gradient(ctx: Brush, stops: Stop[], horizontal = false) {
  const fill = ctx.createLinearGradient(0, 0, horizontal ? width : 0, horizontal ? 0 : horizon);
  for (const [position, color] of stops) fill.addColorStop(position, color);
  return fill;
}

// Thin high cloud, smeared along the wind. It thins out above the mountains.
function clouds() {
  const columns = 362;
  const lines = 72;
  const random = seededRandom(311);
  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = lines;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(columns, lines);
  const field = new Float32Array(columns * lines);
  for (let scale = 32; scale >= 2; scale /= 2) {
    const across = Math.ceil(columns / scale / 3) + 2;
    const grid = Array.from({ length: across * (lines / scale + 2) }, random);
    for (let i = 0; i < field.length; i++) {
      const x = (i % columns) / scale / 3;
      const y = Math.floor(i / columns) / scale;
      const a = Math.floor(y) * across + Math.floor(x);
      const u = (x % 1) ** 2 * (3 - 2 * (x % 1));
      const v = (y % 1) ** 2 * (3 - 2 * (y % 1));
      const top = grid[a] + (grid[a + 1] - grid[a]) * u;
      const bottom = grid[a + across] + (grid[a + across + 1] - grid[a + across]) * u;
      field[i] += ((top + (bottom - top) * v) * scale) / 62;
    }
  }
  for (let i = 0; i < field.length; i++) {
    const height = Math.floor(i / columns) / lines;
    const cover = Math.max(0, field[i] - 0.47) * 3.4;
    image.data.set([255, 253, 250, 215 * Math.min(1, cover) * Math.sin(Math.PI * height)], i * 4);
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

export function paintCoast(ctx: Brush, palette: Palette) {
  const random = seededRandom(97);
  ctx.fillStyle = gradient(ctx, palette.sky);
  ctx.fillRect(0, 0, width, horizon);

  // Fade the warm western sky into blue with an elliptical falloff.
  const west = document.createElement("canvas");
  west.width = width;
  west.height = horizon;
  const sky = west.getContext("2d")!;
  sky.fillStyle = gradient(sky, palette.west);
  sky.fillRect(0, 0, width, horizon);
  sky.globalCompositeOperation = "destination-in";
  sky.fillStyle = gradient(
    sky,
    [
      [0, "#000e"],
      [0.12, "#000"],
      [0.26, "#000e"],
      [0.55, "#0008"],
      [1, "#0000"],
    ],
    true,
  );
  sky.fillRect(0, 0, width, horizon);
  ctx.drawImage(west, 0, 0);
  if (palette.cloudy) ctx.drawImage(clouds(), 0, 0, width, horizon);

  // Roughen each ridge at successively smaller scales without changing its peaks.
  function ridge(color: Stop[], points: [number, number][]) {
    function edge(x: number, y: number, end: number, elevation: number) {
      if (end - x < 3) {
        ctx.lineTo(end, elevation);
        return;
      }
      const middle = (x + end) / 2;
      const jitter = (random() - 0.5) * Math.sqrt(end - x) * 0.72;
      const level = (y + elevation) / 2 + jitter;
      edge(x, y, middle, level);
      edge(middle, level, end, elevation);
    }
    ctx.beginPath();
    ctx.moveTo(points[0][0], horizon);
    ctx.lineTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
      edge(points[i - 1][0], points[i - 1][1], points[i][0], points[i][1]);
    }
    ctx.lineTo(width, horizon);
    ctx.fillStyle = gradient(ctx, color, true);
    ctx.fill();
  }

  ridge(
    palette.ridges[0],
    [
      [630, 434],
      [726, 389],
      [835, 374],
      [904, 361],
      [953, 365],
      [984, 361],
      [1011, 364],
      [1050, 353],
      [1104, 334],
      [1167, 335],
      [1218, 339],
      [1306, 330],
      [width, 290],
    ],
  );
  ridge(
    palette.ridges[1],
    [
      [960, 434],
      [1100, 380],
      [1216, 339],
      [1260, 319],
      [1282, 314],
      [1307, 295],
      [1340, 285],
      [1375, 281],
      [1424, 274],
      [1470, 282],
      [1515, 284],
      [1562, 278],
      [1599, 282],
      [1640, 268],
      [1682, 264],
      [width, 250],
    ],
  );
  ridge(
    palette.ridges[2],
    [
      [394, 434],
      [459, 419],
      [489, 415],
      [521, 406],
      [550, 410],
      [592, 400],
      [674, 386],
      [730, 386],
      [786, 397],
      [850, 402],
      [902, 414],
      [1033, 385],
      [1145, 363],
      [1214, 382],
      [1252, 373],
      [1316, 354],
      [1410, 349],
      [1482, 331],
      [1526, 320],
      [1580, 299],
      [1648, 281],
      [1691, 259],
      [1764, 224],
      [1787, 227],
      [1799, 222],
      [1827, 230],
      [1874, 218],
      [1938, 189],
      [1982, 192],
      [2018, 176],
      [2050, 172],
      [2100, 182],
      [width, 191],
    ],
  );
  ridge(
    palette.ridges[3],
    [
      [767, 434],
      [857, 416],
      [941, 395],
      [1004, 374],
      [1062, 371],
      [1136, 363],
      [1215, 379],
      [1300, 392],
      [1430, 386],
      [1579, 375],
      [1660, 353],
      [1750, 320],
      [1821, 295],
      [1876, 285],
      [1932, 268],
      [2006, 257],
      [2060, 247],
      [2126, 230],
      [width, 224],
    ],
  );
  ctx.fillStyle = gradient(ctx, palette.haze);
  ctx.fillRect(0, 0, width, horizon);

  ctx.fillStyle = gradient(ctx, palette.waterline, true);
  ctx.fillRect(0, horizon, width, overlap);

  // Fine fixed grain breaks up gradient bands without sparkling between frames.
  const tile = document.createElement("canvas");
  tile.width = tile.height = 192;
  const grain = tile.getContext("2d")!;
  const noise = grain.createImageData(192, 192);
  for (let i = 0; i < noise.data.length; i += 4) {
    const pixel = random() * 255;
    noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = pixel;
    noise.data[i + 3] = 12;
  }
  grain.putImageData(noise, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  ctx.fillStyle = ctx.createPattern(tile, "repeat")!;
  ctx.fillRect(0, 0, width, horizon);
  ctx.restore();
}

const hull = "M-108 -21 L-61 -18 L64 -17 L108 -18 L107 -6 Q105 2 93 5 H-105 V-3 H-98 Z";
const bridge = "M61 -16 V-40 H58 V-43 H81 L88 -35 L90 -29 H101 V-16 Z";

export function paintShip(
  ctx: Brush,
  { ship, lit }: Palette,
  time: number,
  lights: number[],
  wake = [0, 0],
) {
  // The hull follows the long swell with a slight lag, filtering out chop. Waves
  // from the pointer rock it once they arrive.
  const bow = Math.sin(swellPhase(shipX - 90, time - 0.3)) + wake[0];
  const stern = Math.sin(swellPhase(shipX + 90, time - 0.3)) + wake[1];
  const pitch = (stern - bow) * 0.009;
  const lift = (bow + stern) * 1.6 + 0.45 * Math.sin(time * 2.1);
  ctx.save();
  ctx.translate(shipX, horizon + lift);
  ctx.rotate(pitch);

  ctx.fillStyle = ship.bridge;
  ctx.fill(new Path2D(bridge));
  ctx.fillStyle = ship.masts;
  ctx.fillRect(81, -50, 7, 20);
  ctx.fillRect(59, -45, 23, 4);
  ctx.fillRect(74.5, -58, 1.4, 16);
  ctx.fillRect(71, -54, 9, 1);
  ctx.fillRect(-84, -35, 1.5, 17);
  ctx.fillRect(-87, -31, 8, 1);
  ctx.fillRect(88, -37, 4, 8);

  for (let i = 0; i < 8; i++) {
    const x = -67 + 16.5 * i;
    const top = [-26, -26, -30, -30, -23, -30, -29, -29][i];
    const [edge, face] = ship.containers[i];
    ctx.fillStyle = edge;
    ctx.fillRect(x, top, 16, -top - 13);
    ctx.fillStyle = face;
    ctx.fillRect(x + 2, top + 1, 14, -top - 14);
    ctx.fillStyle = ship.ribs;
    for (let j = 3; j < 16; j += 3) ctx.fillRect(x + j, top, 0.65, -top - 17);
  }
  ctx.fillStyle = ship.hull;
  ctx.fill(new Path2D(hull));
  ctx.fillStyle = ship.stripe;
  ctx.fillRect(-97, -7, 202, 4);
  ctx.fillStyle = ship.keel;
  ctx.fillRect(-98, -3, 198, 8);
  ctx.fillStyle = ship.rail;
  for (const x of [-80, -59, -37, -11, 12, 34, 50]) ctx.fillRect(x, -16, 1.5, 1.3);

  function light(x: number, y: number, radius: number, power: number) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, "#fff5bc");
    glow.addColorStop(0.1, "#ffad58cf");
    glow.addColorStop(0.28, "#ff833343");
    glow.addColorStop(1, "#ff793100");
    ctx.fillStyle = glow;
    ctx.globalAlpha = power;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.fillStyle = "#ffecbe";
    ctx.fillRect(x - 1, y - 1, 2, 2);
  }

  if (lit) {
    for (const x of [63, 68, 73, 79]) light(x, -43, 7, 0.92);
    for (const x of [66, 72, 77, 85, 96, 102]) light(x, -19, 6, 0.81);
    light(81, -27, 10, 0.99);
    light(-81, -20, 8, 0.8);
    light(lamps[0] - shipX, -35, 23, lights[0]);
    light(lamps[1] - shipX, -58, 19, lights[1]);
  } else {
    // By day the bridge shows its windows instead.
    ctx.fillStyle = ship.windows;
    ctx.fillRect(60, -38.5, 20, 2);
    for (const y of [-31, -25]) for (let x = 63; x < 86; x += 5) ctx.fillRect(x, y, 2, 1.6);
  }
  ctx.restore();
}
