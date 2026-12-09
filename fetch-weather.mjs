// 世界の気象（気温・風・雲量）を Open-Meteo から取得し、weather.json に書き出す。
// GitHub Actions から1時間ごとに実行される。緯度経度15度ごと、264地点。
import { writeFileSync } from 'node:fs';

const LA0 = -75, LO0 = -180, STEP = 15, NLA = 11, NLO = 24, BATCH = 88;
const la = [], lo = [];
for (let y = 0; y < NLA; y++) for (let x = 0; x < NLO; x++) { la.push(LA0 + y * STEP); lo.push(LO0 + x * STEP); }

const n = la.length;
const T = new Array(n).fill(null), U = new Array(n).fill(null), V = new Array(n).fill(null), C = new Array(n).fill(null);

for (let i = 0; i < n; i += BATCH) {
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + la.slice(i, i + BATCH).join(',') +
    '&longitude=' + lo.slice(i, i + BATCH).join(',') +
    '&current=temperature_2m,wind_speed_10m,wind_direction_10m,cloud_cover&wind_speed_unit=ms';
  const res = await fetch(url);
  if (!res.ok) throw new Error('Open-Meteo HTTP ' + res.status + ' ' + (await res.text()).slice(0, 200));
  let j = await res.json(); if (!Array.isArray(j)) j = [j];
  j.forEach((o, k) => {
    const c = o.current || {}, sp = +c.wind_speed_10m || 0, dr = (+c.wind_direction_10m || 0) * Math.PI / 180, m = i + k;
    T[m] = round(+c.temperature_2m); U[m] = round(-sp * Math.sin(dr)); V[m] = round(-sp * Math.cos(dr)); C[m] = round((+c.cloud_cover || 0) / 100);
  });
  await new Promise(r => setTimeout(r, 1500));
}
function round(v) { return Number.isFinite(v) ? Math.round(v * 100) / 100 : null; }

const out = { t: new Date().toISOString(), source: 'Weather data by Open-Meteo.com', la0: LA0, lo0: LO0, step: STEP, nla: NLA, nlo: NLO, T, U, V, C };
writeFileSync('weather.json', JSON.stringify(out));
console.log('wrote weather.json', out.t);
