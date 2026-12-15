/* JFET Analyzer — web port of T-KALii/jfet-analyzer
 * Internal calculation units: ID in mA, voltages in V, resistances in kΩ.
 */

const $ = (id) => document.getElementById(id);

const CURRENT_TO_MA = { ma: 1, a: 1000, ua: 0.001 };
const VOLT_TO_V = { v: 1, mv: 0.001 };
const RES_TO_KOHM = { ohm: 0.001, kohm: 1, mohm: 1000 };
const NUM_POINTS = 200;

const DEFAULTS = {
  idss: 8, idssUnit: 'ma', vp: -4, vpUnit: 'v',
  vgsMin: -4, vgsMinUnit: 'v', vgsMax: 0, vgsMaxUnit: 'v',
  vdd: 15, vddUnit: 'v', rd: 2, rdUnit: 'kohm', rs: 1, rsUnit: 'kohm',
};

const PRESETS = {
  case15: { ...DEFAULTS, vdd: 15 },
  case6: { ...DEFAULTS, vdd: 6 },
  idss12: { ...DEFAULTS, idss: 12, vdd: 15 },
  rs0: { ...DEFAULTS, vdd: 30, rd: 2, rs: 0 },
};

let lastState = null; // { cfg, curve, result, chartCurve }

/* ------------------ Input & validation ------------------ */

function number(id, label) {
  const raw = $(id).value.trim();
  const n = Number(raw);
  if (raw === '' || !Number.isFinite(n)) throw new Error(`${label} ต้องเป็นตัวเลข`);
  return n;
}

function convert(value, unit, table, label) {
  if (!(unit in table)) throw new Error(`หน่วยของ ${label} ไม่รองรับ`);
  return value * table[unit];
}

function readConfig() {
  const cfg = {
    idssMa: convert(number('idss', 'IDSS'), $('idssUnit').value, CURRENT_TO_MA, 'IDSS'),
    vpV: convert(number('vp', 'VP'), $('vpUnit').value, VOLT_TO_V, 'VP'),
    vgsMinV: convert(number('vgsMin', 'VGS min'), $('vgsMinUnit').value, VOLT_TO_V, 'VGS min'),
    vgsMaxV: convert(number('vgsMax', 'VGS max'), $('vgsMaxUnit').value, VOLT_TO_V, 'VGS max'),
    vddV: convert(number('vdd', 'VDD'), $('vddUnit').value, VOLT_TO_V, 'VDD'),
    rdK: convert(number('rd', 'RD'), $('rdUnit').value, RES_TO_KOHM, 'RD'),
    rsK: convert(number('rs', 'RS'), $('rsUnit').value, RES_TO_KOHM, 'RS'),
  };

  if (cfg.idssMa <= 0) throw new Error('IDSS ต้องมากกว่า 0 mA');
  if (cfg.vpV >= 0) throw new Error('สำหรับ N-channel JFET ค่า VP (VGS(off)) ต้องเป็นลบเสมอ (VP < 0 V)');
  if (cfg.vgsMinV >= cfg.vgsMaxV) throw new Error('VGS min ต้องน้อยกว่า VGS max');
  if (cfg.vddV <= 0) throw new Error('VDD ต้องมากกว่า 0 V');
  if (cfg.rdK < 0 || cfg.rsK < 0) throw new Error('RD และ RS ต้องไม่ติดลบ');
  return cfg;
}

/* ------------------ Core model (ported from Python) ------------------ */

function shockley(vgsV, idssMa, vpV) {
  if (vgsV <= vpV) return { id: 0, status: 'Cutoff' };
  const id = idssMa * Math.pow(1 - vgsV / vpV, 2);
  return { id, status: vgsV > 0 ? 'Active (VGS > 0 V warning)' : 'Active' };
}

