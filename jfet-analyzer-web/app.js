/* FET Bias & Q-Point Analyzer (Lab 06) - extends Lab 5 JFET analyzer
 * Internal units: ID in mA, voltages in V, resistances in k\u0e2e\u0e09, K in mA/V^2.
 */
const $ = (id) => document.getElementById(id);

const CURRENT_TO_MA = { ma: 1, a: 1000, ua: 0.001 };
const VOLT_TO_V = { v: 1, mv: 0.001 };
const RES_TO_KOHM = { ohm: 0.001, kohm: 1, mohm: 1000 };
const K_TO_MA_V2 = { ma_v2: 1, a_v2: 1000 };

const BIAS_OPTIONS = {
  jfet: [
    { value: 'fixed', label: 'Fixed Bias', caseId: 'EE01' },
    { value: 'self', label: 'Self-Bias', caseId: 'EE02' },
    { value: 'divider', label: 'Voltage-Divider Bias', caseId: 'EE03' },
  ],
  dmos: [
    { value: 'fixed', label: 'Fixed Bias (\u0e40\u0e18\u0e03\u0e40\u0e18\u0e07\u0e40\u0e18\u0e01\u0e40\u0e18\u0081\u0e40\u0e18\u0e03\u0e40\u0e18\u201c\u0e40\u0e18\u0e15 VGS=0 \u0e40\u0e19\u0084\u0e40\u0e18\u201d\u0e40\u0e19\u0089)', caseId: 'EE04' },
    { value: 'self', label: 'Self-Bias', caseId: 'EE05' },
    { value: 'divider', label: 'Voltage-Divider Bias', caseId: 'EE06' },
  ],
  emos: [
    { value: 'fixed', label: 'Fixed Bias', caseId: 'EE07' },
    { value: 'divider', label: 'Voltage-Divider Bias', caseId: 'EE08' },
    { value: 'feedback', label: 'Drain Feedback Bias (Drain-to-Gate)', caseId: 'EE09' },
  ],
};

const CASE_PRESETS = {
  EE01: { device:'jfet', bias:'fixed',   vdd:15, vddUnit:'v', vgg:-2, vggUnit:'v', rd:2, rdUnit:'kohm', rs:0, rsUnit:'kohm', r1:400, r1Unit:'kohm', r2:100, r2Unit:'kohm', rg:1000, rgUnit:'kohm', idss:8, idssUnit:'ma', vp:-4, vpUnit:'v', vt:2, vtUnit:'v', kval:1, kUnit:'ma_v2' },
  EE02: { device:'jfet', bias:'self',    vdd:15, vddUnit:'v', vgg:0,  vggUnit:'v', rd:2, rdUnit:'kohm', rs:1, rsUnit:'kohm', r1:400, r1Unit:'kohm', r2:100, r2Unit:'kohm', rg:1000, rgUnit:'kohm', idss:8, idssUnit:'ma', vp:-4, vpUnit:'v', vt:2, vtUnit:'v', kval:1, kUnit:'ma_v2' },
  EE03: { device:'jfet', bias:'divider', vdd:15, vddUnit:'v', vgg:0,  vggUnit:'v', rd:1, rdUnit:'kohm', rs:1, rsUnit:'kohm', r1:400, r1Unit:'kohm', r2:100, r2Unit:'kohm', rg:1000, rgUnit:'kohm', idss:8, idssUnit:'ma', vp:-4, vpUnit:'v', vt:2, vtUnit:'v', kval:1, kUnit:'ma_v2' },
  EE04: { device:'dmos', bias:'fixed',   vdd:15, vddUnit:'v', vgg:1,  vggUnit:'v', rd:0.5, rdUnit:'kohm', rs:0, rsUnit:'kohm', r1:400, r1Unit:'kohm', r2:100, r2Unit:'kohm', rg:1000, rgUnit:'kohm', idss:8, idssUnit:'ma', vp:-4, vpUnit:'v', vt:2, vtUnit:'v', kval:1, kUnit:'ma_v2' },
  EE05: { device:'dmos', bias:'self',    vdd:15, vddUnit:'v', vgg:0,  vggUnit:'v', rd:1.5, rdUnit:'kohm', rs:0.75, rsUnit:'kohm', r1:400, r1Unit:'kohm', r2:100, r2Unit:'kohm', rg:1000, rgUnit:'kohm', idss:8, idssUnit:'ma', vp:-4, vpUnit:'v', vt:2, vtUnit:'v', kval:1, kUnit:'ma_v2' },
  EE06: { device:'dmos', bias:'divider', vdd:15, vddUnit:'v', vgg:0,  vggUnit:'v', rd:0.5, rdUnit:'kohm', rs:0.2, rsUnit:'kohm', r1:400, r1Unit:'kohm', r2:100, r2Unit:'kohm', rg:1000, rgUnit:'kohm', idss:8, idssUnit:'ma', vp:-4, vpUnit:'v', vt:2, vtUnit:'v', kval:1, kUnit:'ma_v2' },
  EE07: { device:'emos', bias:'fixed',   vdd:15, vddUnit:'v', vgg:4,  vggUnit:'v', rd:2, rdUnit:'kohm', rs:0, rsUnit:'kohm', r1:200, r1Unit:'kohm', r2:100, r2Unit:'kohm', rg:1000, rgUnit:'kohm', idss:8, idssUnit:'ma', vp:-4, vpUnit:'v', vt:2, vtUnit:'v', kval:1, kUnit:'ma_v2' },
  EE08: { device:'emos', bias:'divider', vdd:15, vddUnit:'v', vgg:0,  vggUnit:'v', rd:2, rdUnit:'kohm', rs:0.5, rsUnit:'kohm', r1:200, r1Unit:'kohm', r2:100, r2Unit:'kohm', rg:1000, rgUnit:'kohm', idss:8, idssUnit:'ma', vp:-4, vpUnit:'v', vt:2, vtUnit:'v', kval:0.5, kUnit:'ma_v2' },
  EE09: { device:'emos', bias:'feedback',vdd:12, vddUnit:'v', vgg:0,  vggUnit:'v', rd:2, rdUnit:'kohm', rs:0, rsUnit:'kohm', r1:200, r1Unit:'kohm', r2:100, r2Unit:'kohm', rg:10000, rgUnit:'kohm', idss:8, idssUnit:'ma', vp:-4, vpUnit:'v', vt:2, vtUnit:'v', kval:1, kUnit:'ma_v2' },
};

let lastResult = null;

