/* FET Bias & Q-Point Analyzer (Lab 06) - extends Lab 5 JFET analyzer
 * Internal units: ID in mA, voltages in V, resistances in kΩ, K in mA/V^2.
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
    { value: 'fixed', label: 'Fixed Bias (รวมกรณี VGS=0 ได้)', caseId: 'EE04' },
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
  if (raw === '' || !Number.isFinite(n)) throw new Error(`${label} ต้องเป็นตัวเลข`);
  return n;
}
function convert(value, unit, table, label) {
  if (!(unit in table)) throw new Error(`หน่วยของ ${label} ไม่รองรับ`);
  return value * table[unit];
}
function fmt(v, d=4) { return Number.isFinite(v) ? v.toFixed(d) : '—'; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function getCaseId(device, bias) {
  const opt = (BIAS_OPTIONS[device] || []).find(o => o.value === bias);
  return opt ? opt.caseId : '—';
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
    'jfet:fixed': 'Fixed Bias: VGS = VGG (source ลงกราวด์). สำหรับ JFET N-channel โดยทั่วไป VGG ต้องเป็นลบ.',
    'jfet:self': 'Self-Bias: VG≈0 (ผ่าน RG), VS=ID·RS ดังนั้น VGS = −ID·RS.',
    'jfet:divider': 'Voltage-Divider: VG = VDD·R2/(R1+R2), VGS = VG − ID·RS.',
    'dmos:fixed': 'Fixed Bias: VGS = VGG. d-MOSFET สามารถทำงานที่ VGS เป็นลบ/ศูนย์/บวกได้ (ตามโมเดล).',
    'dmos:self': 'Self-Bias: VG≈0, VGS = −ID·RS (ใช้ได้กับ d-MOSFET).',
    'dmos:divider': 'Voltage-Divider: VG = VDD·R2/(R1+R2), VGS = VG − ID·RS.',
    'emos:fixed': 'Fixed Bias: VGS = VGG. ต้องมี VGS > VT จึงจะนำกระแส (มิฉะนั้น Cutoff).',
    'emos:divider': 'Voltage-Divider: VG = VDD·R2/(R1+R2), VGS = VG − ID·RS ต้องเพียงพอให้ > VT.',
    'emos:feedback': 'Drain-to-Gate Feedback: Gate ต่อ Drain ผ่าน RG (IG≈0), source ลงกราวด์ ⇒ VGS ≈ VD = VDD − ID·RD.',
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
    lines.push('ID = K (VGS − VT)²  เมื่อ VGS > VT (Saturation model)');
    lines.push('Cutoff: VGS ≤ VT ⇒ ID = 0');
  } else {
    lines.push('ID = IDSS (1 − VGS/VP)²  (Shockley)');
    lines.push('เงื่อนไขใช้งาน: VP ≤ VGS (และพิจารณาข้อจำกัดชนิดอุปกรณ์)');
  }
  if (bias === 'fixed') lines.push('Fixed Bias: VGS = VGG (VS = 0)');
  if (bias === 'self') lines.push('Self-Bias: VG≈0, VGS = −ID·RS');
  if (bias === 'divider') lines.push('Voltage Divider: VG = VDD·R2/(R1+R2), VGS = VG − ID·RS');
  if (bias === 'feedback') lines.push('Drain Feedback: VG≈VD, VGS = VDD − ID·RD (RS=0)');
  lines.push('VDS = VDD − ID·(RD + RS),  VS = ID·RS,  VD = VDD − ID·RD');
  if (isEmos) lines.push('Saturation check: VDS ≥ VGS − VT');
  else lines.push('Saturation check: VDS ≥ VGS − VP');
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

  if (cfg.vddV <= 0) throw new Error('VDD ต้องมากกว่า 0 V');
  if (cfg.rdK < 0 || cfg.rsK < 0 || cfg.r1K < 0 || cfg.r2K < 0 || cfg.rgK < 0) throw new Error('ค่าตัวต้านทานต้องไม่ติดลบ');
  if ((bias === 'divider') && (cfg.r1K + cfg.r2K) === 0) throw new Error('R1 + R2 ต้องมากกว่า 0 สำหรับ Voltage Divider');
  if (device !== 'emos') {
    if (cfg.idssMa <= 0) throw new Error('IDSS ต้องมากกว่า 0 mA');
    if (cfg.vpV >= 0) throw new Error('VP (VGS(off)) สำหรับ N-channel JFET/d-MOSFET ต้องเป็นค่าลบ (VP < 0 V)');
  } else {
    if (cfg.vtV <= 0) throw new Error('VT ของ e-MOSFET (N-channel) ควรมากกว่า 0 V');
    if (cfg.kMaV2 <= 0) throw new Error('K ต้องมากกว่า 0 (mA/V²)');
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
    steps.push(`Fixed Bias: VGS = VGG = ${fmt(vgV,4)} V (Source ลงกราวด์, VS=0)`);
  } else if (bias === 'self') {
    vgV = 0; // gate returned to ground via RG
    steps.push(`Self-Bias: VG ≈ 0 V (ผ่าน RG, I_G≈0) และ VGS = VG − VS = −ID·RS`);
  } else if (bias === 'divider') {
    vgV = cfg.vddV * (cfg.r2K / (cfg.r1K + cfg.r2K));
    steps.push(`Voltage Divider: VG = VDD·R2/(R1+R2) = ${fmt(cfg.vddV,4)}·${fmt(cfg.r2K,4)}/(${fmt(cfg.r1K,4)}+${fmt(cfg.r2K,4)}) = ${fmt(vgV,4)} V`);
  } else if (bias === 'feedback') {
    // VG = VD (IG≈0), VS=0
    vsV = 0;
    steps.push(`Drain Feedback (source grounded): IG≈0 ⇒ แรงดันตกคร่อม RG ~ 0, VG ≈ VD`);
    steps.push(`ความสัมพันธ์: VGS = VD = VDD − ID·RD`);
  }

  if (device === 'emos') {
    // ---------- e-MOSFET ----------
    const { vtV, kMaV2, rsK, rdK, vddV } = cfg;
    if (bias === 'fixed') {
      vgsqV = vgV;
      if (vgsqV <= vtV) {
        idqMa = 0; region = 'Cutoff';
        warnings.push(`Cutoff: VGS = ${fmt(vgsqV,3)} V ≤ VT = ${fmt(vtV,3)} V จึง IDQ = 0 mA`);
        statusKind = 'warn'; valid = false;
      } else {
        idqMa = kMaV2 * Math.pow(vgsqV - vtV, 2);
        region = 'On (Square-law)';
        steps.push(`e-MOSFET: ID = K(VGS−VT)² = ${fmt(kMaV2,4)}·(${fmt(vgsqV,4)}−${fmt(vtV,4)})² = ${fmt(idqMa,4)} mA`);
      }
      vsV = idqMa * rsK;
      vdV = vddV - idqMa * rdK;
      vdsqV = vdV - vsV;
    } else if (bias === 'divider') {
      const B = vgV - vtV; // VG - VT
      if (B <= 0) {
        idqMa = 0; vgsqV = vgV; region = 'Cutoff';
        warnings.push(`Cutoff: VG = ${fmt(vgV,3)} V ≤ VT = ${fmt(vtV,3)} V (ไม่มีแรงดันเกิน threshold)`);
        statusKind = 'warn'; valid = false;
      } else {
        // K*RS^2*ID^2 - (2*K*B*RS + 1)*ID + K*B^2 = 0
        const a = kMaV2 * rsK * rsK;
        const b = -(2 * kMaV2 * B * rsK + 1);
        const c = kMaV2 * B * B;
        const roots = solveQuadratic(a,b,c);
        steps.push(`แทน VGS = VG − ID·RS ใน ID = K(VGS−VT)² → สมการกำลังสอง: a·ID² + b·ID + c = 0`);
        steps.push(`a=${fmt(a,6)}, b=${fmt(b,6)}, c=${fmt(c,6)}; ราก ID = [${roots.map(r=>fmt(r,6)).join(', ')}] mA`);
        const validRoots = roots.filter(id => {
          const vgs = vgV - id * rsK;
          return id >= -1e-9 && vgs > vtV - 1e-9 && vgs <= vddV + 1e-6;
        }).map(id => Math.max(0,id));
        if (validRoots.length === 0) {
          idqMa = 0; vgsqV = vgV; region = 'No physical root';
          warnings.push('ไม่พบรากที่เป็นไปได้ทางกายภาพ (ต้องได้ VGS > VT และ ID ≥ 0) — ตรวจค่าพารามิเตอร์/โมเดล');
          statusKind = 'error'; valid = false;
        } else {
          idqMa = pickRoot(validRoots, (r) => {
            const vgs = vgV - r*rsK;
            return (vgs > vtV + 1e-9) ? 0 : 1; // prefer on-state
          });
          vgsqV = vgV - idqMa * rsK;
          if (vgsqV <= vtV + 1e-9) { idqMa = 0; region='Cutoff'; warnings.push(`ผลที่ได้ให้ VGS ≤ VT (${fmt(vgsqV,3)} V) → Cutoff`); statusKind='warn'; valid=false; }
          else { region = 'On (Square-law)'; steps.push(`เลือกรากที่เป็นไปได้: IDQ = ${fmt(idqMa,6)} mA → VGSQ = VG − IDQ·RS = ${fmt(vgsqV,6)} V`); }
        }
      }
      vsV = idqMa * rsK; vdV = vddV - idqMa * rdK; vdsqV = vdV - vsV;
    } else if (bias === 'feedback') {
      // VGS = VDD - ID*RD, RS=0
      const D = vddV - vtV;
      if (D <= 0) {
        idqMa = 0; vgsqV = vddV; region = 'Cutoff';
        warnings.push(`VDD ≤ VT ทำให้ไม่สามารถเปิดอุปกรณ์ในแบบจำลองนี้`);
        statusKind='warn'; valid=false;
      } else {
        const a = kMaV2 * rdK * rdK;
        const b = -(2 * kMaV2 * D * rdK + 1);
        const c = kMaV2 * D * D;
        const roots = solveQuadratic(a,b,c);
        steps.push(`แทน VGS = VDD − ID·RD ใน ID = K(VGS−VT)² → a·ID² + b·ID + c = 0`);
        steps.push(`a=${fmt(a,6)}, b=${fmt(b,6)}, c=${fmt(c,6)}; ราก ID = [${roots.map(r=>fmt(r,6)).join(', ')}] mA`);
        const validRoots = roots.filter(id => {
          const vgs = vddV - id * rdK; return id >= -1e-9 && vgs > vtV - 1e-9 && vgs <= vddV + 1e-6;
        }).map(id=>Math.max(0,id));
        if (validRoots.length === 0) {
          idqMa=0; vgsqV=vddV; region='No physical root';
          warnings.push('ไม่พบรากที่เป็นไปได้ทางกายภาพสำหรับ Drain Feedback'); statusKind='error'; valid=false;
        } else {
          idqMa = pickRoot(validRoots, (r)=> ((vddV - r*rdK) > vtV + 1e-9 ? 0 : 1));
          vgsqV = vddV - idqMa * rdK;
          vgV = vgsqV; vdV = vgsqV; vsV = 0; vdsqV = vdV - vsV;
          if (vgsqV <= vtV + 1e-9) { idqMa=0; region='Cutoff'; warnings.push(`VGS ≤ VT → Cutoff`); statusKind='warn'; valid=false; }
          else { region='On (Square-law)'; steps.push(`เลือกรากที่เป็นไปได้: IDQ=${fmt(idqMa,6)} mA → VGSQ=VD=${fmt(vgsqV,6)} V`); }
        }
      }
      if (bias==='feedback') { vsV = 0; vdV = vddV - idqMa*rdK; vgsqV = Number.isFinite(vgsqV)?vgsqV:vdV; vgV = vgsqV; vdsqV = vdV - vsV; }
    } else {
      throw new Error('Bias นี้ไม่รองรับสำหรับ e-MOSFET ใน Lab นี้');
    }

    const vdsSat = vgsqV - vtV;
    const satOk = (idqMa > 1e-9) ? (vdsqV >= vdsSat - 1e-9 && vdsqV >= -1e-9) : false;
    if (idqMa > 1e-9) {
      steps.push(`ตรวจ Saturation (ideal): VDSQ = ${fmt(vdsqV,4)} V, VGSQ−VT = ${fmt(vdsSat,4)} V → ${satOk ? 'ผ่าน (VDS ≥ VGS−VT)' : 'ไม่ผ่าน'}`);
      if (!satOk) { warnings.push(`Operating region ไม่ผ่านเงื่อนไข saturation: VDSQ (${fmt(vdsqV,3)} V) < VGSQ−VT (${fmt(vdsSat,3)} V) หรือ VDSQ ติดลบ`); statusKind='warn'; valid=false; region += ' / ไม่ผ่าน Saturation'; }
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
      if (vgsqV < vpV - 1e-9) { region = 'Cutoff (VGS < VP)'; warnings.push(`Cutoff: VGS = ${fmt(vgsqV,3)} V < VP = ${fmt(vpV,3)} V → IDQ = 0 mA`); statusKind='warn'; valid=false; }
      else { region = 'Shockley region'; }
      if (device === 'jfet' && vgsqV > 1e-9) { warnings.push(`เตือน: JFET N-channel ไม่ควรไบอัส VGS เป็นบวก (VGS=${fmt(vgsqV,3)} V) เพราะ gate-source junction จะ forward bias — ผลลัพธ์นี้อยู่นอกแบบจำลอง Shockley ที่ใช้`); statusKind='warn'; valid=false; }
      if (device === 'dmos' && vgsqV > 1e-9) { steps.push(`d-MOSFET ทำงานที่ VGS บวกได้ (depletion-mode device): ใช้ Shockley เดิมในการประมาณ`); }
      steps.push(`Shockley: ID = IDSS(1−VGS/VP)² = ${fmt(idssMa,4)}·(1−(${fmt(vgsqV,4)})/(${fmt(vpV,4)}))² = ${fmt(idqMa,4)} mA`);
      vsV = idqMa * rsK; vdV = vddV - idqMa * rdK; vdsqV = vdV - vsV;
    } else if (bias === 'self' || bias === 'divider') {
      const A = vgV; // VG (0 for self)
      if (Math.abs(rsK) < 1e-12) {
        vgsqV = A;
        idqMa = shockleyId(vgsqV, idssMa, vpV).id;
        steps.push(`RS = 0 → ไม่มี feedback จาก source: VGS = VG = ${fmt(vgsqV,4)} V, IDQ = ${fmt(idqMa,4)} mA`);
      } else {
        const ratio = rsK / vpV;
        const a = idssMa * ratio * ratio;
        const bq = (2 * idssMa * ratio * (1 - A / vpV)) - 1;
        const c = idssMa * Math.pow(1 - A / vpV, 2);
        const roots = solveQuadratic(a, bq, c);
        steps.push(`แทน VGS = VG − ID·RS ในสมการ Shockley ได้สมการกำลังสอง: a·ID² + b·ID + c = 0`);
        steps.push(`a=${fmt(a,6)}, b=${fmt(bq,6)}, c=${fmt(c,6)}; ราก ID = [${roots.map(r=>fmt(r,6)).join(', ')}] mA`);
        const validRoots = roots.filter(id => {
          const vgs = A - id * rsK;
          const vgsMax = (device === 'dmos') ? (vddV + 1) : 1e-6; // JFET should be <=0
          const idMax = (device === 'dmos') ? Infinity : (idssMa + 1e-6); // d-MOSFET can have ID > IDSS when VGS>0
          return id >= -1e-9 && id <= idMax && vgs >= vpV - 1e-9 && vgs <= vgsMax;
        }).map(id=>Math.max(0, id));
        if (validRoots.length === 0) {
          const vgsAtZero = A;
          if (vgsAtZero <= vpV) {
            idqMa = 0; vgsqV = vgsAtZero; region='Cutoff'; warnings.push(`Cutoff: VGS ประมาณ ${fmt(vgsqV,3)} V ≤ VP`); statusKind='warn'; valid=false;
          } else {
            idqMa = NaN; vgsqV = NaN; region='No physical root';
            warnings.push('ไม่พบรากที่เป็นไปได้ทางกายภาพในช่วง VP ≤ VGS และ 0 ≤ ID ≤ IDSS');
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
          steps.push(`เลือกรากที่เป็นไปได้: IDQ = ${fmt(idqMa,6)} mA → VGSQ = VG − IDQ·RS = ${fmt(vgsqV,6)} V`);
        }
      }
      vsV = (Number.isFinite(idqMa)?idqMa:0) * rsK;
      vdV = vddV - (Number.isFinite(idqMa)?idqMa:0) * rdK;
      vdsqV = vdV - vsV;
      if (device==='jfet' && Number.isFinite(vgsqV) && vgsqV > 1e-9) { warnings.push(`เตือน: JFET ได้ VGS > 0 V (${fmt(vgsqV,3)} V) ซึ่งไม่ปกติสำหรับ gate junction ของ JFET`); statusKind='warn'; valid=false; }
    } else {
      throw new Error('Bias นี้ไม่รองรับสำหรับอุปกรณ์ที่เลือก');
    }

    const vdsSat = Number.isFinite(vgsqV) ? (vgsqV - vpV) : NaN;
    const satOk = (Number.isFinite(idqMa) && idqMa > 1e-9 && Number.isFinite(vgsqV)) ? (vdsqV >= vdsSat - 1e-9 && vdsqV >= -1e-9) : false;
    if (Number.isFinite(idqMa) && idqMa > 1e-9 && Number.isFinite(vgsqV) && vgsqV >= vpV - 1e-9) {
      steps.push(`ตรวจ Saturation: VDSQ = ${fmt(vdsqV,4)} V, VGSQ−VP = ${fmt(vdsSat,4)} V → ${satOk ? 'ผ่าน (VDS ≥ VGS−VP)' : 'ไม่ผ่าน'}`);
      if (!satOk) {
        warnings.push(`Operating region ไม่ผ่านเงื่อนไข saturation: VDSQ (${fmt(vdsqV,3)} V) < VGSQ−VP (${fmt(vdsSat,3)} V) หรือ VDSQ ติดลบ — โมเดล Shockley (saturation) ไม่ครอบคลุมจุดนี้`);
        statusKind = 'warn'; valid = false; region += ' / ไม่ผ่าน Saturation';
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
  r.steps.push(`Node voltages: VG=${fmt(r.vgV,4)} V, VS=ID·RS=${fmt(r.vsV,4)} V, VD=VDD−ID·RD=${fmt(r.vdV,4)} V`);
  r.steps.push(`VDSQ = VD−VS = VDD − ID·(RD+RS) = ${fmt(r.vdsqV,4)} V`);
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
  $('chartMetaA').textContent = `${deviceLabel(cfg.device)} · ${biasLabel(cfg.bias)} · ${cfg.caseId}`;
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
  $('chartMetaB').textContent = `Load line: VDS = VDD − ID·(RD+RS) = ${fmt(vdd,2)} − ID·(${fmt(rSum,3)} kΩ)`;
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

  // values for labels
  const vdd = fmt(cfg.vddV,2);
  const rd = fmt(cfg.rdK,2);
  const rs = fmt(cfg.rsK,2);
  const r1 = fmt(cfg.r1K,1);
  const r2 = fmt(cfg.r2K,1);
  const rg = fmt(cfg.rgK,1);
  const vgg = fmt(cfg.vggV,2);
  const devName = dev==='jfet'?'JFET':(dev==='dmos'?'d-MOSFET':'e-MOSFET');

  // coordinates
  const W=760,H=360;
  // transistor position
  const tx=430, ty=185;
  // helper for resistor
  const resV = (x,y1,y2,label,val) => {
    const yMid=(y1+y2)/2, h=28, w=14;
    return `
    <line x1="${x}" y1="${y1}" x2="${x}" y2="${yMid-h/2}" stroke="#334" stroke-width="2"/>
    <rect x="${x-w/2}" y="${yMid-h/2}" width="${w}" height="${h}" fill="#fff7e6" stroke="#334" stroke-width="2"/>
    <line x1="${x}" y1="${yMid+h/2}" x2="${x}" y2="${y2}" stroke="#334" stroke-width="2"/>
    <text x="${x+10}" y="${yMid-4}" font-size="12" fill="#17344b" font-weight="700">${label}</text>
    <text x="${x+10}" y="${yMid+12}" font-size="11" fill="#546e7a">${val} kΩ</text>`;
  };
  const resH = (x1,x2,y,label,val) => {
    const xMid=(x1+x2)/2, w=28, h=14;
    return `
    <line x1="${x1}" y1="${y}" x2="${xMid-w/2}" y2="${y}" stroke="#334" stroke-width="2"/>
    <rect x="${xMid-w/2}" y="${y-h/2}" width="${w}" height="${h}" fill="#fff7e6" stroke="#334" stroke-width="2"/>
    <line x1="${xMid+w/2}" y1="${y}" x2="${x2}" y2="${y}" stroke="#334" stroke-width="2"/>
    <text x="${xMid}" y="${y-12}" font-size="12" fill="#17344b" font-weight="700" text-anchor="middle">${label}</text>
    <text x="${xMid}" y="${y+24}" font-size="11" fill="#546e7a" text-anchor="middle">${val} kΩ</text>`;
  };
  const ground = (x,y) => `
    <line x1="${x}" y1="${y}" x2="${x}" y2="${y+10}" stroke="#334" stroke-width="2"/>
    <line x1="${x-14}" y1="${y+10}" x2="${x+14}" y2="${y+10}" stroke="#334" stroke-width="2"/>
    <line x1="${x-9}" y1="${y+16}" x2="${x+9}" y2="${y+16}" stroke="#334" stroke-width="2"/>
    <line x1="${x-4}" y1="${y+22}" x2="${x+4}" y2="${y+22}" stroke="#334" stroke-width="2"/>`;
  const vddRail = (x,y,label) => `
    <line x1="${x}" y1="${y}" x2="${x}" y2="${y+18}" stroke="#334" stroke-width="2"/>
    <line x1="${x-18}" y1="${y}" x2="${x+18}" y2="${y}" stroke="#334" stroke-width="2"/>
    <text x="${x}" y="${y-8}" font-size="12" fill="#17344b" font-weight="700" text-anchor="middle">${label}</text>`;

  // transistor symbol
  function fetSymbol(x,y) {
    // vertical channel line
    let s = '';
    const gateX = x-18, drainY = y-28, sourceY = y+28;
    // channel
    s += `<line x1="${x}" y1="${drainY}" x2="${x}" y2="${sourceY}" stroke="#17344b" stroke-width="2.5"/>`;
    // drain/source leads
    s += `<line x1="${x}" y1="${drainY}" x2="${x+30}" y2="${drainY}" stroke="#17344b" stroke-width="2"/>`;
    s += `<line x1="${x}" y1="${sourceY}" x2="${x+30}" y2="${sourceY}" stroke="#17344b" stroke-width="2"/>`;
    // gate lead
    if (dev === 'jfet') {
      // JFET: arrow on gate pointing in (N-channel)
      s += `<line x1="${gateX-30}" y1="${y}" x2="${x}" y2="${y}" stroke="#17344b" stroke-width="2"/>`;
      s += `<polygon points="${x-6},${y} ${x-16},${y-5} ${x-16},${y+5}" fill="#17344b"/>`;
    } else {
      // MOSFET: gate separated, channel broken into 3 segments
      s += `<line x1="${gateX-30}" y1="${y}" x2="${gateX-4}" y2="${y}" stroke="#17344b" stroke-width="2"/>`;
      s += `<line x1="${gateX-4}" y1="${drainY+4}" x2="${gateX-4}" y2="${sourceY-4}" stroke="#17344b" stroke-width="2"/>`;
      // gaps for enhancement? show dashed for enhancement body style simplified
      if (isEmos) {
        // enhancement: broken channel
        s += `<line x1="${x}" y1="${drainY}" x2="${x}" y2="${drainY+10}" stroke="#17344b" stroke-width="2.5"/>`;
        s += `<line x1="${x}" y1="${y-8}" x2="${x}" y2="${y+8}" stroke="#17344b" stroke-width="2.5"/>`;
        s += `<line x1="${x}" y1="${sourceY-10}" x2="${x}" y2="${sourceY}" stroke="#17344b" stroke-width="2.5"/>`;
      } else {
        // depletion: solid channel
        s += `<line x1="${x}" y1="${drainY}" x2="${x}" y2="${sourceY}" stroke="#17344b" stroke-width="2.5"/>`;
      }
      // arrow from source toward gate/channel for NMOS
      s += `<line x1="${gateX-4}" y1="${sourceY}" x2="${x}" y2="${sourceY}" stroke="#17344b" stroke-width="1.5"/>`;
      s += `<polygon points="${x-10},${sourceY} ${x-2},${sourceY-4} ${x-2},${sourceY+4}" fill="#17344b"/>`;
    }
    // labels
    s += `<text x="${x+34}" y="${drainY+4}" font-size="12" fill="#0b5" font-weight="700">D</text>`;
    s += `<text x="${x+34}" y="${sourceY+4}" font-size="12" fill="#0b5" font-weight="700">S</text>`;
    s += `<text x="${gateX-42}" y="${y-8}" font-size="12" fill="#0b5" font-weight="700">G</text>`;
    s += `<text x="${x-10}" y="${sourceY+30}" font-size="12" fill="#17344b" text-anchor="middle" font-weight="700">${devName}</text>`;
    return {svg:s, gateX: gateX-30, gateY:y, drainX:x+30, drainY, sourceX:x+30, sourceY};
  }

  const fet = fetSymbol(tx,ty);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="วงจร ${cfg.caseId} ${devName} ${biasLabel(cfg.bias)}">
  <rect width="${W}" height="${H}" fill="#fbfdff"/>
  <text x="18" y="28" font-size="15" font-weight="700" fill="#103658">${cfg.caseId} · ${devName} · ${biasLabel(cfg.bias)}</text>`;

  // drain to VDD rail through RD
  svg += `<line x1="${fet.drainX}" y1="${fet.drainY}" x2="${fet.drainX}" y2="70" stroke="#334" stroke-width="2"/>`;
  svg += resV(fet.drainX, 70, 130, 'RD', rd);
  svg += `<line x1="${fet.drainX}" y1="130" x2="${fet.drainX}" y2="${fet.drainY}" stroke="#334" stroke-width="2"/>`;
  // top rail
  svg += `<line x1="${fet.drainX}" y1="70" x2="${fet.drainX}" y2="52" stroke="#334" stroke-width="2"/>`;
  svg += vddRail(fet.drainX, 52, `VDD = ${vdd} V`);

  // source side
  const needsRs = (isSelf || isDivider || (isFixed && cfg.rsK > 0.0001));
  if (needsRs) {
    svg += `<line x1="${fet.sourceX}" y1="${fet.sourceY}" x2="${fet.sourceX}" y2="${fet.sourceY+10}" stroke="#334" stroke-width="2"/>`;
    svg += resV(fet.sourceX, fet.sourceY+10, fet.sourceY+80, 'RS', rs);
    svg += `<line x1="${fet.sourceX}" y1="${fet.sourceY+80}" x2="${fet.sourceX}" y2="${fet.sourceY+92}" stroke="#334" stroke-width="2"/>`;
    svg += ground(fet.sourceX, fet.sourceY+92);
  } else {
    svg += `<line x1="${fet.sourceX}" y1="${fet.sourceY}" x2="${fet.sourceX}" y2="${fet.sourceY+40}" stroke="#334" stroke-width="2"/>`;
    svg += ground(fet.sourceX, fet.sourceY+40);
    svg += `<text x="${fet.sourceX+14}" y="${fet.sourceY+35}" font-size="11" fill="#546e7a">RS = 0</text>`;
  }

  // gate side
  if (isFixed) {
    // gate resistor to DC source VGG
    const gx = fet.gateX;
    svg += `<line x1="${gx}" y1="${fet.gateY}" x2="${gx+10}" y2="${fet.gateY}" stroke="#334" stroke-width="2"/>`;
    svg += resH(gx-90, gx+10, fet.gateY, 'RG', rg);
    svg += `<line x1="${gx-90}" y1="${fet.gateY}" x2="${gx-130}" y2="${fet.gateY}" stroke="#334" stroke-width="2"/>`;
    // VGG source symbol
    svg += `<line x1="${gx-130}" y1="${fet.gateY-22}" x2="${gx-130}" y2="${fet.gateY+22}" stroke="#334" stroke-width="2"/>`;
    svg += `<line x1="${gx-138}" y1="${fet.gateY-12}" x2="${gx-138}" y2="${fet.gateY+12}" stroke="#334" stroke-width="1.5"/>`;
    svg += `<line x1="${gx-160}" y1="${fet.gateY}" x2="${gx-138}" y2="${fet.gateY}" stroke="#334" stroke-width="2"/>`;
    svg += ground(gx-160, fet.gateY);
    svg += `<line x1="${gx-160}" y1="${fet.gateY}" x2="${gx-160}" y2="${fet.gateY-0}" stroke="#334" stroke-width="2"/>`;
    svg += `<text x="${gx-145}" y="${fet.gateY-30}" font-size="12" fill="#17344b" font-weight="700" text-anchor="middle">VGG=${vgg}V</text>`;
    svg += `<text x="${gx-126}" y="${fet.gateY-8}" font-size="11" fill="#546e7a">+</text>`;
    svg += `<text x="${gx-146}" y="${fet.gateY-8}" font-size="11" fill="#546e7a">−</text>`;
  } else if (isSelf) {
    const gx = fet.gateX;
    svg += `<line x1="${gx}" y1="${fet.gateY}" x2="${gx-20}" y2="${fet.gateY}" stroke="#334" stroke-width="2"/>`;
    svg += resH(gx-120, gx-20, fet.gateY, 'RG', rg);
    svg += `<line x1="${gx-120}" y1="${fet.gateY}" x2="${gx-150}" y2="${fet.gateY}" stroke="#334" stroke-width="2"/>`;
    svg += `<line x1="${gx-150}" y1="${fet.gateY}" x2="${gx-150}" y2="${fet.gateY+40}" stroke="#334" stroke-width="2"/>`;
    svg += ground(gx-150, fet.gateY+40);
  } else if (isDivider) {
    const gx = fet.gateX;
    const jx = gx-40; // junction
    svg += `<line x1="${gx}" y1="${fet.gateY}" x2="${jx}" y2="${fet.gateY}" stroke="#334" stroke-width="2"/>`;
    // up to R1 to VDD
    svg += `<line x1="${jx}" y1="${fet.gateY}" x2="${jx}" y2="${fet.gateY-20}" stroke="#334" stroke-width="2"/>`;
    svg += resV(jx, 70, fet.gateY-20, 'R1', r1);
    svg += `<line x1="${jx}" y1="70" x2="${jx}" y2="52" stroke="#334" stroke-width="2"/>`;
    svg += `<line x1="${jx}" y1="52" x2="${fet.drainX}" y2="52" stroke="#334" stroke-width="2"/>`;
    // down to R2 to ground
    svg += `<line x1="${jx}" y1="${fet.gateY}" x2="${jx}" y2="${fet.gateY+20}" stroke="#334" stroke-width="2"/>`;
    svg += resV(jx, fet.gateY+20, fet.gateY+92, 'R2', r2);
    svg += `<line x1="${jx}" y1="${fet.gateY+92}" x2="${jx}" y2="${fet.gateY+104}" stroke="#334" stroke-width="2"/>`;
    svg += ground(jx, fet.gateY+104);
    // junction dot
    svg += `<circle cx="${jx}" cy="${fet.gateY}" r="3.5" fill="#17344b"/>`;
  } else if (isFeedback) {
    const gx = fet.gateX;
    // gate goes up-left then to drain node via RG
    svg += `<line x1="${gx}" y1="${fet.gateY}" x2="${gx-30}" y2="${fet.gateY}" stroke="#334" stroke-width="2"/>`;
    svg += `<line x1="${gx-30}" y1="${fet.gateY}" x2="${gx-30}" y2="110" stroke="#334" stroke-width="2"/>`;
    svg += resH(gx-30, fet.drainX, 110, 'RG', rg);
    svg += `<line x1="${fet.drainX}" y1="110" x2="${fet.drainX}" y2="${fet.drainY}" stroke="#334" stroke-width="2"/>`;
    svg += `<circle cx="${fet.drainX}" cy="110" r="3.5" fill="#17344b"/>`;
  }

  // drain node dot
  svg += `<circle cx="${fet.drainX}" cy="${fet.drainY}" r="3.5" fill="#17344b"/>`;

  // node voltage labels
  const q = result || {};
  const vg = Number.isFinite(q.vgV)?fmt(q.vgV,3):'—';
  const vs = Number.isFinite(q.vsV)?fmt(q.vsV,3):'—';
  const vd = Number.isFinite(q.vdV)?fmt(q.vdV,3):'—';
  svg += `<g font-size="11" fill="#6a4a00" font-family="Consolas, monospace">`;
  svg += `<text x="${fet.gateX-10}" y="${fet.gateY+20}" text-anchor="end">VG=${vg}V</text>`;
  svg += `<text x="${fet.drainX+42}" y="${fet.drainY-8}">VD=${vd}V</text>`;
  svg += `<text x="${fet.sourceX+42}" y="${fet.sourceY+18}">VS=${vs}V</text>`;
  svg += `</g>`;

  svg += `</svg>`;
  $('schematicWrap').innerHTML = svg;
  $('schematicMeta').textContent = `พารามิเตอร์หลัก: VDD=${vdd}V, RD=${rd}kΩ${needsRs?`, RS=${rs}kΩ`:''}${isDivider?`, R1=${r1}kΩ, R2=${r2}kΩ`:''}`;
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
    `${cfg.caseId} · ${deviceLabel(cfg.device)} · ${biasLabel(cfg.bias)} — ${ok ? 'คำนวณสำเร็จ (โมเดลผ่านเงื่อนไขที่ตรวจ)' : 'คำนวณเสร็จ แต่มีคำเตือน/ข้อจำกัดของโมเดล'}`,
    kind
  );

  $('metaLine').hidden = false;
  $('metaLine').textContent = `Input: VDD=${fmt(cfg.vddV,3)}V, RD=${fmt(cfg.rdK,3)}kΩ, RS=${fmt(cfg.rsK,3)}kΩ${cfg.bias==='divider'?`, R1=${fmt(cfg.r1K,3)}kΩ, R2=${fmt(cfg.r2K,3)}kΩ`:''}${cfg.bias==='fixed'?`, VGG=${fmt(cfg.vggV,3)}V`:''}${cfg.device!=='emos'?`, IDSS=${fmt(cfg.idssMa,3)}mA, VP=${fmt(cfg.vpV,3)}V`:`, VT=${fmt(cfg.vtV,3)}V, K=${fmt(cfg.kMaV2,3)}mA/V²`}`;

  $('qGrid').hidden = false;
  $('nodeGrid').hidden = false;
  $('outIdq').textContent = fmt(result.idqMa,4);
  $('outVgsq').textContent = fmt(result.vgsqV,4);
  $('outVdsq').textContent = fmt(result.vdsqV,4);
  $('outVdssat').textContent = fmt(result.vdsSat,4);
  $('outVg').textContent = fmt(result.vgV,4);
  $('outVs').textContent = fmt(result.vsV,4);
  $('outVd').textContent = fmt(result.vdV,4);
  $('outRegion').textContent = result.region || '—';
  $('outRegionHint').textContent = (cfg.device==='emos') ? 'อ้างอิง VDS ≥ VGS−VT' : 'อ้างอิง VDS ≥ VGS−VP';

  // saturation label
  if (cfg.device === 'emos') { $('satLabel').textContent = 'VGS−VT'; $('satHint').textContent = 'เกณฑ์ saturation (ideal)'; }
  else { $('satLabel').textContent = 'VGS−VP'; $('satHint').textContent = 'เกณฑ์ saturation (Shockley)'; }

  // status panel
  const panel = $('statusPanel');
  panel.hidden = false;
  panel.className = `status-panel ${kind}`;
  const badge = $('statusBadge');
  badge.className = `badge ${kind}`;
  badge.textContent = ok ? 'MODEL VALID (ตามเงื่อนไขที่ตรวจ)' : (result.statusKind==='error' ? 'INVALID / NO PHYSICAL ROOT' : 'WARNING / ตรวจสอบเงื่อนไข');
  const list = $('warningList');
  list.innerHTML = '';
  const msgs = result.warnings && result.warnings.length ? result.warnings : ['ไม่มีคำเตือน — ค่าที่ได้สอดคล้องกับสมการและเงื่อนไขที่ตรวจ'];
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
    setNotice(`ข้อมูลไม่ผ่านการตรวจสอบ: ${err.message}`, 'error');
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
    `Inputs: VDD=${cfg.vddV}V, RD=${cfg.rdK}kΩ, RS=${cfg.rsK}kΩ` + (cfg.bias==='divider'?`, R1=${cfg.r1K}kΩ, R2=${cfg.r2K}kΩ`:'') + (cfg.bias==='fixed'?`, VGG=${cfg.vggV}V`:'') + (cfg.device!=='emos'?`, IDSS=${cfg.idssMa}mA, VP=${cfg.vpV}V`:`, VT=${cfg.vtV}V, K=${cfg.kMaV2}mA/V^2`),
    `IDQ=${fmt(result.idqMa,6)} mA, VGSQ=${fmt(result.vgsqV,6)} V, VDSQ=${fmt(result.vdsqV,6)} V`,
    `VG=${fmt(result.vgV,6)} V, VS=${fmt(result.vsV,6)} V, VD=${fmt(result.vdV,6)} V`,
    `Status: ${result.region}`,
    ...(result.warnings||[])
  ];
  const text = lines.join('\n');
  try { await navigator.clipboard.writeText(text); setNotice('คัดลอกสรุปผลลัพธ์แล้ว', 'ok'); }
  catch { setNotice('คัดลอกไม่สำเร็จ (เบราว์เซอร์ไม่อนุญาต) — สามารถคัดลอกด้วยตนเองได้', 'warn'); }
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

// auto-calc on input change (ช่วยให้เห็นผลเมื่อปรับพารามิเตอร์)
['vdd','vgg','rd','rs','r1','r2','rg','idss','vp','vt','kval',
 'vddUnit','vggUnit','rdUnit','rsUnit','r1Unit','r2Unit','rgUnit','idssUnit','vpUnit','vtUnit','kUnit'
].forEach(id => {
  const el = $(id);
  if (!el) return;
  el.addEventListener('change', calculate);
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