function generateCurve(idssMa, vpV, vgsMinV, vgsMaxV, count = NUM_POINTS) {
  if (count < 2) throw new Error('จำนวนจุดต้องมากกว่า 1');
  const warnings = [];
  if (vgsMinV < vpV) warnings.push(`ช่วงสวีปอยู่ในเขต Cutoff (VGS ≤ VP = ${vpV.toFixed(3)} V): ID = 0 mA`);
  if (vgsMaxV > 0) warnings.push(`VGS max = ${vgsMaxV.toFixed(3)} V > 0 V: รอยต่อ Gate-Source อาจถูกไบอัสไปหน้า (forward-biased)`);

  const step = (vgsMaxV - vgsMinV) / (count - 1);
  const data = { vgs: [], id: [], status: [], warnings };
  for (let i = 0; i < count; i++) {
    const vgs = vgsMinV + i * step;
    const r = shockley(vgs, idssMa, vpV);
    data.vgs.push(vgs);
    data.id.push(r.id);
    data.status.push(r.status);
  }
  return data;
}

function solveSelfBias(cfg) {
  const { idssMa, vpV, vddV, rdK, rsK } = cfg;
  const warnings = [];
  let idqMa, vgsqV, rootsInfo = null;

  if (rsK === 0) {
    idqMa = idssMa;
    vgsqV = 0;
    rootsInfo = 'RS = 0 → ไม่มี self-bias: IDQ = IDSS, VGSQ = 0 V';
  } else {
    // Shockley with VGS = -ID*RS:
    // IDSS*(RS/VP)^2*x^2 + (2*IDSS*RS/VP - 1)*x + IDSS = 0
    const ratio = rsK / vpV;
    const a = idssMa * ratio * ratio;
    const b = 2 * idssMa * ratio - 1;
    const c = idssMa;
    const disc = b * b - 4 * a * c;
    if (disc < 0) throw new Error('ไม่มีคำตอบจริงสำหรับสมการ self-bias Q-point');

    const sqrtDisc = Math.sqrt(disc);
    const roots = [(-b - sqrtDisc) / (2 * a), (-b + sqrtDisc) / (2 * a)];
    const valid = [];
    for (const r of roots) {
      const vgsCandidate = -r * rsK;
      if (vgsCandidate >= vpV - 1e-9 && vgsCandidate <= 1e-9 && r >= -1e-9 && r <= idssMa + 1e-9) {
        valid.push(Math.max(0, Math.min(idssMa, r)));
      }
    }
    if (valid.length === 0) throw new Error('ไม่พบรากที่เป็นไปได้ทางกายภาพ (VP ≤ VGS ≤ 0 V และ 0 ≤ ID ≤ IDSS)');

    idqMa = valid[0];
    vgsqV = Math.max(vpV, Math.min(0, -idqMa * rsK));
    rootsInfo = `รากสมการ: ${roots.map((r) => r.toFixed(6)).join(' , ')} mA → เลือกรากที่ใช้ได้ = ${idqMa.toFixed(6)} mA`;
  }

  const vdsqV = vddV - idqMa * (rdK + rsK);
  const vdsSatV = vgsqV - vpV;
  const saturationValid = vdsqV >= vdsSatV && vdsqV >= 0;
  if (!saturationValid) {
    warnings.push(
      `WARNING: สมมติฐานโหมดอิ่มตัวไม่เป็นจริง (VDSQ = ${vdsqV.toFixed(3)} V < VDS(sat) = VGSQ − VP = ${vdsSatV.toFixed(3)} V หรือ VDSQ ติดลบ) — ผลลัพธ์นี้อาจอยู่นอกขอบเขตของแบบจำลอง`
    );
  }

  return {
    idqMa, vgsqV, vdsqV, vdsSatV, saturationValid, warnings, rootsInfo,
    rdOhm: rdK * 1e3, rsOhm: rsK * 1e3,
  };
}

/* ------------------ Rendering ------------------ */