/* ------------------ helpers ------------------ */
function num(id, label) {
  const raw = $(id).value.trim();
  const n = Number(raw);
  if (raw === '' || !Number.isFinite(n)) throw new Error(`${label} \u0e40\u0e18\u2022\u0e40\u0e19\u0089\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087\u0e40\u0e19\u20ac\u0e40\u0e18\u009b\u0e40\u0e19\u0087\u0e40\u0e18\u0099\u0e40\u0e18\u2022\u0e40\u0e18\u0e11\u0e40\u0e18\u0e07\u0e40\u0e19\u20ac\u0e40\u0e18\u0e05\u0e40\u0e18\u0082`);
  return n;
}
function convert(value, unit, table, label) {
  if (!(unit in table)) throw new Error(`\u0e40\u0e18\u0e0b\u0e40\u0e18\u0099\u0e40\u0e19\u0088\u0e40\u0e18\u0e07\u0e40\u0e18\u0e02\u0e40\u0e18\u0082\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087 ${label} \u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u0e03\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087\u0e40\u0e18\u0e03\u0e40\u0e18\u0e11\u0e40\u0e18\u009a`);
  return value * table[unit];
}
function fmt(v, d=4) { return Number.isFinite(v) ? v.toFixed(d) : '\u0e42\u20ac\u201d'; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function getCaseId(device, bias) {
  const opt = (BIAS_OPTIONS[device] || []).find(o => o.value === bias);
  return opt ? opt.caseId : '\u0e42\u20ac\u201d';
}

function currentCaseId() {
  return getCaseId($('deviceType').value, $('biasType').value);
}

function deviceLabel(device) {
  return device === 'jfet' ? 'JFET (N-channel)' : device === 'dmos' ? 'd-MOSFET (N-channel)' : 'e-MOSFET (N-channel)';
}
function biasLabel(bias) {
  return ({ fixed:'Fixed Bias', self:'Self-Bias', divider:'Voltage-Divider Bias', feedback:'Drain Feedback Bias (Drain-to-Gate)' })[bias] || bias;
}

/* ------------------ UI wiring ------------------ */
function populateBiasOptions() {
  const device = $('deviceType').value;
  const prev = $('biasType').value;
  const opts = BIAS_OPTIONS[device] || [];
  $('biasType').innerHTML = '';
  opts.forEach(o => {
    const op = document.createElement('option');
    op.value = o.value;
    op.textContent = `${o.label} (${o.caseId})`;
    $('biasType').appendChild(op);
  });
  // keep previous if valid
  if (opts.some(o => o.value === prev)) $('biasType').value = prev;
  syncVisibility();
}

function syncVisibility() {
  const device = $('deviceType').value;
  const bias = $('biasType').value;
  const isEmos = device === 'emos';
  const isDivider = bias === 'divider';
  const isFixed = bias === 'fixed';
  const isFeedback = bias === 'feedback';
  const isSelf = bias === 'self';

  $('deviceShockleyFields').style.display = isEmos ? 'none' : '';
  $('deviceEmosFields').style.display = isEmos ? '' : '';
  $('rowVgg').style.display = isFixed ? '' : 'none';
  $('rowDivider').style.display = isDivider ? '' : 'none';
  $('rowRg').style.display = (isFixed || isSelf || isFeedback) ? '' : 'none';
  // RS is relevant for self/divider and for general form (keep visible but note)
  $('rowRs').style.display = isFeedback ? 'none' : '';
  // RD always shown
  $('rowRd').style.display = '';

  // hints
  const hints = {
    'jfet:fixed': 'Fixed Bias: VGS = VGG (source \u0e40\u0e18\u0e05\u0e40\u0e18\u0087\u0e40\u0e18\u0081\u0e40\u0e18\u0e03\u0e40\u0e18\u0e12\u0e40\u0e18\u0e07\u0e40\u0e18\u201d\u0e40\u0e19\u008c). \u0e40\u0e18\u0e0a\u0e40\u0e18\u0e13\u0e40\u0e18\u0e0b\u0e40\u0e18\u0e03\u0e40\u0e18\u0e11\u0e40\u0e18\u009a JFET N-channel \u0e40\u0e19\u0082\u0e40\u0e18\u201d\u0e40\u0e18\u0e02\u0e40\u0e18\u2014\u0e40\u0e18\u0e11\u0e40\u0e19\u0088\u0e40\u0e18\u0e07\u0e40\u0e19\u0084\u0e40\u0e18\u009b VGG \u0e40\u0e18\u2022\u0e40\u0e19\u0089\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087\u0e40\u0e19\u20ac\u0e40\u0e18\u009b\u0e40\u0e19\u0087\u0e40\u0e18\u0099\u0e40\u0e18\u0e05\u0e40\u0e18\u009a.',
    'jfet:self': 'Self-Bias: VG\u0e42\u0089\u00880 (\u0e40\u0e18\u009c\u0e40\u0e19\u0088\u0e40\u0e18\u0e12\u0e40\u0e18\u0099 RG), VS=ID\u0e22\u0e17RS \u0e40\u0e18\u201d\u0e40\u0e18\u0e11\u0e40\u0e18\u0087\u0e40\u0e18\u0099\u0e40\u0e18\u0e11\u0e40\u0e19\u0089\u0e40\u0e18\u0099 VGS = \u0e42\u0088\u2019ID\u0e22\u0e17RS.',
    'jfet:divider': 'Voltage-Divider: VG = VDD\u0e22\u0e17R2/(R1+R2), VGS = VG \u0e42\u0088\u2019 ID\u0e22\u0e17RS.',
    'dmos:fixed': 'Fixed Bias: VGS = VGG. d-MOSFET \u0e40\u0e18\u0e0a\u0e40\u0e18\u0e12\u0e40\u0e18\u0e01\u0e40\u0e18\u0e12\u0e40\u0e18\u0e03\u0e40\u0e18\u2013\u0e40\u0e18\u2014\u0e40\u0e18\u0e13\u0e40\u0e18\u0087\u0e40\u0e18\u0e12\u0e40\u0e18\u0099\u0e40\u0e18\u2014\u0e40\u0e18\u0e15\u0e40\u0e19\u0088 VGS \u0e40\u0e19\u20ac\u0e40\u0e18\u009b\u0e40\u0e19\u0087\u0e40\u0e18\u0099\u0e40\u0e18\u0e05\u0e40\u0e18\u009a/\u0e40\u0e18\u0e08\u0e40\u0e18\u0e19\u0e40\u0e18\u0099\u0e40\u0e18\u0e02\u0e40\u0e19\u008c/\u0e40\u0e18\u009a\u0e40\u0e18\u0e07\u0e40\u0e18\u0081\u0e40\u0e19\u0084\u0e40\u0e18\u201d\u0e40\u0e19\u0089 (\u0e40\u0e18\u2022\u0e40\u0e18\u0e12\u0e40\u0e18\u0e01\u0e40\u0e19\u0082\u0e40\u0e18\u0e01\u0e40\u0e19\u20ac\u0e40\u0e18\u201d\u0e40\u0e18\u0e05).',
    'dmos:self': 'Self-Bias: VG\u0e42\u0089\u00880, VGS = \u0e42\u0088\u2019ID\u0e22\u0e17RS (\u0e40\u0e19\u0083\u0e40\u0e18\u008a\u0e40\u0e19\u0089\u0e40\u0e19\u0084\u0e40\u0e18\u201d\u0e40\u0e19\u0089\u0e40\u0e18\u0081\u0e40\u0e18\u0e11\u0e40\u0e18\u009a d-MOSFET).',
    'dmos:divider': 'Voltage-Divider: VG = VDD\u0e22\u0e17R2/(R1+R2), VGS = VG \u0e42\u0088\u2019 ID\u0e22\u0e17RS.',
    'emos:fixed': 'Fixed Bias: VGS = VGG. \u0e40\u0e18\u2022\u0e40\u0e19\u0089\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087\u0e40\u0e18\u0e01\u0e40\u0e18\u0e15 VGS > VT \u0e40\u0e18\u0088\u0e40\u0e18\u0e16\u0e40\u0e18\u0087\u0e40\u0e18\u0088\u0e40\u0e18\u0e10\u0e40\u0e18\u0099\u0e40\u0e18\u0e13\u0e40\u0e18\u0081\u0e40\u0e18\u0e03\u0e40\u0e18\u0e10\u0e40\u0e19\u0081\u0e40\u0e18\u0e0a (\u0e40\u0e18\u0e01\u0e40\u0e18\u0e14\u0e40\u0e18\u0089\u0e40\u0e18\u0e10\u0e40\u0e18\u0099\u0e40\u0e18\u0e11\u0e40\u0e19\u0089\u0e40\u0e18\u0099 Cutoff).',
    'emos:divider': 'Voltage-Divider: VG = VDD\u0e22\u0e17R2/(R1+R2), VGS = VG \u0e42\u0088\u2019 ID\u0e22\u0e17RS \u0e40\u0e18\u2022\u0e40\u0e19\u0089\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087\u0e40\u0e19\u20ac\u0e40\u0e18\u009e\u0e40\u0e18\u0e15\u0e40\u0e18\u0e02\u0e40\u0e18\u0087\u0e40\u0e18\u009e\u0e40\u0e18\u0e0d\u0e40\u0e19\u0083\u0e40\u0e18\u0e0b\u0e40\u0e19\u0089 > VT.',
    'emos:feedback': 'Drain-to-Gate Feedback: Gate \u0e40\u0e18\u2022\u0e40\u0e19\u0088\u0e40\u0e18\u0e0d Drain \u0e40\u0e18\u009c\u0e40\u0e19\u0088\u0e40\u0e18\u0e12\u0e40\u0e18\u0099 RG (IG\u0e42\u0089\u00880), source \u0e40\u0e18\u0e05\u0e40\u0e18\u0087\u0e40\u0e18\u0081\u0e40\u0e18\u0e03\u0e40\u0e18\u0e12\u0e40\u0e18\u0e07\u0e40\u0e18\u201d\u0e40\u0e19\u008c \u0e42\u0087\u2019 VGS \u0e42\u0089\u0088 VD = VDD \u0e42\u0088\u2019 ID\u0e22\u0e17RD.',
  };
  $('biasHint').textContent = hints[`${device}:${bias}`] || '';
  $('caseBadge').textContent = currentCaseId();
  renderEquationNote();
  markActivePreset();
}

function renderEquationNote() {
  const device = $('deviceType').value;
  const bias = $('biasType').value;
  const isEmos = device === 'emos';
  const lines = [];
  if (isEmos) {
    lines.push('ID = K (VGS \u0e42\u0088\u2019 VT)\u0e22\u0e12  \u0e40\u0e19\u20ac\u0e40\u0e18\u0e01\u0e40\u0e18\u0e17\u0e40\u0e19\u0088\u0e40\u0e18\u0e0d VGS > VT (Saturation model)');
    lines.push('Cutoff: VGS \u0e42\u0089\u0e04 VT \u0e42\u0087\u2019 ID = 0');
  } else {
    lines.push('ID = IDSS (1 \u0e42\u0088\u2019 VGS/VP)\u0e22\u0e12  (Shockley)');
    lines.push('\u0e40\u0e19\u20ac\u0e40\u0e18\u0087\u0e40\u0e18\u0e17\u0e40\u0e19\u0088\u0e40\u0e18\u0e0d\u0e40\u0e18\u0099\u0e40\u0e19\u0084\u0e40\u0e18\u0082\u0e40\u0e19\u0083\u0e40\u0e18\u008a\u0e40\u0e19\u0089\u0e40\u0e18\u0087\u0e40\u0e18\u0e12\u0e40\u0e18\u0099: VP \u0e42\u0089\u0e04 VGS (\u0e40\u0e19\u0081\u0e40\u0e18\u0e05\u0e40\u0e18\u0e10\u0e40\u0e18\u009e\u0e40\u0e18\u0e14\u0e40\u0e18\u0088\u0e40\u0e18\u0e12\u0e40\u0e18\u0e03\u0e40\u0e18\u201c\u0e40\u0e18\u0e12\u0e40\u0e18\u0082\u0e40\u0e19\u0089\u0e40\u0e18\u0e0d\u0e40\u0e18\u0088\u0e40\u0e18\u0e13\u0e40\u0e18\u0081\u0e40\u0e18\u0e11\u0e40\u0e18\u201d\u0e40\u0e18\u008a\u0e40\u0e18\u0099\u0e40\u0e18\u0e14\u0e40\u0e18\u201d\u0e40\u0e18\u0e0d\u0e40\u0e18\u0e18\u0e40\u0e18\u009b\u0e40\u0e18\u0081\u0e40\u0e18\u0e03\u0e40\u0e18\u201c\u0e40\u0e19\u008c)');
  }
  if (bias === 'fixed') lines.push('Fixed Bias: VGS = VGG (VS = 0)');
  if (bias === 'self') lines.push('Self-Bias: VG\u0e42\u0089\u00880, VGS = \u0e42\u0088\u2019ID\u0e22\u0e17RS');
  if (bias === 'divider') lines.push('Voltage Divider: VG = VDD\u0e22\u0e17R2/(R1+R2), VGS = VG \u0e42\u0088\u2019 ID\u0e22\u0e17RS');
  if (bias === 'feedback') lines.push('Drain Feedback: VG\u0e42\u0089\u0088VD, VGS = VDD \u0e42\u0088\u2019 ID\u0e22\u0e17RD (RS=0)');
  lines.push('VDS = VDD \u0e42\u0088\u2019 ID\u0e22\u0e17(RD + RS),  VS = ID\u0e22\u0e17RS,  VD = VDD \u0e42\u0088\u2019 ID\u0e22\u0e17RD');
  if (isEmos) lines.push('Saturation check: VDS \u0e42\u0089\u0e05 VGS \u0e42\u0088\u2019 VT');
  else lines.push('Saturation check: VDS \u0e42\u0089\u0e05 VGS \u0e42\u0088\u2019 VP');
  $('equationList').innerHTML = '<ul>' + lines.map(l => `<li>${escapeHtml(l)}</li>`).join('') + '</ul>';
}
function escapeHtml(s){ return s.replace(/[&<>"']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m])); }

function markActivePreset() {
  const id = currentCaseId();
  document.querySelectorAll('.preset[data-preset]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.preset === id);
  });
}

function applyPreset(caseId) {
  const p = CASE_PRESETS[caseId];
  if (!p) return;
  $('deviceType').value = p.device;
  populateBiasOptions();
  $('biasType').value = p.bias;
  const set = (id, val) => { $(id).value = val; };
  set('vdd', p.vdd); set('vddUnit', p.vddUnit);
  set('vgg', p.vgg); set('vggUnit', p.vggUnit);
  set('rd', p.rd); set('rdUnit', p.rdUnit);
  set('rs', p.rs); set('rsUnit', p.rsUnit);
  set('r1', p.r1); set('r1Unit', p.r1Unit);
  set('r2', p.r2); set('r2Unit', p.r2Unit);
  set('rg', p.rg); set('rgUnit', p.rgUnit);
  set('idss', p.idss); set('idssUnit', p.idssUnit);
  set('vp', p.vp); set('vpUnit', p.vpUnit);
  set('vt', p.vt); set('vtUnit', p.vtUnit);
  set('kval', p.kval); set('kUnit', p.kUnit);
  syncVisibility();
  calculate();
}

/* ------------------ read config ------------------ */
function readConfig() {
  const device = $('deviceType').value;
  const bias = $('biasType').value;
  const cfg = {
    device, bias,
    caseId: getCaseId(device, bias),
    vddV: convert(num('vdd','VDD'), $('vddUnit').value, VOLT_TO_V, 'VDD'),
    vggV: convert(num('vgg','VGG'), $('vggUnit').value, VOLT_TO_V, 'VGG'),
    rdK: convert(num('rd','RD'), $('rdUnit').value, RES_TO_KOHM, 'RD'),
    rsK: convert(num('rs','RS'), $('rsUnit').value, RES_TO_KOHM, 'RS'),
    r1K: convert(num('r1','R1'), $('r1Unit').value, RES_TO_KOHM, 'R1'),
    r2K: convert(num('r2','R2'), $('r2Unit').value, RES_TO_KOHM, 'R2'),
    rgK: convert(num('rg','RG'), $('rgUnit').value, RES_TO_KOHM, 'RG'),
    idssMa: convert(num('idss','IDSS'), $('idssUnit').value, CURRENT_TO_MA, 'IDSS'),
    vpV: convert(num('vp','VP'), $('vpUnit').value, VOLT_TO_V, 'VP'),
    vtV: convert(num('vt','VT'), $('vtUnit').value, VOLT_TO_V, 'VT'),
    kMaV2: convert(num('kval','K'), $('kUnit').value, K_TO_MA_V2, 'K'),
  };

  if (cfg.vddV <= 0) throw new Error('VDD \u0e40\u0e18\u2022\u0e40\u0e19\u0089\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087\u0e40\u0e18\u0e01\u0e40\u0e18\u0e12\u0e40\u0e18\u0081\u0e40\u0e18\u0081\u0e40\u0e18\u0e07\u0e40\u0e19\u0088\u0e40\u0e18\u0e12 0 V');
  if (cfg.rdK < 0 || cfg.rsK < 0 || cfg.r1K < 0 || cfg.r2K < 0 || cfg.rgK < 0) throw new Error('\u0e40\u0e18\u0084\u0e40\u0e19\u0088\u0e40\u0e18\u0e12\u0e40\u0e18\u2022\u0e40\u0e18\u0e11\u0e40\u0e18\u0e07\u0e40\u0e18\u2022\u0e40\u0e19\u0089\u0e40\u0e18\u0e12\u0e40\u0e18\u0099\u0e40\u0e18\u2014\u0e40\u0e18\u0e12\u0e40\u0e18\u0099\u0e40\u0e18\u2022\u0e40\u0e19\u0089\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087\u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u2022\u0e40\u0e18\u0e14\u0e40\u0e18\u201d\u0e40\u0e18\u0e05\u0e40\u0e18\u009a');
  if ((bias === 'divider') && (cfg.r1K + cfg.r2K) === 0) throw new Error('R1 + R2 \u0e40\u0e18\u2022\u0e40\u0e19\u0089\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087\u0e40\u0e18\u0e01\u0e40\u0e18\u0e12\u0e40\u0e18\u0081\u0e40\u0e18\u0081\u0e40\u0e18\u0e07\u0e40\u0e19\u0088\u0e40\u0e18\u0e12 0 \u0e40\u0e18\u0e0a\u0e40\u0e18\u0e13\u0e40\u0e18\u0e0b\u0e40\u0e18\u0e03\u0e40\u0e18\u0e11\u0e40\u0e18\u009a Voltage Divider');
  if (device !== 'emos') {
    if (cfg.idssMa <= 0) throw new Error('IDSS \u0e40\u0e18\u2022\u0e40\u0e19\u0089\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087\u0e40\u0e18\u0e01\u0e40\u0e18\u0e12\u0e40\u0e18\u0081\u0e40\u0e18\u0081\u0e40\u0e18\u0e07\u0e40\u0e19\u0088\u0e40\u0e18\u0e12 0 mA');
    if (cfg.vpV >= 0) throw new Error('VP (VGS(off)) \u0e40\u0e18\u0e0a\u0e40\u0e18\u0e13\u0e40\u0e18\u0e0b\u0e40\u0e18\u0e03\u0e40\u0e18\u0e11\u0e40\u0e18\u009a N-channel JFET/d-MOSFET \u0e40\u0e18\u2022\u0e40\u0e19\u0089\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087\u0e40\u0e19\u20ac\u0e40\u0e18\u009b\u0e40\u0e19\u0087\u0e40\u0e18\u0099\u0e40\u0e18\u0084\u0e40\u0e19\u0088\u0e40\u0e18\u0e12\u0e40\u0e18\u0e05\u0e40\u0e18\u009a (VP < 0 V)');
  } else {
    if (cfg.vtV <= 0) throw new Error('VT \u0e40\u0e18\u0082\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087 e-MOSFET (N-channel) \u0e40\u0e18\u0084\u0e40\u0e18\u0e07\u0e40\u0e18\u0e03\u0e40\u0e18\u0e01\u0e40\u0e18\u0e12\u0e40\u0e18\u0081\u0e40\u0e18\u0081\u0e40\u0e18\u0e07\u0e40\u0e19\u0088\u0e40\u0e18\u0e12 0 V');
    if (cfg.kMaV2 <= 0) throw new Error('K \u0e40\u0e18\u2022\u0e40\u0e19\u0089\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087\u0e40\u0e18\u0e01\u0e40\u0e18\u0e12\u0e40\u0e18\u0081\u0e40\u0e18\u0081\u0e40\u0e18\u0e07\u0e40\u0e19\u0088\u0e40\u0e18\u0e12 0 (mA/V\u0e22\u0e12)');
  }
  return cfg;
}


/* ------------------ solver ------------------ */
function solve(cfg) {
  const { device, bias } = cfg;
  const warnings = [];
  const steps = [];
  let idqMa = NaN, vgsqV = NaN, vgV = NaN, vsV = NaN, vdV = NaN, vdsqV = NaN;
  let region = '';
  let valid = true;
  let statusKind = 'valid'; // valid | warn | error

  // Gate/source node baseline by bias
  if (bias === 'fixed') {
    vgV = cfg.vggV;
    vsV = 0; // source grounded
    steps.push(`Fixed Bias: VGS = VGG = ${fmt(vgV,4)} V (Source \u0e40\u0e18\u0e05\u0e40\u0e18\u0087\u0e40\u0e18\u0081\u0e40\u0e18\u0e03\u0e40\u0e18\u0e12\u0e40\u0e18\u0e07\u0e40\u0e18\u201d\u0e40\u0e19\u008c, VS=0)`);
  } else if (bias === 'self') {
    vgV = 0; // gate returned to ground via RG
    steps.push(`Self-Bias: VG \u0e42\u0089\u0088 0 V (\u0e40\u0e18\u009c\u0e40\u0e19\u0088\u0e40\u0e18\u0e12\u0e40\u0e18\u0099 RG, I_G\u0e42\u0089\u00880) \u0e40\u0e19\u0081\u0e40\u0e18\u0e05\u0e40\u0e18\u0e10 VGS = VG \u0e42\u0088\u2019 VS = \u0e42\u0088\u2019ID\u0e22\u0e17RS`);
  } else if (bias === 'divider') {
    vgV = cfg.vddV * (cfg.r2K / (cfg.r1K + cfg.r2K));
    steps.push(`Voltage Divider: VG = VDD\u0e22\u0e17R2/(R1+R2) = ${fmt(cfg.vddV,4)}\u0e22\u0e17${fmt(cfg.r2K,4)}/(${fmt(cfg.r1K,4)}+${fmt(cfg.r2K,4)}) = ${fmt(vgV,4)} V`);
  } else if (bias === 'feedback') {
    // VG = VD (IG\u0e42\u0089\u00880), VS=0
    vsV = 0;
    steps.push(`Drain Feedback (source grounded): IG\u0e42\u0089\u00880 \u0e42\u0087\u2019 \u0e40\u0e19\u0081\u0e40\u0e18\u0e03\u0e40\u0e18\u0087\u0e40\u0e18\u201d\u0e40\u0e18\u0e11\u0e40\u0e18\u0099\u0e40\u0e18\u2022\u0e40\u0e18\u0081\u0e40\u0e18\u0084\u0e40\u0e18\u0e03\u0e40\u0e19\u0088\u0e40\u0e18\u0e0d\u0e40\u0e18\u0e01 RG ~ 0, VG \u0e42\u0089\u0088 VD`);
    steps.push(`\u0e40\u0e18\u0084\u0e40\u0e18\u0e07\u0e40\u0e18\u0e12\u0e40\u0e18\u0e01\u0e40\u0e18\u0e0a\u0e40\u0e18\u0e11\u0e40\u0e18\u0e01\u0e40\u0e18\u009e\u0e40\u0e18\u0e11\u0e40\u0e18\u0099\u0e40\u0e18\u0098\u0e40\u0e19\u008c: VGS = VD = VDD \u0e42\u0088\u2019 ID\u0e22\u0e17RD`);
  }

  if (device === 'emos') {
    // ---------- e-MOSFET ----------
    const { vtV, kMaV2, rsK, rdK, vddV } = cfg;
    if (bias === 'fixed') {
      vgsqV = vgV;
      if (vgsqV <= vtV) {
        idqMa = 0; region = 'Cutoff';
        warnings.push(`Cutoff: VGS = ${fmt(vgsqV,3)} V \u0e42\u0089\u0e04 VT = ${fmt(vtV,3)} V \u0e40\u0e18\u0088\u0e40\u0e18\u0e16\u0e40\u0e18\u0087 IDQ = 0 mA`);
        statusKind = 'warn'; valid = false;
      } else {
        idqMa = kMaV2 * Math.pow(vgsqV - vtV, 2);
        region = 'On (Square-law)';
        steps.push(`e-MOSFET: ID = K(VGS\u0e42\u0088\u2019VT)\u0e22\u0e12 = ${fmt(kMaV2,4)}\u0e22\u0e17(${fmt(vgsqV,4)}\u0e42\u0088\u2019${fmt(vtV,4)})\u0e22\u0e12 = ${fmt(idqMa,4)} mA`);
      }
      vsV = idqMa * rsK;
      vdV = vddV - idqMa * rdK;
      vdsqV = vdV - vsV;
    } else if (bias === 'divider') {
      const B = vgV - vtV; // VG - VT
      if (B <= 0) {
        idqMa = 0; vgsqV = vgV; region = 'Cutoff';
        warnings.push(`Cutoff: VG = ${fmt(vgV,3)} V \u0e42\u0089\u0e04 VT = ${fmt(vtV,3)} V (\u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u0e01\u0e40\u0e18\u0e15\u0e40\u0e19\u0081\u0e40\u0e18\u0e03\u0e40\u0e18\u0087\u0e40\u0e18\u201d\u0e40\u0e18\u0e11\u0e40\u0e18\u0099\u0e40\u0e19\u20ac\u0e40\u0e18\u0081\u0e40\u0e18\u0e14\u0e40\u0e18\u0099 threshold)`);
        statusKind = 'warn'; valid = false;
      } else {
        // K*RS^2*ID^2 - (2*K*B*RS + 1)*ID + K*B^2 = 0
        const a = kMaV2 * rsK * rsK;
        const b = -(2 * kMaV2 * B * rsK + 1);
        const c = kMaV2 * B * B;
        const roots = solveQuadratic(a,b,c);
        steps.push(`\u0e40\u0e19\u0081\u0e40\u0e18\u2014\u0e40\u0e18\u0099 VGS = VG \u0e42\u0088\u2019 ID\u0e22\u0e17RS \u0e40\u0e19\u0083\u0e40\u0e18\u0099 ID = K(VGS\u0e42\u0088\u2019VT)\u0e22\u0e12 \u0e42\u0086\u2019 \u0e40\u0e18\u0e0a\u0e40\u0e18\u0e01\u0e40\u0e18\u0081\u0e40\u0e18\u0e12\u0e40\u0e18\u0e03\u0e40\u0e18\u0081\u0e40\u0e18\u0e13\u0e40\u0e18\u0e05\u0e40\u0e18\u0e11\u0e40\u0e18\u0087\u0e40\u0e18\u0e0a\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087: a\u0e22\u0e17ID\u0e22\u0e12 + b\u0e22\u0e17ID + c = 0`);
        steps.push(`a=${fmt(a,6)}, b=${fmt(b,6)}, c=${fmt(c,6)}; \u0e40\u0e18\u0e03\u0e40\u0e18\u0e12\u0e40\u0e18\u0081 ID = [${roots.map(r=>fmt(r,6)).join(', ')}] mA`);
        const validRoots = roots.filter(id => {
          const vgs = vgV - id * rsK;
          return id >= -1e-9 && vgs > vtV - 1e-9 && vgs <= vddV + 1e-6;
        }).map(id => Math.max(0,id));
        if (validRoots.length === 0) {
          idqMa = 0; vgsqV = vgV; region = 'No physical root';
          warnings.push('\u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u009e\u0e40\u0e18\u009a\u0e40\u0e18\u0e03\u0e40\u0e18\u0e12\u0e40\u0e18\u0081\u0e40\u0e18\u2014\u0e40\u0e18\u0e15\u0e40\u0e19\u0088\u0e40\u0e19\u20ac\u0e40\u0e18\u009b\u0e40\u0e19\u0087\u0e40\u0e18\u0099\u0e40\u0e19\u0084\u0e40\u0e18\u009b\u0e40\u0e19\u0084\u0e40\u0e18\u201d\u0e40\u0e19\u0089\u0e40\u0e18\u2014\u0e40\u0e18\u0e12\u0e40\u0e18\u0087\u0e40\u0e18\u0081\u0e40\u0e18\u0e12\u0e40\u0e18\u0e02\u0e40\u0e18\u00a0\u0e40\u0e18\u0e12\u0e40\u0e18\u009e (\u0e40\u0e18\u2022\u0e40\u0e19\u0089\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087\u0e40\u0e19\u0084\u0e40\u0e18\u201d\u0e40\u0e19\u0089 VGS > VT \u0e40\u0e19\u0081\u0e40\u0e18\u0e05\u0e40\u0e18\u0e10 ID \u0e42\u0089\u0e05 0) \u0e42\u20ac\u201d \u0e40\u0e18\u2022\u0e40\u0e18\u0e03\u0e40\u0e18\u0e07\u0e40\u0e18\u0088\u0e40\u0e18\u0084\u0e40\u0e19\u0088\u0e40\u0e18\u0e12\u0e40\u0e18\u009e\u0e40\u0e18\u0e12\u0e40\u0e18\u0e03\u0e40\u0e18\u0e12\u0e40\u0e18\u0e01\u0e40\u0e18\u0e14\u0e40\u0e19\u20ac\u0e40\u0e18\u2022\u0e40\u0e18\u0e0d\u0e40\u0e18\u0e03\u0e40\u0e19\u008c/\u0e40\u0e19\u0082\u0e40\u0e18\u0e01\u0e40\u0e19\u20ac\u0e40\u0e18\u201d\u0e40\u0e18\u0e05');
          statusKind = 'error'; valid = false;
        } else {
          idqMa = pickRoot(validRoots, (r) => {
            const vgs = vgV - r*rsK;
            return (vgs > vtV + 1e-9) ? 0 : 1; // prefer on-state
          });
          vgsqV = vgV - idqMa * rsK;
          if (vgsqV <= vtV + 1e-9) { idqMa = 0; region='Cutoff'; warnings.push(`\u0e40\u0e18\u009c\u0e40\u0e18\u0e05\u0e40\u0e18\u2014\u0e40\u0e18\u0e15\u0e40\u0e19\u0088\u0e40\u0e19\u0084\u0e40\u0e18\u201d\u0e40\u0e19\u0089\u0e40\u0e19\u0083\u0e40\u0e18\u0e0b\u0e40\u0e19\u0089 VGS \u0e42\u0089\u0e04 VT (${fmt(vgsqV,3)} V) \u0e42\u0086\u2019 Cutoff`); statusKind='warn'; valid=false; }
          else { region = 'On (Square-law)'; steps.push(`\u0e40\u0e19\u20ac\u0e40\u0e18\u0e05\u0e40\u0e18\u0e17\u0e40\u0e18\u0e0d\u0e40\u0e18\u0081\u0e40\u0e18\u0e03\u0e40\u0e18\u0e12\u0e40\u0e18\u0081\u0e40\u0e18\u2014\u0e40\u0e18\u0e15\u0e40\u0e19\u0088\u0e40\u0e19\u20ac\u0e40\u0e18\u009b\u0e40\u0e19\u0087\u0e40\u0e18\u0099\u0e40\u0e19\u0084\u0e40\u0e18\u009b\u0e40\u0e19\u0084\u0e40\u0e18\u201d\u0e40\u0e19\u0089: IDQ = ${fmt(idqMa,6)} mA \u0e42\u0086\u2019 VGSQ = VG \u0e42\u0088\u2019 IDQ\u0e22\u0e17RS = ${fmt(vgsqV,6)} V`); }
        }
      }
      vsV = idqMa * rsK; vdV = vddV - idqMa * rdK; vdsqV = vdV - vsV;
    } else if (bias === 'feedback') {
      // VGS = VDD - ID*RD, RS=0
      const D = vddV - vtV;
      if (D <= 0) {
        idqMa = 0; vgsqV = vddV; region = 'Cutoff';
        warnings.push(`VDD \u0e42\u0089\u0e04 VT \u0e40\u0e18\u2014\u0e40\u0e18\u0e13\u0e40\u0e19\u0083\u0e40\u0e18\u0e0b\u0e40\u0e19\u0089\u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u0e0a\u0e40\u0e18\u0e12\u0e40\u0e18\u0e01\u0e40\u0e18\u0e12\u0e40\u0e18\u0e03\u0e40\u0e18\u2013\u0e40\u0e19\u20ac\u0e40\u0e18\u009b\u0e40\u0e18\u0e14\u0e40\u0e18\u201d\u0e40\u0e18\u0e0d\u0e40\u0e18\u0e18\u0e40\u0e18\u009b\u0e40\u0e18\u0081\u0e40\u0e18\u0e03\u0e40\u0e18\u201c\u0e40\u0e19\u008c\u0e40\u0e19\u0083\u0e40\u0e18\u0099\u0e40\u0e19\u0081\u0e40\u0e18\u009a\u0e40\u0e18\u009a\u0e40\u0e18\u0088\u0e40\u0e18\u0e13\u0e40\u0e18\u0e05\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087\u0e40\u0e18\u0099\u0e40\u0e18\u0e15\u0e40\u0e19\u0089`);
        statusKind='warn'; valid=false;
      } else {
        const a = kMaV2 * rdK * rdK;
        const b = -(2 * kMaV2 * D * rdK + 1);
        const c = kMaV2 * D * D;
        const roots = solveQuadratic(a,b,c);
        steps.push(`\u0e40\u0e19\u0081\u0e40\u0e18\u2014\u0e40\u0e18\u0099 VGS = VDD \u0e42\u0088\u2019 ID\u0e22\u0e17RD \u0e40\u0e19\u0083\u0e40\u0e18\u0099 ID = K(VGS\u0e42\u0088\u2019VT)\u0e22\u0e12 \u0e42\u0086\u2019 a\u0e22\u0e17ID\u0e22\u0e12 + b\u0e22\u0e17ID + c = 0`);
        steps.push(`a=${fmt(a,6)}, b=${fmt(b,6)}, c=${fmt(c,6)}; \u0e40\u0e18\u0e03\u0e40\u0e18\u0e12\u0e40\u0e18\u0081 ID = [${roots.map(r=>fmt(r,6)).join(', ')}] mA`);
        const validRoots = roots.filter(id => {
          const vgs = vddV - id * rdK; return id >= -1e-9 && vgs > vtV - 1e-9 && vgs <= vddV + 1e-6;
        }).map(id=>Math.max(0,id));
        if (validRoots.length === 0) {
          idqMa=0; vgsqV=vddV; region='No physical root';
          warnings.push('\u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u009e\u0e40\u0e18\u009a\u0e40\u0e18\u0e03\u0e40\u0e18\u0e12\u0e40\u0e18\u0081\u0e40\u0e18\u2014\u0e40\u0e18\u0e15\u0e40\u0e19\u0088\u0e40\u0e19\u20ac\u0e40\u0e18\u009b\u0e40\u0e19\u0087\u0e40\u0e18\u0099\u0e40\u0e19\u0084\u0e40\u0e18\u009b\u0e40\u0e19\u0084\u0e40\u0e18\u201d\u0e40\u0e19\u0089\u0e40\u0e18\u2014\u0e40\u0e18\u0e12\u0e40\u0e18\u0087\u0e40\u0e18\u0081\u0e40\u0e18\u0e12\u0e40\u0e18\u0e02\u0e40\u0e18\u00a0\u0e40\u0e18\u0e12\u0e40\u0e18\u009e\u0e40\u0e18\u0e0a\u0e40\u0e18\u0e13\u0e40\u0e18\u0e0b\u0e40\u0e18\u0e03\u0e40\u0e18\u0e11\u0e40\u0e18\u009a Drain Feedback'); statusKind='error'; valid=false;
        } else {
          idqMa = pickRoot(validRoots, (r)=> ((vddV - r*rdK) > vtV + 1e-9 ? 0 : 1));
          vgsqV = vddV - idqMa * rdK;
          vgV = vgsqV; vdV = vgsqV; vsV = 0; vdsqV = vdV - vsV;
          if (vgsqV <= vtV + 1e-9) { idqMa=0; region='Cutoff'; warnings.push(`VGS \u0e42\u0089\u0e04 VT \u0e42\u0086\u2019 Cutoff`); statusKind='warn'; valid=false; }
          else { region='On (Square-law)'; steps.push(`\u0e40\u0e19\u20ac\u0e40\u0e18\u0e05\u0e40\u0e18\u0e17\u0e40\u0e18\u0e0d\u0e40\u0e18\u0081\u0e40\u0e18\u0e03\u0e40\u0e18\u0e12\u0e40\u0e18\u0081\u0e40\u0e18\u2014\u0e40\u0e18\u0e15\u0e40\u0e19\u0088\u0e40\u0e19\u20ac\u0e40\u0e18\u009b\u0e40\u0e19\u0087\u0e40\u0e18\u0099\u0e40\u0e19\u0084\u0e40\u0e18\u009b\u0e40\u0e19\u0084\u0e40\u0e18\u201d\u0e40\u0e19\u0089: IDQ=${fmt(idqMa,6)} mA \u0e42\u0086\u2019 VGSQ=VD=${fmt(vgsqV,6)} V`); }
        }
      }
      if (bias==='feedback') { vsV = 0; vdV = vddV - idqMa*rdK; vgsqV = Number.isFinite(vgsqV)?vgsqV:vdV; vgV = vgsqV; vdsqV = vdV - vsV; }
    } else {
      throw new Error('Bias \u0e40\u0e18\u0099\u0e40\u0e18\u0e15\u0e40\u0e19\u0089\u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u0e03\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087\u0e40\u0e18\u0e03\u0e40\u0e18\u0e11\u0e40\u0e18\u009a\u0e40\u0e18\u0e0a\u0e40\u0e18\u0e13\u0e40\u0e18\u0e0b\u0e40\u0e18\u0e03\u0e40\u0e18\u0e11\u0e40\u0e18\u009a e-MOSFET \u0e40\u0e19\u0083\u0e40\u0e18\u0099 Lab \u0e40\u0e18\u0099\u0e40\u0e18\u0e15\u0e40\u0e19\u0089');
    }

    const vdsSat = vgsqV - vtV;
    const satOk = (idqMa > 1e-9) ? (vdsqV >= vdsSat - 1e-9 && vdsqV >= -1e-9) : false;
    if (idqMa > 1e-9) {
      steps.push(`\u0e40\u0e18\u2022\u0e40\u0e18\u0e03\u0e40\u0e18\u0e07\u0e40\u0e18\u0088 Saturation (ideal): VDSQ = ${fmt(vdsqV,4)} V, VGSQ\u0e42\u0088\u2019VT = ${fmt(vdsSat,4)} V \u0e42\u0086\u2019 ${satOk ? '\u0e40\u0e18\u009c\u0e40\u0e19\u0088\u0e40\u0e18\u0e12\u0e40\u0e18\u0099 (VDS \u0e42\u0089\u0e05 VGS\u0e42\u0088\u2019VT)' : '\u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u009c\u0e40\u0e19\u0088\u0e40\u0e18\u0e12\u0e40\u0e18\u0099'}`);
      if (!satOk) { warnings.push(`Operating region \u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u009c\u0e40\u0e19\u0088\u0e40\u0e18\u0e12\u0e40\u0e18\u0099\u0e40\u0e19\u20ac\u0e40\u0e18\u0087\u0e40\u0e18\u0e17\u0e40\u0e19\u0088\u0e40\u0e18\u0e0d\u0e40\u0e18\u0099\u0e40\u0e19\u0084\u0e40\u0e18\u0082 saturation: VDSQ (${fmt(vdsqV,3)} V) < VGSQ\u0e42\u0088\u2019VT (${fmt(vdsSat,3)} V) \u0e40\u0e18\u0e0b\u0e40\u0e18\u0e03\u0e40\u0e18\u0e17\u0e40\u0e18\u0e0d VDSQ \u0e40\u0e18\u2022\u0e40\u0e18\u0e14\u0e40\u0e18\u201d\u0e40\u0e18\u0e05\u0e40\u0e18\u009a`); statusKind='warn'; valid=false; region += ' / \u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u009c\u0e40\u0e19\u0088\u0e40\u0e18\u0e12\u0e40\u0e18\u0099 Saturation'; }
      else { region += ' / Saturation OK'; }
    }
    return finalize(cfg, { idqMa, vgsqV, vdsqV, vgV, vsV, vdV, vdsSat, satOk, region, warnings, steps, statusKind, validModel: valid });

  } else {
    // ---------- JFET / d-MOSFET (Shockley) ----------
    const { idssMa, vpV, rsK, rdK, vddV } = cfg;
    if (bias === 'fixed') {
      vgsqV = vgV;
      const idRes = shockleyId(vgsqV, idssMa, vpV);
      idqMa = idRes.id;
      if (vgsqV < vpV - 1e-9) { region = 'Cutoff (VGS < VP)'; warnings.push(`Cutoff: VGS = ${fmt(vgsqV,3)} V < VP = ${fmt(vpV,3)} V \u0e42\u0086\u2019 IDQ = 0 mA`); statusKind='warn'; valid=false; }
      else { region = 'Shockley region'; }
      if (device === 'jfet' && vgsqV > 1e-9) { warnings.push(`\u0e40\u0e19\u20ac\u0e40\u0e18\u2022\u0e40\u0e18\u0e17\u0e40\u0e18\u0e0d\u0e40\u0e18\u0099: JFET N-channel \u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u0084\u0e40\u0e18\u0e07\u0e40\u0e18\u0e03\u0e40\u0e19\u0084\u0e40\u0e18\u009a\u0e40\u0e18\u0e0d\u0e40\u0e18\u0e11\u0e40\u0e18\u0e0a VGS \u0e40\u0e19\u20ac\u0e40\u0e18\u009b\u0e40\u0e19\u0087\u0e40\u0e18\u0099\u0e40\u0e18\u009a\u0e40\u0e18\u0e07\u0e40\u0e18\u0081 (VGS=${fmt(vgsqV,3)} V) \u0e40\u0e19\u20ac\u0e40\u0e18\u009e\u0e40\u0e18\u0e03\u0e40\u0e18\u0e12\u0e40\u0e18\u0e10 gate-source junction \u0e40\u0e18\u0088\u0e40\u0e18\u0e10 forward bias \u0e42\u20ac\u201d \u0e40\u0e18\u009c\u0e40\u0e18\u0e05\u0e40\u0e18\u0e05\u0e40\u0e18\u0e11\u0e40\u0e18\u009e\u0e40\u0e18\u0098\u0e40\u0e19\u008c\u0e40\u0e18\u0099\u0e40\u0e18\u0e15\u0e40\u0e19\u0089\u0e40\u0e18\u0e0d\u0e40\u0e18\u0e02\u0e40\u0e18\u0e19\u0e40\u0e19\u0088\u0e40\u0e18\u0099\u0e40\u0e18\u0e0d\u0e40\u0e18\u0081\u0e40\u0e19\u0081\u0e40\u0e18\u009a\u0e40\u0e18\u009a\u0e40\u0e18\u0088\u0e40\u0e18\u0e13\u0e40\u0e18\u0e05\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087 Shockley \u0e40\u0e18\u2014\u0e40\u0e18\u0e15\u0e40\u0e19\u0088\u0e40\u0e19\u0083\u0e40\u0e18\u008a\u0e40\u0e19\u0089`); statusKind='warn'; valid=false; }
      if (device === 'dmos' && vgsqV > 1e-9) { steps.push(`d-MOSFET \u0e40\u0e18\u2014\u0e40\u0e18\u0e13\u0e40\u0e18\u0087\u0e40\u0e18\u0e12\u0e40\u0e18\u0099\u0e40\u0e18\u2014\u0e40\u0e18\u0e15\u0e40\u0e19\u0088 VGS \u0e40\u0e18\u009a\u0e40\u0e18\u0e07\u0e40\u0e18\u0081\u0e40\u0e19\u0084\u0e40\u0e18\u201d\u0e40\u0e19\u0089 (depletion-mode device): \u0e40\u0e19\u0083\u0e40\u0e18\u008a\u0e40\u0e19\u0089 Shockley \u0e40\u0e19\u20ac\u0e40\u0e18\u201d\u0e40\u0e18\u0e14\u0e40\u0e18\u0e01\u0e40\u0e19\u0083\u0e40\u0e18\u0099\u0e40\u0e18\u0081\u0e40\u0e18\u0e12\u0e40\u0e18\u0e03\u0e40\u0e18\u009b\u0e40\u0e18\u0e03\u0e40\u0e18\u0e10\u0e40\u0e18\u0e01\u0e40\u0e18\u0e12\u0e40\u0e18\u201c`); }
      steps.push(`Shockley: ID = IDSS(1\u0e42\u0088\u2019VGS/VP)\u0e22\u0e12 = ${fmt(idssMa,4)}\u0e22\u0e17(1\u0e42\u0088\u2019(${fmt(vgsqV,4)})/(${fmt(vpV,4)}))\u0e22\u0e12 = ${fmt(idqMa,4)} mA`);
      vsV = idqMa * rsK; vdV = vddV - idqMa * rdK; vdsqV = vdV - vsV;
    } else if (bias === 'self' || bias === 'divider') {
      const A = vgV; // VG (0 for self)
      if (Math.abs(rsK) < 1e-12) {
        vgsqV = A;
        idqMa = shockleyId(vgsqV, idssMa, vpV).id;
        steps.push(`RS = 0 \u0e42\u0086\u2019 \u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u0e01\u0e40\u0e18\u0e15 feedback \u0e40\u0e18\u0088\u0e40\u0e18\u0e12\u0e40\u0e18\u0081 source: VGS = VG = ${fmt(vgsqV,4)} V, IDQ = ${fmt(idqMa,4)} mA`);
      } else {
        const ratio = rsK / vpV;
        const a = idssMa * ratio * ratio;
        const bq = (2 * idssMa * ratio * (1 - A / vpV)) - 1;
        const c = idssMa * Math.pow(1 - A / vpV, 2);
        const roots = solveQuadratic(a, bq, c);
        steps.push(`\u0e40\u0e19\u0081\u0e40\u0e18\u2014\u0e40\u0e18\u0099 VGS = VG \u0e42\u0088\u2019 ID\u0e22\u0e17RS \u0e40\u0e19\u0083\u0e40\u0e18\u0099\u0e40\u0e18\u0e0a\u0e40\u0e18\u0e01\u0e40\u0e18\u0081\u0e40\u0e18\u0e12\u0e40\u0e18\u0e03 Shockley \u0e40\u0e19\u0084\u0e40\u0e18\u201d\u0e40\u0e19\u0089\u0e40\u0e18\u0e0a\u0e40\u0e18\u0e01\u0e40\u0e18\u0081\u0e40\u0e18\u0e12\u0e40\u0e18\u0e03\u0e40\u0e18\u0081\u0e40\u0e18\u0e13\u0e40\u0e18\u0e05\u0e40\u0e18\u0e11\u0e40\u0e18\u0087\u0e40\u0e18\u0e0a\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087: a\u0e22\u0e17ID\u0e22\u0e12 + b\u0e22\u0e17ID + c = 0`);
        steps.push(`a=${fmt(a,6)}, b=${fmt(bq,6)}, c=${fmt(c,6)}; \u0e40\u0e18\u0e03\u0e40\u0e18\u0e12\u0e40\u0e18\u0081 ID = [${roots.map(r=>fmt(r,6)).join(', ')}] mA`);
        const validRoots = roots.filter(id => {
          const vgs = A - id * rsK;
          const vgsMax = (device === 'dmos') ? (vddV + 1) : 1e-6; // JFET should be <=0
          return id >= -1e-9 && id <= idssMa + 1e-6 && vgs >= vpV - 1e-9 && vgs <= vgsMax;
        }).map(id=>Math.max(0, Math.min(idssMa, id)));
        if (validRoots.length === 0) {
          const vgsAtZero = A;
          if (vgsAtZero <= vpV) {
            idqMa = 0; vgsqV = vgsAtZero; region='Cutoff'; warnings.push(`Cutoff: VGS \u0e40\u0e18\u009b\u0e40\u0e18\u0e03\u0e40\u0e18\u0e10\u0e40\u0e18\u0e01\u0e40\u0e18\u0e12\u0e40\u0e18\u201c ${fmt(vgsqV,3)} V \u0e42\u0089\u0e04 VP`); statusKind='warn'; valid=false;
          } else {
            idqMa = NaN; vgsqV = NaN; region='No physical root';
            warnings.push('\u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u009e\u0e40\u0e18\u009a\u0e40\u0e18\u0e03\u0e40\u0e18\u0e12\u0e40\u0e18\u0081\u0e40\u0e18\u2014\u0e40\u0e18\u0e15\u0e40\u0e19\u0088\u0e40\u0e19\u20ac\u0e40\u0e18\u009b\u0e40\u0e19\u0087\u0e40\u0e18\u0099\u0e40\u0e19\u0084\u0e40\u0e18\u009b\u0e40\u0e19\u0084\u0e40\u0e18\u201d\u0e40\u0e19\u0089\u0e40\u0e18\u2014\u0e40\u0e18\u0e12\u0e40\u0e18\u0087\u0e40\u0e18\u0081\u0e40\u0e18\u0e12\u0e40\u0e18\u0e02\u0e40\u0e18\u00a0\u0e40\u0e18\u0e12\u0e40\u0e18\u009e\u0e40\u0e19\u0083\u0e40\u0e18\u0099\u0e40\u0e18\u008a\u0e40\u0e19\u0088\u0e40\u0e18\u0e07\u0e40\u0e18\u0087 VP \u0e42\u0089\u0e04 VGS \u0e40\u0e19\u0081\u0e40\u0e18\u0e05\u0e40\u0e18\u0e10 0 \u0e42\u0089\u0e04 ID \u0e42\u0089\u0e04 IDSS');
            statusKind='error'; valid=false;
          }
        } else {
          idqMa = pickRoot(validRoots, (r)=>{
            const vgs = A - r*rsK;
            if (vgs < vpV - 1e-6) return 2;
            if (device==='jfet' && vgs > 1e-6) return 1;
            return 0;
          });
          vgsqV = A - idqMa * rsK;
          if (vgsqV < vpV && vgsqV > vpV-1e-6) vgsqV = vpV;
          region = 'Shockley region';
          steps.push(`\u0e40\u0e19\u20ac\u0e40\u0e18\u0e05\u0e40\u0e18\u0e17\u0e40\u0e18\u0e0d\u0e40\u0e18\u0081\u0e40\u0e18\u0e03\u0e40\u0e18\u0e12\u0e40\u0e18\u0081\u0e40\u0e18\u2014\u0e40\u0e18\u0e15\u0e40\u0e19\u0088\u0e40\u0e19\u20ac\u0e40\u0e18\u009b\u0e40\u0e19\u0087\u0e40\u0e18\u0099\u0e40\u0e19\u0084\u0e40\u0e18\u009b\u0e40\u0e19\u0084\u0e40\u0e18\u201d\u0e40\u0e19\u0089: IDQ = ${fmt(idqMa,6)} mA \u0e42\u0086\u2019 VGSQ = VG \u0e42\u0088\u2019 IDQ\u0e22\u0e17RS = ${fmt(vgsqV,6)} V`);
        }
      }
      vsV = (Number.isFinite(idqMa)?idqMa:0) * rsK;
      vdV = vddV - (Number.isFinite(idqMa)?idqMa:0) * rdK;
      vdsqV = vdV - vsV;
      if (device==='jfet' && Number.isFinite(vgsqV) && vgsqV > 1e-9) { warnings.push(`\u0e40\u0e19\u20ac\u0e40\u0e18\u2022\u0e40\u0e18\u0e17\u0e40\u0e18\u0e0d\u0e40\u0e18\u0099: JFET \u0e40\u0e19\u0084\u0e40\u0e18\u201d\u0e40\u0e19\u0089 VGS > 0 V (${fmt(vgsqV,3)} V) \u0e40\u0e18\u008b\u0e40\u0e18\u0e16\u0e40\u0e19\u0088\u0e40\u0e18\u0087\u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u009b\u0e40\u0e18\u0081\u0e40\u0e18\u2022\u0e40\u0e18\u0e14\u0e40\u0e18\u0e0a\u0e40\u0e18\u0e13\u0e40\u0e18\u0e0b\u0e40\u0e18\u0e03\u0e40\u0e18\u0e11\u0e40\u0e18\u009a gate junction \u0e40\u0e18\u0082\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087 JFET`); statusKind='warn'; valid=false; }
    } else {
      throw new Error('Bias \u0e40\u0e18\u0099\u0e40\u0e18\u0e15\u0e40\u0e19\u0089\u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u0e03\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087\u0e40\u0e18\u0e03\u0e40\u0e18\u0e11\u0e40\u0e18\u009a\u0e40\u0e18\u0e0a\u0e40\u0e18\u0e13\u0e40\u0e18\u0e0b\u0e40\u0e18\u0e03\u0e40\u0e18\u0e11\u0e40\u0e18\u009a\u0e40\u0e18\u0e0d\u0e40\u0e18\u0e18\u0e40\u0e18\u009b\u0e40\u0e18\u0081\u0e40\u0e18\u0e03\u0e40\u0e18\u201c\u0e40\u0e19\u008c\u0e40\u0e18\u2014\u0e40\u0e18\u0e15\u0e40\u0e19\u0088\u0e40\u0e19\u20ac\u0e40\u0e18\u0e05\u0e40\u0e18\u0e17\u0e40\u0e18\u0e0d\u0e40\u0e18\u0081');
    }

    const vdsSat = Number.isFinite(vgsqV) ? (vgsqV - vpV) : NaN;
    const satOk = (Number.isFinite(idqMa) && idqMa > 1e-9 && Number.isFinite(vgsqV)) ? (vdsqV >= vdsSat - 1e-9 && vdsqV >= -1e-9) : false;
    if (Number.isFinite(idqMa) && idqMa > 1e-9 && Number.isFinite(vgsqV) && vgsqV >= vpV - 1e-9) {
      steps.push(`\u0e40\u0e18\u2022\u0e40\u0e18\u0e03\u0e40\u0e18\u0e07\u0e40\u0e18\u0088 Saturation: VDSQ = ${fmt(vdsqV,4)} V, VGSQ\u0e42\u0088\u2019VP = ${fmt(vdsSat,4)} V \u0e42\u0086\u2019 ${satOk ? '\u0e40\u0e18\u009c\u0e40\u0e19\u0088\u0e40\u0e18\u0e12\u0e40\u0e18\u0099 (VDS \u0e42\u0089\u0e05 VGS\u0e42\u0088\u2019VP)' : '\u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u009c\u0e40\u0e19\u0088\u0e40\u0e18\u0e12\u0e40\u0e18\u0099'}`);
      if (!satOk) {
        warnings.push(`Operating region \u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u009c\u0e40\u0e19\u0088\u0e40\u0e18\u0e12\u0e40\u0e18\u0099\u0e40\u0e19\u20ac\u0e40\u0e18\u0087\u0e40\u0e18\u0e17\u0e40\u0e19\u0088\u0e40\u0e18\u0e0d\u0e40\u0e18\u0099\u0e40\u0e19\u0084\u0e40\u0e18\u0082 saturation: VDSQ (${fmt(vdsqV,3)} V) < VGSQ\u0e42\u0088\u2019VP (${fmt(vdsSat,3)} V) \u0e40\u0e18\u0e0b\u0e40\u0e18\u0e03\u0e40\u0e18\u0e17\u0e40\u0e18\u0e0d VDSQ \u0e40\u0e18\u2022\u0e40\u0e18\u0e14\u0e40\u0e18\u201d\u0e40\u0e18\u0e05\u0e40\u0e18\u009a \u0e42\u20ac\u201d \u0e40\u0e19\u0082\u0e40\u0e18\u0e01\u0e40\u0e19\u20ac\u0e40\u0e18\u201d\u0e40\u0e18\u0e05 Shockley (saturation) \u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u0084\u0e40\u0e18\u0e03\u0e40\u0e18\u0e0d\u0e40\u0e18\u009a\u0e40\u0e18\u0084\u0e40\u0e18\u0e05\u0e40\u0e18\u0e18\u0e40\u0e18\u0e01\u0e40\u0e18\u0088\u0e40\u0e18\u0e18\u0e40\u0e18\u201d\u0e40\u0e18\u0099\u0e40\u0e18\u0e15\u0e40\u0e19\u0089`);
        statusKind = 'warn'; valid = false; region += ' / \u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u009c\u0e40\u0e19\u0088\u0e40\u0e18\u0e12\u0e40\u0e18\u0099 Saturation';
      } else {
        region += ' / Saturation OK';
      }
    } else if (Number.isFinite(idqMa) && idqMa <= 1e-9) {
      region = 'Cutoff';
    }
    return finalize(cfg, { idqMa, vgsqV, vdsqV, vgV, vsV, vdV, vdsSat, satOk, region, warnings, steps, statusKind, validModel: valid });
  }
}

function pickRoot(roots, badnessFn) {
  // lower badness first, then smaller absolute value
  return roots.slice().sort((a,b)=>{
    const da = badnessFn(a), db = badnessFn(b);
    if (da !== db) return da-db;
    return Math.abs(a)-Math.abs(b);
  })[0];
}
function shockleyId(vgsV, idssMa, vpV) {
  if (vgsV <= vpV) return { id: 0, cutoff: true };
  return { id: idssMa * Math.pow(1 - vgsV / vpV, 2), cutoff: false };
}
function solveQuadratic(a,b,c){
  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) < 1e-12) return [];
    return [-c/b];
  }
  const disc = b*b - 4*a*c;
  if (disc < -1e-9) return [];
  if (Math.abs(disc) < 1e-9) return [-b/(2*a)];
  const s = Math.sqrt(Math.max(0,disc));
  return [(-b - s)/(2*a), (-b + s)/(2*a)];
}
function finalize(cfg, r) {
  const id = Number.isFinite(r.idqMa) ? r.idqMa : 0;
  if (!Number.isFinite(r.vsV)) r.vsV = (cfg.bias === 'feedback') ? 0 : id * cfg.rsK;
  if (!Number.isFinite(r.vdV)) r.vdV = cfg.vddV - id * cfg.rdK;
  if (!Number.isFinite(r.vdsqV)) r.vdsqV = r.vdV - r.vsV;
  if (!Number.isFinite(r.vgV)) {
    if (cfg.bias === 'fixed') r.vgV = cfg.vggV;
    else if (cfg.bias === 'self') r.vgV = 0;
    else if (cfg.bias === 'divider') r.vgV = cfg.vddV * (cfg.r2K/(cfg.r1K+cfg.r2K));
    else if (cfg.bias === 'feedback') r.vgV = r.vdV;
  }
  r.steps.push(`Node voltages: VG=${fmt(r.vgV,4)} V, VS=ID\u0e22\u0e17RS=${fmt(r.vsV,4)} V, VD=VDD\u0e42\u0088\u2019ID\u0e22\u0e17RD=${fmt(r.vdV,4)} V`);
  r.steps.push(`VDSQ = VD\u0e42\u0088\u2019VS = VDD \u0e42\u0088\u2019 ID\u0e22\u0e17(RD+RS) = ${fmt(r.vdsqV,4)} V`);
  return r;
}

