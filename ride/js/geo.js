// Map frame, sun position and sky colors. The frame is the atlas frame: Albers equal area, 1000 x 628 units.
export const W = 1000, H = 628, M = 4884.754525638644, MILES = M / 1609.344;
const OX = 510.054562, OY = 667.053168, R = 6378137, D = Math.PI / 180;
const p1 = 29.5 * D, p2 = 45.5 * D, p0 = 23 * D, l0 = -96 * D;
const n = (Math.sin(p1) + Math.sin(p2)) / 2, C = Math.cos(p1) ** 2 + 2 * n * Math.sin(p1), r0 = R * Math.sqrt(C - 2 * n * Math.sin(p0)) / n;
/** Map units to longitude and latitude (spherical, good to about 0.2 degrees, used only for the sun). */
export function lonlat(x, y) {
  const X = (x - OX) * M, Y = (OY - y) * M, r = Math.hypot(X, r0 - Y), th = Math.atan2(X, r0 - Y);
  return [(l0 + th / n) / D, Math.asin((C - (r * n / R) ** 2) / (2 * n)) / D];
}
/** Sun altitude and azimuth in degrees. utc is minutes, doy is day of the year. */
export function sun(lon, lat, utc, doy) {
  const g = 2 * Math.PI / 365 * (doy - 1 + (utc / 60 - 12) / 24);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g);
  const ha = (((utc + eq + 4 * lon) / 4) - 180) * D, la = lat * D;
  const alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(ha));
  return [alt / D, (az / D + 360) % 360];
}
// altitude: sky top, horizon, light color, light strength, ambient
const SKY = [
  [-18, [7, 11, 22], [14, 20, 36], [70, 90, 140], 0.10, 0.17],
  [-9, [16, 24, 48], [46, 50, 82], [90, 105, 150], 0.12, 0.22],
  [-3, [38, 54, 96], [196, 116, 86], [220, 140, 110], 0.25, 0.34],
  [2, [74, 106, 156], [246, 176, 112], [255, 186, 120], 0.72, 0.42],
  [12, [86, 138, 196], [222, 214, 196], [255, 228, 188], 0.98, 0.5],
  [35, [78, 140, 208], [190, 214, 232], [255, 250, 240], 1.08, 0.56]
];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export function sky(alt) {
  let i = 0; while (i < SKY.length - 2 && alt > SKY[i + 1][0]) i++;
  const a = SKY[i], b = SKY[i + 1], t = Math.min(1, Math.max(0, (alt - a[0]) / (b[0] - a[0])));
  return { top: mix(a[1], b[1], t), hor: mix(a[2], b[2], t), light: mix(a[3], b[3], t), k: a[4] + (b[4] - a[4]) * t, amb: a[5] + (b[5] - a[5]) * t, night: Math.min(1, Math.max(0, (3 - alt) / 10)), alt };
}
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** How brightly cities are lit: almost none before electric light, full by the 1980s. */
export const cityLight = y => smooth(1885, 1985, y);
export const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