function setNotice(message, kind = '') {
  $('validation').className = `notice ${kind}`.trim();
  $('validation').textContent = message;
}

function showError(err) {
  setNotice(`ข้อมูลไม่ผ่านการตรวจสอบ: ${err.message}`, 'error');
  $('qGrid').hidden = true;
  $('statusPanel').hidden = true;
  $('workPanel').hidden = true;
}

function fillResults(cfg, curve, result) {
  setNotice(
    `คำนวณสำเร็จ · ตรวจหน่วยแล้ว (ID mA · V V · R kΩ) · สวีป VGS ${cfg.vgsMinV.toFixed(3)} → ${cfg.vgsMaxV.toFixed(3)} V จำนวน ${curve.vgs.length} จุด`,
    'ok'
  );

  $('qGrid').hidden = false;
  $('outIdq').textContent = result.idqMa.toFixed(4);
  $('outVgsq').textContent = result.vgsqV.toFixed(4);
  $('outVdsq').textContent = result.vdsqV.toFixed(4);
  $('outVdssat').textContent = result.vdsSatV.toFixed(4);

  const panel = $('statusPanel');
  panel.hidden = false;
  panel.className = `status-panel ${result.saturationValid ? 'valid' : 'warn'}`;
  const badge = $('statusBadge');
  badge.className = `badge ${result.saturationValid ? 'valid' : 'warn'}`;
  badge.textContent = result.saturationValid
    ? 'Saturation Valid — VDSQ ≥ VDS(sat)'
    : 'Model Warning — ไม่ใช่ Saturation ปกติ';

  const list = $('warningList');
  list.innerHTML = '';
  const allWarnings = [...curve.warnings, ...result.warnings];
  if (allWarnings.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'ไม่มีคำเตือน — จุดทำงานอยู่ในเงื่อนไขแบบจำลอง';
    list.appendChild(li);
  } else {
    allWarnings.forEach((w) => {
      const li = document.createElement('li');
      li.textContent = w;
      list.appendChild(li);
    });
  }

  const work = $('workSteps');
  work.innerHTML = '';
  const steps = [
    `แปลงหน่วย → IDSS = ${cfg.idssMa.toFixed(4)} mA, VP = ${cfg.vpV.toFixed(4)} V, VDD = ${cfg.vddV.toFixed(4)} V, RD = ${cfg.rdK.toFixed(4)} kΩ, RS = ${cfg.rsK.toFixed(4)} kΩ`,
    result.rootsInfo,
    `ตรวจสอบ Shockley: IDQ = IDSS(1 − VGSQ/VP)² = ${(cfg.idssMa * Math.pow(1 - result.vgsqV / cfg.vpV, 2)).toFixed(4)} mA`,
    `KVL ด้าน Drain: VDSQ = VDD − IDQ(RD + RS) = ${cfg.vddV.toFixed(3)} − ${result.idqMa.toFixed(4)} × (${cfg.rdK.toFixed(3)} + ${cfg.rsK.toFixed(3)}) = ${result.vdsqV.toFixed(4)} V`,
    `VDS(sat) = VGSQ − VP = ${result.vgsqV.toFixed(4)} − (${cfg.vpV.toFixed(4)}) = ${result.vdsSatV.toFixed(4)} V`,
    `เงื่อนไข Saturation: VDSQ ${result.saturationValid ? '≥' : '<'} VDS(sat) และ VDSQ ≥ 0 → ${result.saturationValid ? 'ผ่าน' : 'ไม่ผ่าน (แสดงคำเตือน)'}`,
  ];
  steps.forEach((text) => {
    const div = document.createElement('div');
    div.textContent = text;
    work.appendChild(div);
  });
  $('workPanel').hidden = false;

  fillTable(curve);
}