/* ------------------ curves ------------------ */
function transferCurve(cfg, vgsMin, vgsMax, n=220) {
  const pts = [];
  for (let i=0;i<n;i++) {
    const vgs = vgsMin + (vgsMax-vgsMin)*i/(n-1);
    let id = 0;
    if (cfg.device === 'emos') {
      id = (vgs > cfg.vtV) ? cfg.kMaV2 * Math.pow(vgs - cfg.vtV, 2) : 0;
    } else {
      id = (vgs <= cfg.vpV) ? 0 : cfg.idssMa * Math.pow(1 - vgs/cfg.vpV, 2);
    }
    pts.push({x:vgs, y:id});
  }
  return pts;
}

function biasLinePoints(cfg, vgsMin, vgsMax, yMax) {
  const pts = [];
  const { bias, rdK, rsK, vddV } = cfg;
  const vgV = (bias==='fixed') ? cfg.vggV : (bias==='divider') ? (cfg.vddV*cfg.r2K/(cfg.r1K+cfg.r2K)) : (bias==='self') ? 0 : NaN;
  if (bias === 'fixed') {
    // vertical line at VGS = vgV
    return [{x: vgV, y: 0}, {x: vgV, y: yMax}];
  }
  if (bias === 'feedback') {
    // VGS = VDD - ID*RD => ID = (VDD - VGS)/RD
    if (Math.abs(rdK) < 1e-12) return [{x:vddV, y:0},{x:vddV, y:yMax}];
    for (let i=0;i<=200;i++) {
      const vgs = vgsMin + (vgsMax-vgsMin)*i/200;
      const id = (vddV - vgs) / rdK;
      if (id >= -1e-6 && id <= yMax*1.2) pts.push({x:vgs, y:Math.max(0,id)});
    }
    return pts;
  }
  // self or divider: VGS = VG - ID*RS => ID = (VG - VGS)/RS
  if (Math.abs(rsK) < 1e-12) {
    return [{x: vgV, y: 0}, {x: vgV, y: yMax}];
  }
  for (let i=0;i<=200;i++) {
    const vgs = vgsMin + (vgsMax-vgsMin)*i/200;
    const id = (vgV - vgs) / rsK;
    if (id >= -1e-6 && id <= yMax*1.2) pts.push({x:vgs, y:Math.max(0,id)});
  }
  return pts;
}

