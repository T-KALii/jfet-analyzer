"""Step 6: N-Channel JFET DC Self-Bias Q-Point Solver & Plotter."""

import math
from dataclasses import dataclass
from pathlib import Path
from typing import List, Optional
import matplotlib.pyplot as plt
from transfer_model import generate_transfer_data


@dataclass
class SelfBiasResult:
    vdd_v: float
    rd_ohm: float
    rs_ohm: float
    idss_ma: float
    vp_v: float
    idq_ma: float
    vgsq_v: float
    vdsq_v: float
    vds_sat_v: float
    saturation_valid: bool
    warnings: List[str]


def solve_self_bias_qpoint(
    vdd_v: float,
    rd_kohm: float,
    rs_kohm: float,
    idss_ma: float,
    vp_v: float,
) -> SelfBiasResult:
    """Solve N-channel JFET self-bias Q-point with VGS = -ID * RS and check saturation."""
    if idss_ma <= 0:
        raise ValueError("Invalid IDSS: must be > 0 mA.")
    if vp_v >= 0:
        raise ValueError("Invalid VP: N-channel JFET VP must be negative (< 0 V).")
    if vdd_v <= 0:
        raise ValueError("Invalid VDD: must be > 0 V.")
    if rd_kohm < 0 or rs_kohm < 0:
        raise ValueError("Invalid RD or RS: resistance must be >= 0 kohm.")

    # Units: VGS in V, ID in mA -> VGS (V) = -ID (mA) * RS (kohm)
    rd_ohm = rd_kohm * 1e3
    rs_ohm = rs_kohm * 1e3
    warnings: List[str] = []

    if rs_kohm == 0.0:
        idq_ma = idss_ma
        vgsq_v = 0.0
    else:
        # Shockley: ID = IDSS * (1 - VGS / VP)^2, with VGS = -ID * RS
        # Let x = ID (mA): IDSS*(RS/VP)^2 * x^2 + (2*IDSS*RS/VP - 1) * x + IDSS = 0
        ratio = rs_kohm / vp_v
        a = idss_ma * (ratio ** 2)
        b = (2.0 * idss_ma * ratio) - 1.0
        c = idss_ma

        disc = b ** 2 - 4.0 * a * c
        if disc < 0:
            raise RuntimeError("No real solution found for self-bias Q-point.")

        sqrt_disc = math.sqrt(disc)
        roots_ma = [(-b - sqrt_disc) / (2.0 * a), (-b + sqrt_disc) / (2.0 * a)]

        # Filter physically valid roots: VP <= VGS <= 0 and 0 <= ID <= IDSS
        valid_roots: List[float] = []
        for r_ma in roots_ma:
            vgs_candidate = -r_ma * rs_kohm
            if (vp_v - 1e-9 <= vgs_candidate <= 1e-9) and (-1e-9 <= r_ma <= idss_ma + 1e-9):
                clamped_id = max(0.0, min(idss_ma, r_ma))
                valid_roots.append(clamped_id)

        if not valid_roots:
            raise RuntimeError("No physically valid root found in VP <= VGS <= 0 V.")

        idq_ma = valid_roots[0]
        vgsq_v = max(vp_v, min(0.0, -idq_ma * rs_kohm))

    # KVL drain-source loop (IG approx 0): VDSQ = VDD - IDQ * (RD + RS)
    vdsq_v = vdd_v - idq_ma * (rd_kohm + rs_kohm)
    vds_sat_v = vgsq_v - vp_v
    saturation_valid = (vdsq_v >= vds_sat_v) and (vdsq_v >= 0.0)

    if not saturation_valid:
        warnings.append(
            f"WARNING: Saturation model assumption failed "
            f"(VDSQ = {vdsq_v:.3f} V < VDS(sat) = VGSQ - VP = {vds_sat_v:.3f} V). "
            "Model may not cover this operating point; do not treat as normal saturation."
        )

    return SelfBiasResult(
        vdd_v=vdd_v,
        rd_ohm=rd_ohm,
        rs_ohm=rs_ohm,
        idss_ma=idss_ma,
        vp_v=vp_v,
        idq_ma=idq_ma,
        vgsq_v=vgsq_v,
        vdsq_v=vdsq_v,
        vds_sat_v=vds_sat_v,
        saturation_valid=saturation_valid,
        warnings=warnings,
    )


def print_qpoint_report(res: SelfBiasResult) -> None:
    print(f"Inputs   : VDD={res.vdd_v:.2f} V, RD={res.rd_ohm/1e3:.2f} kohm, "
          f"RS={res.rs_ohm/1e3:.2f} kohm, IDSS={res.idss_ma:.2f} mA, VP={res.vp_v:.2f} V")
    print(f"Units    : IDQ in mA, VGSQ/VDSQ/VDS(sat) in V, RD/RS in ohm (kohm in input)")
    print(f"IDQ      : {res.idq_ma:.4f} mA")
    print(f"VGSQ     : {res.vgsq_v:.4f} V")
    print(f"VDSQ     : {res.vdsq_v:.4f} V")
    print(f"VDS(sat) : {res.vds_sat_v:.4f} V")
    print(f"Status   : {'Saturation Valid (VDSQ >= VDS(sat))' if res.saturation_valid else 'Model Warning (Not Valid Saturation)'}")
    for w in res.warnings:
        print(w)


def plot_transfer_with_qpoint(res: SelfBiasResult, output_path: Optional[str] = None) -> Optional[str]:
    curve = generate_transfer_data(
        idss_ma=res.idss_ma,
        vp_v=res.vp_v,
        vgs_min_v=res.vp_v,
        vgs_max_v=0.0,
        num_points=200,
    )

    plt.figure(figsize=(8, 5))
    plt.plot(curve["vgs_v"], curve["id_ma"], linewidth=2, label="Transfer Curve ID(VGS)")

    if res.rs_ohm > 0:
        rs_kohm = res.rs_ohm / 1e3
        vgs_line = [v for v in curve["vgs_v"] if v <= 0.0]
        id_line_ma = [-v / rs_kohm for v in vgs_line]
        plt.plot(vgs_line, id_line_ma, "--", label=f"Bias Line ID = -VGS / RS (RS = {res.rs_ohm:.0f} ohm)")

    color_q = "red" if res.saturation_valid else "darkorange"
    label_q = (
        f"Q-Point ({res.vgsq_v:.2f} V, {res.idq_ma:.2f} mA)"
        if res.saturation_valid
        else f"Q-Point [WARNING] ({res.vgsq_v:.2f} V, {res.idq_ma:.2f} mA)"
    )
    plt.scatter([res.vgsq_v], [res.idq_ma], color=color_q, s=65, zorder=5, label=label_q)

    plt.title(f"N-Channel JFET Self-Bias Q-Point (VDD = {res.vdd_v:.1f} V, RD = {res.rd_ohm/1e3:.1f} kohm, RS = {res.rs_ohm/1e3:.1f} kohm)")
    plt.xlabel("Gate-Source Voltage VGS (V)")
    plt.ylabel("Drain Current ID (mA)")
    plt.ylim(bottom=0, top=max(curve["id_ma"]) * 1.15)
    plt.grid(True, linestyle=":", alpha=0.6)
    plt.legend()
    plt.tight_layout()

    if output_path:
        out = Path(output_path)
        out.parent.mkdir(parents=True, exist_ok=True)
        plt.savefig(out, dpi=150)
        plt.close()
        return str(out)

    plt.close()
    return None