function fillTable(curve) {
  const body = $('sweepBody');
  body.innerHTML = '';
  const step = Math.max(1, Math.round((curve.vgs.length - 1) / 20));
  const indices = [];
  for (let i = 0; i < curve.vgs.length; i += step) indices.push(i);
  if (indices[indices.length - 1] !== curve.vgs.length - 1) indices.push(curve.vgs.length - 1);

  indices.forEach((i) => {
    const tr = document.createElement('tr');
    const vgs = document.createElement('td');
    const id = document.createElement('td');
    const status = document.createElement('td');
    vgs.textContent = curve.vgs[i].toFixed(4);
    id.textContent = curve.id[i].toFixed(4);
    const span = document.createElement('span');
    const s = curve.status[i];
    span.className = 'row-status' + (s === 'Cutoff' ? ' cutoff' : s.includes('warning') ? ' warn' : '');
    span.textContent = s;
    status.appendChild(span);
    tr.append(vgs, id, status);
    body.appendChild(tr);
  });
  $('tableNote').textContent = `แสดง ${indices.length} จาก ${curve.vgs.length} จุด · ดาวน์โหลด CSV เพื่อดูข้อมูลทั้งหมด`;
}

/* ------------------ Chart ------------------ */

function drawChart(state) {
  const canvas = $('chart');
  const cssW = Math.max(320, canvas.clientWidth || 860);
  const cssH = (cssW * 450) / 860;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  canvas.style.height = `${cssH}px`;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, cssW, cssH);

  if (!state) {
    ctx.fillStyle = '#63738c';
    ctx.font = '13px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('กด “คำนวณผลลัพธ์” เพื่อแสดงกราฟ Transfer Characteristic', cssW / 2, cssH / 2);
    return null;
  }

  const { cfg, chartCurve, result } = state;
  const m = { left: 62, right: 18, top: 16, bottom: 46 };
  const W = cssW, H = cssH;
  const plotW = W - m.left - m.right;
  const plotH = H - m.top - m.bottom;
  const xMin = chartCurve.vgs[0];
  const xMax = chartCurve.vgs[chartCurve.vgs.length - 1];

  let yMax = 0;
  chartCurve.id.forEach((v) => { yMax = Math.max(yMax, v); });
  yMax = Math.max(yMax, result.idqMa, 0.1) * 1.15;
  if (cfg.rsK > 0) {
    const loadMax = -Math.min(0, xMin) / cfg.rsK;
    yMax = Math.max(yMax, loadMax * 1.05);
  }

  const sx = (v) => m.left + ((v - xMin) / (xMax - xMin)) * plotW;
  const sy = (v) => H - m.bottom - (v / yMax) * plotH;

  // Grid + ticks
  ctx.strokeStyle = '#e8edf5';
  ctx.fillStyle = '#63738c';
  ctx.font = '11px Consolas, monospace';
  ctx.lineWidth = 1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let i = 0; i <= 5; i++) {
    const v = xMin + ((xMax - xMin) * i) / 5;
    const x = sx(v);
    ctx.beginPath(); ctx.moveTo(x, m.top); ctx.lineTo(x, H - m.bottom); ctx.stroke();
    ctx.fillText(v.toFixed(1), x, H - m.bottom + 7);
  }
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 5; i++) {
    const v = (yMax * i) / 5;
    const y = sy(v);
    ctx.beginPath(); ctx.moveTo(m.left, y); ctx.lineTo(W - m.right, y); ctx.stroke();
    ctx.fillText(v.toFixed(1), m.left - 8, y);
  }

  // Axes
  ctx.strokeStyle = '#9aa8bd';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(m.left, m.top); ctx.lineTo(m.left, H - m.bottom); ctx.lineTo(W - m.right, H - m.bottom);
  ctx.stroke();

  ctx.fillStyle = '#3b587f';
  ctx.font = '12px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Gate-Source Voltage VGS (V)', m.left + plotW / 2, H - 8);
  ctx.save();
  ctx.translate(15, m.top + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('Drain Current ID (mA)', 0, 0);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(m.left, m.top, plotW, plotH);
  ctx.clip();

  // VP reference line
  const vpX = sx(cfg.vpV);
  ctx.strokeStyle = '#98a4b8';
  ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.moveTo(vpX, m.top); ctx.lineTo(vpX, H - m.bottom); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#64748b';
  ctx.font = '11px Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`VP = ${cfg.vpV.toFixed(2)} V`, Math.min(vpX + 5, W - m.right - 92), m.top + 12);

  // Shockley curve
  ctx.strokeStyle = '#1f6feb';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  chartCurve.vgs.forEach((v, i) => {
    const x = sx(v), y = sy(chartCurve.id[i]);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();

  // Self-bias load line: ID = -VGS / RS for VGS <= 0
  if (cfg.rsK > 0) {
    ctx.strokeStyle = '#7c5cff';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    let started = false;
    chartCurve.vgs.forEach((v) => {
      if (v > 0) return;
      const x = sx(v), y = sy(-v / cfg.rsK);
      if (!started) { ctx.moveTo(x, y); started = true; } else { ctx.lineTo(x, y); }
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Q point
  const qx = sx(result.vgsqV), qy = sy(result.idqMa);
  ctx.fillStyle = result.saturationValid ? '#e5484d' : '#e08a1e';
  ctx.beginPath(); ctx.arc(qx, qy, 6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = result.saturationValid ? '#b42318' : '#9a5b06';
  ctx.font = 'bold 11px Consolas, monospace';
  ctx.textAlign = result.vgsqV > (xMin + xMax) / 2 ? 'right' : 'left';
  ctx.fillText(
    `Q (${result.vgsqV.toFixed(2)} V, ${result.idqMa.toFixed(2)} mA)`,
    qx + (ctx.textAlign === 'right' ? -9 : 9),
    qy - 10
  );
  ctx.restore();

  $('chartMeta').textContent = `IDSS ${cfg.idssMa.toFixed(2)} mA · VP ${cfg.vpV.toFixed(2)} V · RS ${cfg.rsK.toFixed(3)} kΩ`;

  return { xMin, xMax, yMax, m, W, H, plotW, plotH, sx, sy, data: chartCurve };
}

/* ------------------ Actions ------------------ */

function calculate() {
  try {
    const cfg = readConfig();
    const curve = generateCurve(cfg.idssMa, cfg.vpV, cfg.vgsMinV, cfg.vgsMaxV);
    const result = solveSelfBias(cfg);
    const xMin = Math.min(cfg.vgsMinV, cfg.vpV);
    const xMax = Math.max(cfg.vgsMaxV, 0);
    const chartCurve = generateCurve(cfg.idssMa, cfg.vpV, xMin, xMax);
    lastState = { cfg, curve, result, chartCurve };
    fillResults(cfg, curve, result);
    lastState.chartMeta = drawChart(lastState);
  } catch (err) {
    showError(err);
  }
}

function reset(preset = DEFAULTS) {
  const map = {
    idss: preset.idss, idssUnit: preset.idssUnit,
    vp: preset.vp, vpUnit: preset.vpUnit,
    vgsMin: preset.vgsMin, vgsMinUnit: preset.vgsMinUnit,
    vgsMax: preset.vgsMax, vgsMaxUnit: preset.vgsMaxUnit,
    vdd: preset.vdd, vddUnit: preset.vddUnit,
    rd: preset.rd, rdUnit: preset.rdUnit,
    rs: preset.rs, rsUnit: preset.rsUnit,
  };
  Object.entries(map).forEach(([id, value]) => { $(id).value = value; });
  $('probeVgs').value = -2;
  $('probeResult').textContent = 'ป้อน VGS แล้วกด “หา ID”';
  $('probeResult').className = 'probe-result';
}

function probe() {
  try {
    const cfg = readConfig();
    const vgs = convert(number('probeVgs', 'VGS'), $('probeUnit').value, VOLT_TO_V, 'VGS');
    const r = shockley(vgs, cfg.idssMa, cfg.vpV);
    $('probeResult').className = 'probe-result';
    $('probeResult').textContent = `VGS = ${vgs.toFixed(4)} V → ID = ${r.id.toFixed(4)} mA · ${r.status}`;
  } catch (err) {
    $('probeResult').className = 'probe-result error';
    $('probeResult').textContent = err.message;
  }
}

function downloadCsv() {
  if (!lastState) return;
  const { curve } = lastState;
  const lines = ['VGS_V,ID_mA,Status'];
  curve.vgs.forEach((v, i) => {
    lines.push(`${v.toFixed(6)},${curve.id[i].toFixed(6)},${curve.status[i]}`);
  });
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'jfet_transfer.csv';
  a.click();
  URL.revokeObjectURL(url);
}

async function copySummary() {
  if (!lastState) return;
  const { cfg, result } = lastState;
  const text = [
    'N-Channel JFET DC Self-Bias Summary',
    `Inputs: VDD=${cfg.vddV} V, RD=${cfg.rdK} kohm, RS=${cfg.rsK} kohm, IDSS=${cfg.idssMa} mA, VP=${cfg.vpV} V`,
    `IDQ=${result.idqMa.toFixed(4)} mA | VGSQ=${result.vgsqV.toFixed(4)} V | VDSQ=${result.vdsqV.toFixed(4)} V | VDS(sat)=${result.vdsSatV.toFixed(4)} V`,
    `Status: ${result.saturationValid ? 'Saturation Valid' : 'Model Warning'}`,
    ...result.warnings,
  ].join('\n');
  try {
    await navigator.clipboard.writeText(text);
    setNotice('คัดลอกสรุปผลลัพธ์ไปยังคลิปบอร์ดแล้ว', 'ok');
  } catch {
    setNotice('เบราว์เซอร์ไม่อนุญาตให้คัดลอกอัตโนมัติ', 'error');
  }
}

/* ------------------ Events ------------------ */

$('calcBtn').addEventListener('click', calculate);
$('resetBtn').addEventListener('click', () => { reset(); calculate(); });
$('probeBtn').addEventListener('click', probe);
$('csvBtn').addEventListener('click', downloadCsv);
$('copyBtn').addEventListener('click', copySummary);

document.querySelectorAll('.preset').forEach((btn) => {
  btn.addEventListener('click', () => {
    reset(PRESETS[btn.dataset.preset]);
    calculate();
  });
});

$('chart').addEventListener('mousemove', (event) => {
  if (!lastState) return;
  const meta = lastState.chartMeta;
  if (!meta) return;
  const rect = $('chart').getBoundingClientRect();
  const px = event.clientX - rect.left;
  const py = event.clientY - rect.top;
  const { xMin, xMax, m, plotW, data, sx, sy } = meta;
  if (px < m.left || px > m.left + plotW) { $('tooltip').hidden = true; return; }
  const targetV = xMin + ((px - m.left) / plotW) * (xMax - xMin);
  let best = 0;
  for (let i = 1; i < data.vgs.length; i++) {
    if (Math.abs(data.vgs[i] - targetV) < Math.abs(data.vgs[best] - targetV)) best = i;
  }
  const tip = $('tooltip');
  tip.hidden = false;
  tip.textContent = `VGS ${data.vgs[best].toFixed(3)} V · ID ${data.id[best].toFixed(4)} mA · ${data.status[best]}`;
  tip.style.left = `${Math.min(px + 12, rect.width - tip.offsetWidth - 6)}px`;
  tip.style.top = `${Math.max(4, sy(data.id[best]) - 38)}px`;
});

$('chart').addEventListener('mouseleave', () => { $('tooltip').hidden = true; });

let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (lastState) lastState.chartMeta = drawChart(lastState);
  }, 120);
});

/* ------------------ Init ------------------ */

reset();
calculate();