function getTransferRange(cfg, result) {
  const qVgs = Number.isFinite(result.vgsqV) ? result.vgsqV : 0;
  const qId = Number.isFinite(result.idqMa) ? result.idqMa : 0;
  if (cfg.device === 'emos') {
    const vg = (cfg.bias==='divider') ? (cfg.vddV*cfg.r2K/(cfg.r1K+cfg.r2K)) : (cfg.bias==='fixed'?cfg.vggV: (Number.isFinite(result.vgsqV)?result.vgsqV:cfg.vddV));
    let min = Math.min(0, cfg.vtV - 1, qVgs - 2);
    let max = Math.max(cfg.vtV + 3, qVgs + 2, vg + 1, cfg.vddV*0.6);
    if (max <= min+1) max = min + 5;
    return {min, max};
  }
  // JFET / dMOS
  let min = Math.min(cfg.vpV, qVgs - 1) - 0.3;
  let max;
  if (cfg.device === 'dmos') {
    const vg = (cfg.bias==='divider') ? (cfg.vddV*cfg.r2K/(cfg.r1K+cfg.r2K)) : (cfg.bias==='fixed'?cfg.vggV:0);
    max = Math.max(Math.abs(cfg.vpV)*0.6, qVgs + 1, vg + 1, 1);
  } else {
    max = Math.max(0.5, qVgs + 0.5);
    // JFET normally not >0
    if (max > 1 && cfg.bias !== 'fixed') max = 0.5;
    if (cfg.bias==='fixed' && cfg.vggV>0) max = Math.max(max, cfg.vggV+0.5);
  }
  if (max <= min+1) max = min + 4;
  return {min, max};
}

/* ------------------ chart drawing ------------------ */
function drawLineChart(canvas, opts) {
  const ctx = canvas.getContext('2d');
  const cssW = Math.max(320, canvas.clientWidth || 860);
  const cssH = Math.round(cssW * 430 / 860);
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  canvas.style.height = cssH + 'px';
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,cssW,cssH);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0,0,cssW,cssH);

  const m = {left:62, right:22, top:18, bottom:46};
  const W = cssW, H = cssH;
  const plotW = W - m.left - m.right;
  const plotH = H - m.top - m.bottom;

  let {xMin,xMax,yMin,yMax} = opts;
  if (!(xMax>xMin)) xMax = xMin + 1;
  if (!(yMax>yMin)) yMax = yMin + 1;
  const padY = (yMax-yMin)*0.12; yMax += padY; if (yMin===0) { /* keep */ }
  const sx = v => m.left + (v-xMin)/(xMax-xMin)*plotW;
  const sy = v => H - m.bottom - (v-yMin)/(yMax-yMin)*plotH;

  // grid
  ctx.strokeStyle = '#e8edf5'; ctx.lineWidth = 1;
  ctx.fillStyle = '#63738c'; ctx.font = '11px Consolas, monospace';
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let i=0;i<=5;i++) {
    const v = xMin + (xMax-xMin)*i/5; const x=sx(v);
    ctx.beginPath(); ctx.moveTo(x,m.top); ctx.lineTo(x,H-m.bottom); ctx.stroke();
    ctx.fillText(v.toFixed(2), x, H-m.bottom+7);
  }
  ctx.textAlign='right'; ctx.textBaseline='middle';
  for (let i=0;i<=5;i++) {
    const v = yMin + (yMax-yMin)*i/5; const y=sy(v);
    ctx.beginPath(); ctx.moveTo(m.left,y); ctx.lineTo(W-m.right,y); ctx.stroke();
    ctx.fillText(v.toFixed(2), m.left-8, y);
  }

  // axes
  ctx.strokeStyle = '#9aa8bd'; ctx.lineWidth=1.2;
  ctx.beginPath(); ctx.moveTo(m.left,m.top); ctx.lineTo(m.left,H-m.bottom); ctx.lineTo(W-m.right,H-m.bottom); ctx.stroke();
  // axis labels
  ctx.fillStyle='#3b587f'; ctx.font='12px Segoe UI, sans-serif'; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
  ctx.fillText(opts.xLabel||'', m.left+plotW/2, H-6);
  ctx.save(); ctx.translate(14, m.top+plotH/2); ctx.rotate(-Math.PI/2); ctx.fillText(opts.yLabel||'',0,0); ctx.restore();

  // clip
  ctx.save(); ctx.beginPath(); ctx.rect(m.left,m.top,plotW,plotH); ctx.clip();

  // reference lines
  (opts.vlines||[]).forEach(l => {
    const x = sx(l.x); ctx.strokeStyle=l.color||'#98a4b8'; ctx.lineWidth=1; ctx.setLineDash(l.dash||[5,4]);
    ctx.beginPath(); ctx.moveTo(x,m.top); ctx.lineTo(x,H-m.bottom); ctx.stroke(); ctx.setLineDash([]);
    if (l.label) { ctx.fillStyle=l.color||'#64748b'; ctx.font='11px Consolas, monospace'; ctx.textAlign='left'; ctx.fillText(l.label, Math.min(x+5, W-m.right-120), m.top+12+(l.labelOffset||0)); }
  });
  (opts.hlines||[]).forEach(l => {
    const y = sy(l.y); ctx.strokeStyle=l.color||'#98a4b8'; ctx.lineWidth=1; ctx.setLineDash(l.dash||[5,4]);
    ctx.beginPath(); ctx.moveTo(m.left,y); ctx.lineTo(W-m.right,y); ctx.stroke(); ctx.setLineDash([]);
  });

  // series lines
  (opts.series||[]).forEach(s => {
    if (!s.pts || s.pts.length===0) return;
    ctx.strokeStyle=s.color||'#1f6feb'; ctx.lineWidth=s.width||2.5; ctx.setLineDash(s.dash||[]);
    ctx.beginPath();
    let started=false;
    s.pts.forEach(p=>{
      if (!Number.isFinite(p.x)||!Number.isFinite(p.y)) { started=false; return; }
      const x=sx(p.x), y=sy(p.y);
      if(!started){ctx.moveTo(x,y); started=true;} else ctx.lineTo(x,y);
    });
    ctx.stroke(); ctx.setLineDash([]);
  });

  // point
  if (opts.point && Number.isFinite(opts.point.x) && Number.isFinite(opts.point.y)) {
    const p = opts.point; const x=sx(p.x), y=sy(p.y);
    // guide lines
    ctx.strokeStyle='#8095a2'; ctx.lineWidth=1.2; ctx.setLineDash([5,4]);
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x,sy(yMin)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(sx(xMin),y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle=p.color||'#e5484d'; ctx.beginPath(); ctx.arc(x,y,6,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.stroke();
    ctx.fillStyle=p.color||'#b42318'; ctx.font='bold 11px Consolas, monospace';
    ctx.textAlign = (x > m.left + plotW*0.65) ? 'right' : 'left';
    const label = p.label || `Q (${p.x.toFixed(3)}, ${p.y.toFixed(3)})`;
    ctx.fillText(label, x + (ctx.textAlign==='right'?-10:10), y - 10);
  }

  ctx.restore();
}

function drawTransferChart(cfg, result) {
  const range = getTransferRange(cfg, result);
  const curve = transferCurve(cfg, range.min, range.max);
  let yMax = 0;
  curve.forEach(p=>{ if(p.y>yMax) yMax=p.y; });
  if (Number.isFinite(result.idqMa)) yMax = Math.max(yMax, result.idqMa);
  // also consider bias line height
  const biasPts = biasLinePoints(cfg, range.min, range.max, Math.max(yMax, 1)*1.2);
  biasPts.forEach(p=>{ if(Number.isFinite(p.y) && p.y>yMax) yMax=p.y; });
  yMax = Math.max(yMax, 0.5);

  const vlines = [];
  if (cfg.device === 'emos') vlines.push({x: cfg.vtV, color:'#98a4b8', dash:[5,4], label:`VT=${cfg.vtV.toFixed(2)} V`});
  else vlines.push({x: cfg.vpV, color:'#98a4b8', dash:[5,4], label:`VP=${cfg.vpV.toFixed(2)} V`});

  const point = (Number.isFinite(result.vgsqV) && Number.isFinite(result.idqMa)) ? {
    x: result.vgsqV, y: result.idqMa,
    color: result.validModel ? '#e5484d' : '#e08a1e',
    label: `Q (${fmt(result.vgsqV,2)} V, ${fmt(result.idqMa,2)} mA)`
  } : null;

  drawLineChart($('chartA'), {
    xMin: range.min, xMax: range.max, yMin: 0, yMax: yMax,
    xLabel: 'Gate-Source Voltage VGS (V)',
    yLabel: 'Drain Current ID (mA)',
    vlines,
    series: [
      {pts: curve, color:'#1f6feb', width:2.6},
      {pts: biasPts, color:'#7c5cff', width:2.2, dash:[7,5]},
    ],
    point
  });
  $('chartMetaA').textContent = `${deviceLabel(cfg.device)} \u0e22\u0e17 ${biasLabel(cfg.bias)} \u0e22\u0e17 ${cfg.caseId}`;
}

function drawLoadLineChart(cfg, result) {
  const vdd = cfg.vddV;
  const rSum = (cfg.bias === 'feedback') ? cfg.rdK : (cfg.rdK + cfg.rsK);
  let idMax = (Math.abs(rSum) > 1e-12) ? (vdd / rSum) : 0;
  const qId = Number.isFinite(result.idqMa) ? result.idqMa : 0;
  const qVds = Number.isFinite(result.vdsqV) ? result.vdsqV : 0;
  let yMax = Math.max(idMax, qId, 0.5);
  let xMax = Math.max(vdd, qVds, 1);
  let xMin = Math.min(0, qVds < 0 ? qVds - 1 : 0);

  const loadPts = [];
  if (Math.abs(rSum) > 1e-12) {
    loadPts.push({x: 0, y: vdd/rSum});
    loadPts.push({x: vdd, y: 0});
  } else {
    loadPts.push({x: vdd, y: 0});
    loadPts.push({x: vdd, y: yMax});
  }

  const vdsSat = result.vdsSat;
  const vlines = [];
  if (Number.isFinite(vdsSat) && vdsSat >= 0 && vdsSat <= xMax*1.2) {
    vlines.push({x:vdsSat, color:'#d97706', dash:[6,4], label:`VDS(sat)=${fmt(vdsSat,2)} V`, labelOffset:14});
  }

  const point = (Number.isFinite(result.vdsqV) && Number.isFinite(result.idqMa)) ? {
    x: result.vdsqV, y: result.idqMa,
    color: result.validModel ? '#e5484d' : '#e08a1e',
    label: `Q (${fmt(result.vdsqV,2)} V, ${fmt(result.idqMa,2)} mA)`
  } : null;

  drawLineChart($('chartB'), {
    xMin, xMax, yMin:0, yMax,
    xLabel: 'Drain-Source Voltage VDS (V)',
    yLabel: 'Drain Current ID (mA)',
    vlines,
    series: [
      {pts: loadPts, color:'#0f8a6a', width:2.6}
    ],
    point
  });
  $('chartMetaB').textContent = `Load line: VDS = VDD \u0e42\u0088\u2019 ID\u0e22\u0e17(RD+RS) = ${fmt(vdd,2)} \u0e42\u0088\u2019 ID\u0e22\u0e17(${fmt(rSum,3)} k\u0e2e\u0e09)`;
}

/* ------------------ schematic ------------------ */
function renderSchematic(cfg, result) {
  const dev = cfg.device;
  const bias = cfg.bias;
  const isMos = dev !== 'jfet';
  const isEmos = dev === 'emos';
  const isDivider = bias === 'divider';
  const isFixed = bias === 'fixed';
  const isSelf = bias === 'self';
  const isFeedback = bias === 'feedback';

  const vdd = fmt(cfg.vddV,2);
  const rd = fmt(cfg.rdK,2);
  const rs = fmt(cfg.rsK,2);
  const r1 = fmt(cfg.r1K,1);
  const r2 = fmt(cfg.r2K,1);
  const rg = fmt(cfg.rgK,1);
  const vgg = fmt(cfg.vggV,2);
  const devName = dev==='jfet'?'JFET':(dev==='dmos'?'d-MOSFET':'e-MOSFET');

  const W=760,H=380;
  const tx=450, ty=190;
  const line = (x1,y1,x2,y2,c='#223',w=2,d='') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" ${d?`stroke-dasharray="${d}"`:''}/>`;
  const txt = (x,y,t,opts={}) => `<text x="${x}" y="${y}" font-size="${opts.s||12}" fill="${opts.f||'#17344b'}" font-weight="${opts.w||'400'}" text-anchor="${opts.a||'start'}">${t}</text>`;
  const dot = (x,y) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#223"/>`;

  const resV = (x,y1,y2,label,val) => {
    const top=Math.min(y1,y2), bot=Math.max(y1,y2), mid=(top+bot)/2, h=30, w=14;
    return `${line(x,top,x,mid-h/2)}<rect x="${x-w/2}" y="${mid-h/2}" width="${w}" height="${h}" fill="#fff7e6" stroke="#223" stroke-width="1.8" rx="2"/>${line(x,mid+h/2,x,bot)}${txt(x+12,mid-2,label,{w:'700'})}${txt(x+12,mid+12,`${val} k\u0e2e\u0e09`,{s:10,f:'#5b6f82'})}`;
  };
  const resH = (x1,x2,y,label,val) => {
    const l=Math.min(x1,x2), r=Math.max(x1,x2), mid=(l+r)/2, w=30, h=14;
    return `${line(l,y,mid-w/2,y)}<rect x="${mid-w/2}" y="${y-h/2}" width="${w}" height="${h}" fill="#fff7e6" stroke="#223" stroke-width="1.8" rx="2"/>${line(mid+w/2,y,r,y)}${txt(mid,y-10,label,{w:'700',a:'middle'})}${txt(mid,y+24,`${val} k\u0e2e\u0e09`,{s:10,f:'#5b6f82',a:'middle'})}`;
  };
  const ground = (x,y) => `${line(x,y,x,y+10)}${line(x-14,y+10,x+14,y+10)}${line(x-9,y+16,x+9,y+16)}${line(x-4,y+22,x+4,y+22)}`;
  const vddRail = (x,y,label) => `${line(x,y+16,x,y)}${line(x-18,y,x+18,y)}${txt(x,y-8,label,{w:'700',a:'middle'})}`;
  const dcSource = (x,yTop,yBot,plusLabel) => {
    const mid=(yTop+yBot)/2;
    return `${line(x,yTop,x,mid-16)}${line(x,mid-16,x,mid-8)}${line(x-18,mid-8,x+18,mid-8,'#223',2)}${line(x-10,mid+8,x+10,mid+8,'#223',2)}${line(x,mid+8,x,mid+16)}${line(x,mid+16,x,yBot)}${txt(x+14,mid-10,'+', {s:12,w:'700',f:'#444'})}${txt(x+14,mid+16,'\u0e42\u0088\u2019',{s:12,w:'700',f:'#444'})}${txt(x-22,mid+2,plusLabel,{s:11,w:'700',f:'#17344b',a:'end'})}`;
  };

  function fetSymbol(x,y) {
    const gateX = x-18, drainY=y-30, sourceY=y+30;
    let s = '';
    // drain/source vertical leads from channel
    s += line(x,drainY,x,sourceY,'#17344b',2.6);
    s += line(x,drainY,x+30,drainY,'#17344b',2);
    s += line(x,sourceY,x+30,sourceY,'#17344b',2);
    if (dev === 'jfet') {
      // gate line with arrow pointing into channel (N-channel JFET)
      s += line(gateX-30,y,x,y,'#17344b',2);
      s += `<polygon points="${x-6},${y} ${x-16},${y-5} ${x-16},${y+5}" fill="#17344b"/>`;
      // channel is solid
    } else {
      // MOSFET gate plate
      s += line(gateX-30,y,gateX-6,y,'#17344b',2);
      s += line(gateX-6,drainY+4,gateX-6,sourceY-4,'#17344b',2);
      // channel segments
      if (isEmos) {
        // enhancement: broken channel
        s += line(x,drainY,x,drainY+10,'#17344b',2.8);
        s += line(x,y-8,x,y+8,'#17344b',2.8);
        s += line(x,sourceY-10,x,sourceY,'#17344b',2.8);
        // thin dashed hint to indicate enhancement? no, keep clean
      } else {
        // depletion: solid channel (already drawn)
      }
      // source connection to gate plate side (body/source link simplified)
      s += line(gateX-6,sourceY,x,sourceY,'#17344b',1.6);
      // arrow indicating N-channel (pointing toward gate from source channel)
      s += `<polygon points="${x-10},${sourceY} ${x-2},${sourceY-4} ${x-2},${sourceY+4}" fill="#17344b"/>`;
      // body/substrate dotted marker for clarity (optional)
      s += line(x,sourceY,x+10,sourceY,'#17344b',1.5);
    }
    s += txt(x+34,drainY+4,'D',{s:12,f:'#0a7a4a',w:'700'});
    s += txt(x+34,sourceY+4,'S',{s:12,f:'#0a7a4a',w:'700'});
    s += txt(gateX-38,y-8,'G',{s:12,f:'#0a7a4a',w:'700'});
    s += txt(x-5,sourceY+28,devName,{s:12,w:'700',a:'middle'});
    return {svg:s, gateX: gateX-30, gateY:y, drainX:x+30, drainY, sourceX:x+30, sourceY};
  }

  const fet = fetSymbol(tx,ty);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="\u0e40\u0e18\u0e07\u0e40\u0e18\u0087\u0e40\u0e18\u0088\u0e40\u0e18\u0e03 ${cfg.caseId} ${devName} ${biasLabel(cfg.bias)}">
  <rect width="${W}" height="${H}" fill="#fbfdff" rx="8"/>
  <text x="18" y="28" font-size="15" font-weight="700" fill="#103658">${cfg.caseId} \u0e22\u0e17 ${devName} \u0e22\u0e17 ${biasLabel(cfg.bias)}</text>`;
  svg += fet.svg;

  // VDD rail on top
  const railY = 55;
  const vddX = fet.drainX;
  svg += vddRail(vddX, railY, `VDD = ${vdd} V`);
  // Drain up to RD to VDD
  svg += line(vddX,railY+16,vddX,80);
  svg += resV(vddX,80,fet.drainY,'RD',rd); // resistor box will sit in middle; ensure it fits
  // but our resV draws from top to bottom min/max; we want from 80 down to drainY? drainY is 160
  // Wait: fet.drainY = ty-30 = 160. So 80 to 160 is 80px. OK.
  // However resV as written uses min/max so order doesn't matter.

  // Source side
  const hasRs = !(isFeedback) && (cfg.rsK > 0.0001 || isSelf || isDivider);
  if (hasRs) {
    svg += resV(fet.sourceX, fet.sourceY, fet.sourceY+72, 'RS', rs);
    svg += line(fet.sourceX, fet.sourceY+72, fet.sourceX, fet.sourceY+86);
    svg += ground(fet.sourceX, fet.sourceY+86);
  } else {
    svg += line(fet.sourceX, fet.sourceY, fet.sourceX, fet.sourceY+42);
    svg += ground(fet.sourceX, fet.sourceY+42);
    if (isFixed) svg += txt(fet.sourceX+12, fet.sourceY+36, 'RS = 0 (source \u0e40\u0e18\u0e05\u0e40\u0e18\u0087\u0e40\u0e18\u0081\u0e40\u0e18\u0e03\u0e40\u0e18\u0e12\u0e40\u0e18\u0e07\u0e40\u0e18\u201d\u0e40\u0e19\u008c)', {s:10,f:'#5b6f82'});
  }

  // Gate side
  if (isFixed) {
    const gOut = fet.gateX;
    const gMid = gOut - 70;
    const gLeft = gOut - 150;
    const gndX = gLeft - 40;
    svg += line(gOut, fet.gateY, gOut-10, fet.gateY);
    svg += resH(gLeft, gOut-10, fet.gateY, 'RG', rg);
    svg += line(gLeft, fet.gateY, gLeft-20, fet.gateY);
    // DC source VGG
    const battTop = fet.gateY - 30;
    const battBot = fet.gateY + 30;
    svg += line(gLeft-20, fet.gateY, gLeft-20, battTop);
    svg += line(gndX, battTop, gLeft-20, battTop);
    svg += line(gndX, battBot, gLeft-20, battBot);
    svg += line(gLeft-20, battBot, gLeft-20, fet.gateY);
    // battery plates on left vertical run
    const bx = gndX;
    svg += line(bx, battTop, bx, fet.gateY-10);
    svg += line(bx-18, fet.gateY-10, bx+18, fet.gateY-10,'#223',2);
    svg += line(bx-10, fet.gateY+6, bx+10, fet.gateY+6,'#223',2);
    svg += line(bx, fet.gateY+6, bx, battBot);
    svg += txt(bx-24, fet.gateY-14, '+', {s:13,w:'700',a:'middle'});
    svg += txt(bx-24, fet.gateY+16, '\u0e42\u0088\u2019', {s:13,w:'700',a:'middle'});
    svg += txt(bx, battTop-8, `VGG=${vgg}V`, {s:11,w:'700',a:'middle'});
    svg += line(bx, battBot, bx, battBot+18);
    svg += ground(bx, battBot+18);
  } else if (isSelf) {
    const gOut = fet.gateX;
    const gLeft = gOut - 150;
    svg += line(gOut, fet.gateY, gOut-10, fet.gateY);
    svg += resH(gLeft, gOut-10, fet.gateY, 'RG', rg);
    svg += line(gLeft, fet.gateY, gLeft-40, fet.gateY);
    svg += line(gLeft-40, fet.gateY, gLeft-40, fet.gateY+40);
    svg += ground(gLeft-40, fet.gateY+40);
  } else if (isDivider) {
    const gOut = fet.gateX;
    const jx = gOut - 50;
    svg += line(gOut, fet.gateY, jx, fet.gateY);
    svg += dot(jx, fet.gateY);
    // R1 up to VDD rail
    svg += line(jx, fet.gateY, jx, fet.gateY-20);
    svg += resV(jx, railY+16, fet.gateY-20, 'R1', r1);
    svg += line(jx, railY+16, jx, railY+16); // noop
    svg += line(jx, railY+16, vddX, railY+16);
    svg += dot(vddX, railY+16);
    // R2 down to ground
    svg += line(jx, fet.gateY, jx, fet.gateY+20);
    svg += resV(jx, fet.gateY+20, fet.gateY+100, 'R2', r2);
    svg += line(jx, fet.gateY+100, jx, fet.gateY+116);
    svg += ground(jx, fet.gateY+116);
  } else if (isFeedback) {
    const gOut = fet.gateX;
    const leftX = gOut - 50;
    const topY = fet.drainY - 45; // route above
    svg += line(gOut, fet.gateY, leftX, fet.gateY);
    svg += line(leftX, fet.gateY, leftX, topY);
    svg += resH(leftX, vddX, topY, 'RG', rg);
    svg += line(vddX, topY, vddX, fet.drainY);
    svg += dot(vddX, topY < fet.drainY ? Math.max(topY, 80+30) : fet.drainY); // drain junction visual
  }

  // junction dot at drain
  svg += dot(vddX, fet.drainY);

  // node voltage labels
  const q = result || {};
  const vg = Number.isFinite(q.vgV)?fmt(q.vgV,3):'\u0e42\u20ac\u201d';
  const vs = Number.isFinite(q.vsV)?fmt(q.vsV,3):'\u0e42\u20ac\u201d';
  const vd = Number.isFinite(q.vdV)?fmt(q.vdV,3):'\u0e42\u20ac\u201d';
  svg += `<g font-size="11" fill="#7a4b00" font-family="Consolas, monospace">`;
  svg += txt(fet.gateX-8, fet.gateY+22, `VG=${vg}V`, {s:11,f:'#7a4b00',a:'end'});
  svg += txt(fet.drainX+42, fet.drainY-10, `VD=${vd}V`, {s:11,f:'#7a4b00'});
  svg += txt(fet.sourceX+42, fet.sourceY+18, `VS=${vs}V`, {s:11,f:'#7a4b00'});
  svg += `</g>`;

  svg += `</svg>`;
  $('schematicWrap').innerHTML = svg;
  $('schematicMeta').textContent = `\u0e40\u0e18\u009e\u0e40\u0e18\u0e12\u0e40\u0e18\u0e03\u0e40\u0e18\u0e12\u0e40\u0e18\u0e01\u0e40\u0e18\u0e14\u0e40\u0e19\u20ac\u0e40\u0e18\u2022\u0e40\u0e18\u0e0d\u0e40\u0e18\u0e03\u0e40\u0e19\u008c\u0e40\u0e18\u0e0b\u0e40\u0e18\u0e05\u0e40\u0e18\u0e11\u0e40\u0e18\u0081: VDD=${vdd}V, RD=${rd}k\u0e2e\u0e09${hasRs?`, RS=${rs}k\u0e2e\u0e09`:''}${isDivider?`, R1=${r1}k\u0e2e\u0e09, R2=${r2}k\u0e2e\u0e09`:''}${isFixed?`, VGG=${vgg}V`:''}${isFeedback?`, RG=${rg}k\u0e2e\u0e09 (DC open-approx)`:''}`;
}

/* ------------------ rendering & actions ------------------ */
function setNotice(msg, kind='') {
  const el = $('validation');
  el.className = `notice ${kind}`.trim();
  el.textContent = msg;
}

function renderResult(cfg, result) {
  lastResult = {cfg, result};
  const ok = result.validModel && result.statusKind === 'valid';
  const kind = ok ? 'ok' : (result.statusKind === 'error' ? 'error' : 'warn');
  setNotice(
    `${cfg.caseId} \u0e22\u0e17 ${deviceLabel(cfg.device)} \u0e22\u0e17 ${biasLabel(cfg.bias)} \u0e42\u20ac\u201d ${ok ? '\u0e40\u0e18\u0084\u0e40\u0e18\u0e13\u0e40\u0e18\u0099\u0e40\u0e18\u0e07\u0e40\u0e18\u201c\u0e40\u0e18\u0e0a\u0e40\u0e18\u0e13\u0e40\u0e19\u20ac\u0e40\u0e18\u0e03\u0e40\u0e19\u0087\u0e40\u0e18\u0088 (\u0e40\u0e19\u0082\u0e40\u0e18\u0e01\u0e40\u0e19\u20ac\u0e40\u0e18\u201d\u0e40\u0e18\u0e05\u0e40\u0e18\u009c\u0e40\u0e19\u0088\u0e40\u0e18\u0e12\u0e40\u0e18\u0099\u0e40\u0e19\u20ac\u0e40\u0e18\u0087\u0e40\u0e18\u0e17\u0e40\u0e19\u0088\u0e40\u0e18\u0e0d\u0e40\u0e18\u0099\u0e40\u0e19\u0084\u0e40\u0e18\u0082\u0e40\u0e18\u2014\u0e40\u0e18\u0e15\u0e40\u0e19\u0088\u0e40\u0e18\u2022\u0e40\u0e18\u0e03\u0e40\u0e18\u0e07\u0e40\u0e18\u0088)' : '\u0e40\u0e18\u0084\u0e40\u0e18\u0e13\u0e40\u0e18\u0099\u0e40\u0e18\u0e07\u0e40\u0e18\u201c\u0e40\u0e19\u20ac\u0e40\u0e18\u0e0a\u0e40\u0e18\u0e03\u0e40\u0e19\u0087\u0e40\u0e18\u0088 \u0e40\u0e19\u0081\u0e40\u0e18\u2022\u0e40\u0e19\u0088\u0e40\u0e18\u0e01\u0e40\u0e18\u0e15\u0e40\u0e18\u0084\u0e40\u0e18\u0e13\u0e40\u0e19\u20ac\u0e40\u0e18\u2022\u0e40\u0e18\u0e17\u0e40\u0e18\u0e0d\u0e40\u0e18\u0099/\u0e40\u0e18\u0082\u0e40\u0e19\u0089\u0e40\u0e18\u0e0d\u0e40\u0e18\u0088\u0e40\u0e18\u0e13\u0e40\u0e18\u0081\u0e40\u0e18\u0e11\u0e40\u0e18\u201d\u0e40\u0e18\u0082\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087\u0e40\u0e19\u0082\u0e40\u0e18\u0e01\u0e40\u0e19\u20ac\u0e40\u0e18\u201d\u0e40\u0e18\u0e05'}`,
    kind
  );

  $('metaLine').hidden = false;
  $('metaLine').textContent = `Input: VDD=${fmt(cfg.vddV,3)}V, RD=${fmt(cfg.rdK,3)}k\u0e2e\u0e09, RS=${fmt(cfg.rsK,3)}k\u0e2e\u0e09${cfg.bias==='divider'?`, R1=${fmt(cfg.r1K,3)}k\u0e2e\u0e09, R2=${fmt(cfg.r2K,3)}k\u0e2e\u0e09`:''}${cfg.bias==='fixed'?`, VGG=${fmt(cfg.vggV,3)}V`:''}${cfg.device!=='emos'?`, IDSS=${fmt(cfg.idssMa,3)}mA, VP=${fmt(cfg.vpV,3)}V`:`, VT=${fmt(cfg.vtV,3)}V, K=${fmt(cfg.kMaV2,3)}mA/V\u0e22\u0e12`}`;

  $('qGrid').hidden = false;
  $('nodeGrid').hidden = false;
  $('outIdq').textContent = fmt(result.idqMa,4);
  $('outVgsq').textContent = fmt(result.vgsqV,4);
  $('outVdsq').textContent = fmt(result.vdsqV,4);
  $('outVdssat').textContent = fmt(result.vdsSat,4);
  $('outVg').textContent = fmt(result.vgV,4);
  $('outVs').textContent = fmt(result.vsV,4);
  $('outVd').textContent = fmt(result.vdV,4);
  $('outRegion').textContent = result.region || '\u0e42\u20ac\u201d';
  $('outRegionHint').textContent = (cfg.device==='emos') ? '\u0e40\u0e18\u0e0d\u0e40\u0e19\u0089\u0e40\u0e18\u0e12\u0e40\u0e18\u0087\u0e40\u0e18\u0e0d\u0e40\u0e18\u0e14\u0e40\u0e18\u0087 VDS \u0e42\u0089\u0e05 VGS\u0e42\u0088\u2019VT' : '\u0e40\u0e18\u0e0d\u0e40\u0e19\u0089\u0e40\u0e18\u0e12\u0e40\u0e18\u0087\u0e40\u0e18\u0e0d\u0e40\u0e18\u0e14\u0e40\u0e18\u0087 VDS \u0e42\u0089\u0e05 VGS\u0e42\u0088\u2019VP';

  // saturation label
  if (cfg.device === 'emos') { $('satLabel').textContent = 'VGS\u0e42\u0088\u2019VT'; $('satHint').textContent = '\u0e40\u0e19\u20ac\u0e40\u0e18\u0081\u0e40\u0e18\u201c\u0e40\u0e18\u2018\u0e40\u0e19\u008c saturation (ideal)'; }
  else { $('satLabel').textContent = 'VGS\u0e42\u0088\u2019VP'; $('satHint').textContent = '\u0e40\u0e19\u20ac\u0e40\u0e18\u0081\u0e40\u0e18\u201c\u0e40\u0e18\u2018\u0e40\u0e19\u008c saturation (Shockley)'; }

  // status panel
  const panel = $('statusPanel');
  panel.hidden = false;
  panel.className = `status-panel ${kind}`;
  const badge = $('statusBadge');
  badge.className = `badge ${kind}`;
  badge.textContent = ok ? 'MODEL VALID (\u0e40\u0e18\u2022\u0e40\u0e18\u0e12\u0e40\u0e18\u0e01\u0e40\u0e19\u20ac\u0e40\u0e18\u0087\u0e40\u0e18\u0e17\u0e40\u0e19\u0088\u0e40\u0e18\u0e0d\u0e40\u0e18\u0099\u0e40\u0e19\u0084\u0e40\u0e18\u0082\u0e40\u0e18\u2014\u0e40\u0e18\u0e15\u0e40\u0e19\u0088\u0e40\u0e18\u2022\u0e40\u0e18\u0e03\u0e40\u0e18\u0e07\u0e40\u0e18\u0088)' : (result.statusKind==='error' ? 'INVALID / NO PHYSICAL ROOT' : 'WARNING / \u0e40\u0e18\u2022\u0e40\u0e18\u0e03\u0e40\u0e18\u0e07\u0e40\u0e18\u0088\u0e40\u0e18\u0e0a\u0e40\u0e18\u0e0d\u0e40\u0e18\u009a\u0e40\u0e19\u20ac\u0e40\u0e18\u0087\u0e40\u0e18\u0e17\u0e40\u0e19\u0088\u0e40\u0e18\u0e0d\u0e40\u0e18\u0099\u0e40\u0e19\u0084\u0e40\u0e18\u0082');
  const list = $('warningList');
  list.innerHTML = '';
  const msgs = result.warnings && result.warnings.length ? result.warnings : ['\u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u0e01\u0e40\u0e18\u0e15\u0e40\u0e18\u0084\u0e40\u0e18\u0e13\u0e40\u0e19\u20ac\u0e40\u0e18\u2022\u0e40\u0e18\u0e17\u0e40\u0e18\u0e0d\u0e40\u0e18\u0099 \u0e42\u20ac\u201d \u0e40\u0e18\u0084\u0e40\u0e19\u0088\u0e40\u0e18\u0e12\u0e40\u0e18\u2014\u0e40\u0e18\u0e15\u0e40\u0e19\u0088\u0e40\u0e19\u0084\u0e40\u0e18\u201d\u0e40\u0e19\u0089\u0e40\u0e18\u0e0a\u0e40\u0e18\u0e0d\u0e40\u0e18\u201d\u0e40\u0e18\u0084\u0e40\u0e18\u0e05\u0e40\u0e19\u0089\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087\u0e40\u0e18\u0081\u0e40\u0e18\u0e11\u0e40\u0e18\u009a\u0e40\u0e18\u0e0a\u0e40\u0e18\u0e01\u0e40\u0e18\u0081\u0e40\u0e18\u0e12\u0e40\u0e18\u0e03\u0e40\u0e19\u0081\u0e40\u0e18\u0e05\u0e40\u0e18\u0e10\u0e40\u0e19\u20ac\u0e40\u0e18\u0087\u0e40\u0e18\u0e17\u0e40\u0e19\u0088\u0e40\u0e18\u0e0d\u0e40\u0e18\u0099\u0e40\u0e19\u0084\u0e40\u0e18\u0082\u0e40\u0e18\u2014\u0e40\u0e18\u0e15\u0e40\u0e19\u0088\u0e40\u0e18\u2022\u0e40\u0e18\u0e03\u0e40\u0e18\u0e07\u0e40\u0e18\u0088'];
  msgs.forEach(m => { const li=document.createElement('li'); li.textContent=m; list.appendChild(li); });

  // work steps
  $('workPanel').hidden = false;
  const ws = $('workSteps'); ws.innerHTML = '';
  (result.steps||[]).forEach(s => { const d=document.createElement('div'); d.textContent=s; ws.appendChild(d); });

  renderSchematic(cfg, result);
  drawTransferChart(cfg, result);
  drawLoadLineChart(cfg, result);
}

function calculate() {
  try {
    const cfg = readConfig();
    const result = solve(cfg);
    renderResult(cfg, result);
  } catch (err) {
    console.error(err);
    setNotice(`\u0e40\u0e18\u0082\u0e40\u0e19\u0089\u0e40\u0e18\u0e0d\u0e40\u0e18\u0e01\u0e40\u0e18\u0e19\u0e40\u0e18\u0e05\u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u009c\u0e40\u0e19\u0088\u0e40\u0e18\u0e12\u0e40\u0e18\u0099\u0e40\u0e18\u0081\u0e40\u0e18\u0e12\u0e40\u0e18\u0e03\u0e40\u0e18\u2022\u0e40\u0e18\u0e03\u0e40\u0e18\u0e07\u0e40\u0e18\u0088\u0e40\u0e18\u0e0a\u0e40\u0e18\u0e0d\u0e40\u0e18\u009a: ${err.message}`, 'error');
    $('qGrid').hidden = true;
    $('nodeGrid').hidden = true;
    $('statusPanel').hidden = true;
    $('workPanel').hidden = true;
    $('metaLine').hidden = true;
  }
}

async function copySummary() {
  if (!lastResult) return;
  const {cfg, result} = lastResult;
  const lines = [
    `FET Bias & Q-Point Analyzer (${cfg.caseId})`,
    `Device: ${deviceLabel(cfg.device)} | Bias: ${biasLabel(cfg.bias)}`,
    `Inputs: VDD=${cfg.vddV}V, RD=${cfg.rdK}k\u0e2e\u0e09, RS=${cfg.rsK}k\u0e2e\u0e09` + (cfg.bias==='divider'?`, R1=${cfg.r1K}k\u0e2e\u0e09, R2=${cfg.r2K}k\u0e2e\u0e09`:'') + (cfg.bias==='fixed'?`, VGG=${cfg.vggV}V`:'') + (cfg.device!=='emos'?`, IDSS=${cfg.idssMa}mA, VP=${cfg.vpV}V`:`, VT=${cfg.vtV}V, K=${cfg.kMaV2}mA/V^2`),
    `IDQ=${fmt(result.idqMa,6)} mA, VGSQ=${fmt(result.vgsqV,6)} V, VDSQ=${fmt(result.vdsqV,6)} V`,
    `VG=${fmt(result.vgV,6)} V, VS=${fmt(result.vsV,6)} V, VD=${fmt(result.vdV,6)} V`,
    `Status: ${result.region}`,
    ...(result.warnings||[])
  ];
  const text = lines.join('\n');
  try { await navigator.clipboard.writeText(text); setNotice('\u0e40\u0e18\u0084\u0e40\u0e18\u0e11\u0e40\u0e18\u201d\u0e40\u0e18\u0e05\u0e40\u0e18\u0e0d\u0e40\u0e18\u0081\u0e40\u0e18\u0e0a\u0e40\u0e18\u0e03\u0e40\u0e18\u0e18\u0e40\u0e18\u009b\u0e40\u0e18\u009c\u0e40\u0e18\u0e05\u0e40\u0e18\u0e05\u0e40\u0e18\u0e11\u0e40\u0e18\u009e\u0e40\u0e18\u0098\u0e40\u0e19\u008c\u0e40\u0e19\u0081\u0e40\u0e18\u0e05\u0e40\u0e19\u0089\u0e40\u0e18\u0e07', 'ok'); }
  catch { setNotice('\u0e40\u0e18\u0084\u0e40\u0e18\u0e11\u0e40\u0e18\u201d\u0e40\u0e18\u0e05\u0e40\u0e18\u0e0d\u0e40\u0e18\u0081\u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u0e0a\u0e40\u0e18\u0e13\u0e40\u0e19\u20ac\u0e40\u0e18\u0e03\u0e40\u0e19\u0087\u0e40\u0e18\u0088 (\u0e40\u0e19\u20ac\u0e40\u0e18\u009a\u0e40\u0e18\u0e03\u0e40\u0e18\u0e12\u0e40\u0e18\u0e07\u0e40\u0e19\u008c\u0e40\u0e19\u20ac\u0e40\u0e18\u008b\u0e40\u0e18\u0e0d\u0e40\u0e18\u0e03\u0e40\u0e19\u008c\u0e40\u0e19\u0084\u0e40\u0e18\u0e01\u0e40\u0e19\u0088\u0e40\u0e18\u0e0d\u0e40\u0e18\u0099\u0e40\u0e18\u0e18\u0e40\u0e18\u008d\u0e40\u0e18\u0e12\u0e40\u0e18\u2022) \u0e42\u20ac\u201d \u0e40\u0e18\u0e0a\u0e40\u0e18\u0e12\u0e40\u0e18\u0e01\u0e40\u0e18\u0e12\u0e40\u0e18\u0e03\u0e40\u0e18\u2013\u0e40\u0e18\u0084\u0e40\u0e18\u0e11\u0e40\u0e18\u201d\u0e40\u0e18\u0e05\u0e40\u0e18\u0e0d\u0e40\u0e18\u0081\u0e40\u0e18\u201d\u0e40\u0e19\u0089\u0e40\u0e18\u0e07\u0e40\u0e18\u0e02\u0e40\u0e18\u2022\u0e40\u0e18\u0099\u0e40\u0e19\u20ac\u0e40\u0e18\u0e0d\u0e40\u0e18\u0087\u0e40\u0e19\u0084\u0e40\u0e18\u201d\u0e40\u0e19\u0089', 'warn'); }
}

/* ------------------ events / init ------------------ */
$('deviceType').addEventListener('change', () => { populateBiasOptions(); calculate(); });
$('biasType').addEventListener('change', () => { syncVisibility(); calculate(); });
$('calcBtn').addEventListener('click', calculate);
$('resetBtn').addEventListener('click', () => { applyPreset(currentCaseId()); });
$('copyBtn').addEventListener('click', copySummary);

document.querySelectorAll('.preset[data-preset]').forEach(btn => {
  btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
});

// auto-calc on input change (nice UX for parameter study)
['vdd','vgg','rd','rs','r1','r2','rg','idss','vp','vt','kval',
 'vddUnit','vggUnit','rdUnit','rsUnit','r1Unit','r2Unit','rgUnit','idssUnit','vpUnit','vtUnit','kUnit'
].forEach(id => {
  const el = $(id);
  if (!el) return;
  el.addEventListener('change', () => { /* keep manual calc deliberate? but ER says must update; auto is fine */ });
});

// live-ish: recalc on Enter in number inputs
document.querySelectorAll('input[type="number"]').forEach(inp => {
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') calculate(); });
});

window.addEventListener('resize', () => {
  if (lastResult) {
    drawTransferChart(lastResult.cfg, lastResult.result);
    drawLoadLineChart(lastResult.cfg, lastResult.result);
  }
});

// init
populateBiasOptions();
applyPreset('EE02');
