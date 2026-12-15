"""Step 5: N-Channel JFET Shockley Transfer Characteristic (ID vs VGS)."""

from pathlib import Path
from typing import Dict, List, Tuple
import matplotlib.pyplot as plt


def validate_transfer_params(
    idss_ma: float,
    vp_v: float,
    vgs_min_v: float,
    vgs_max_v: float,
) -> Tuple[float, float, float, float, List[str]]:
    """Validate JFET transfer parameters and return normalized values and warnings."""
    if idss_ma <= 0:
        raise ValueError("Invalid IDSS: must be greater than 0 mA.")
    if vp_v >= 0:
        raise ValueError("Invalid VP: N-channel JFET pinch-off voltage VP must be negative (< 0 V).")
    if vgs_min_v >= vgs_max_v:
        raise ValueError("Invalid VGS range: vgs_min_v must be less than vgs_max_v.")

    warnings: List[str] = []
    if vgs_min_v < vp_v:
        warnings.append(f"Cutoff region active for VGS <= VP ({vp_v:.2f} V): ID = 0 mA.")
    if vgs_max_v > 0:
        warnings.append(f"VGS_max ({vgs_max_v:.2f} V) > 0 V: gate-source may forward-bias.")

    return float(idss_ma), float(vp_v), float(vgs_min_v), float(vgs_max_v), warnings


def shockley_id_ma(vgs_v: float, idss_ma: float, vp_v: float) -> Tuple[float, str]:
    """Calculate drain current ID (in mA) and region status for a single VGS (in V)."""
    if vgs_v <= vp_v:
        return 0.0, "Cutoff"
    id_ma = idss_ma * ((1.0 - (vgs_v / vp_v)) ** 2)
    if vgs_v > 0.0:
        return id_ma, "Active (VGS > 0 V warning)"
    return id_ma, "Active"


def generate_transfer_data(
    idss_ma: float,
    vp_v: float,
    vgs_min_v: float,
    vgs_max_v: float,
    num_points: int = 200,
) -> Dict[str, List]:
    """Generate VGS (V), ID (mA), and status lists across the VGS sweep."""
    if num_points < 2:
        raise ValueError("num_points must be at least 2.")

    v_min, v_max, vgs_start, vgs_end, warnings = validate_transfer_params(
        idss_ma, vp_v, vgs_min_v, vgs_max_v
    )
    step = (vgs_end - vgs_start) / (num_points - 1)

    vgs_v_list: List[float] = []
    id_ma_list: List[float] = []
    status_list: List[str] = []

    for i in range(num_points):
        vgs = vgs_start + i * step
        id_val, status = shockley_id_ma(vgs, v_min, v_max)
        vgs_v_list.append(vgs)
        id_ma_list.append(id_val)
        status_list.append(status)

    return {
        "idss_ma": v_min,
        "vp_v": v_max,
        "vgs_v": vgs_v_list,
        "id_ma": id_ma_list,
        "status": status_list,
        "warnings": warnings,
    }


def plot_transfer_curve(data: Dict, output_path: str) -> str:
    """Plot ID (mA) vs VGS (V) with clear unit labels and save to PNG."""
    out = Path(output_path)
    out.parent.mkdir(parents=True, exist_ok=True)

    plt.figure(figsize=(8, 5))
    plt.plot(
        data["vgs_v"],
        data["id_ma"],
        linewidth=2,
        label=f"IDSS = {data['idss_ma']:.1f} mA, VP = {data['vp_v']:.2f} V",
    )
    plt.axvline(data["vp_v"], linestyle="--", color="gray", label=f"Pinch-off VP = {data['vp_v']:.2f} V")
    plt.title(f"N-Channel JFET Transfer Curve (IDSS = {data['idss_ma']:.1f} mA, VP = {data['vp_v']:.2f} V)")
    plt.xlabel("Gate-Source Voltage VGS (V)")
    plt.ylabel("Drain Current ID (mA)")
    plt.ylim(bottom=0, top=max(data["id_ma"]) * 1.15)
    plt.grid(True, linestyle=":", alpha=0.6)
    plt.legend()
    plt.tight_layout()
    plt.savefig(out, dpi=150)
    plt.close()
    return str(out)


def run_step5_demo(idss_ma: float, vp_v: float, output_path: str) -> None:
    """Run transfer curve generation from VP to 0 V, print summary, and save plot."""
    data = generate_transfer_data(
        idss_ma=idss_ma,
        vp_v=vp_v,
        vgs_min_v=vp_v,
        vgs_max_v=0.0,
        num_points=200,
    )
    saved = plot_transfer_curve(data, output_path)
    print(f"IDSS = {data['idss_ma']:.2f} mA | VP = {data['vp_v']:.2f} V | Sweep: {vp_v:.2f} V to 0.00 V")
    print(f"ID at VGS = {vp_v:.2f} V (Cutoff) : {data['id_ma'][0]:.4f} mA ({data['status'][0]})")
    print(f"ID at VGS = 0.00 V             : {data['id_ma'][-1]:.4f} mA ({data['status'][-1]})")
    print(f"Warnings                         : {data['warnings'] if data['warnings'] else 'None'}")
    print(f"Saved plot                       : {saved}")


if __name__ == "__main__":
    # 1) Baseline run: IDSS = 8 mA, VP = -4 V (from VP to 0 V)
    run_step5_demo(idss_ma=8.0, vp_v=-4.0, output_path="outputs/step5_transfer_idss_8mA.png")
    print("-" * 60)
    # 2) Changed IDSS run to verify curve changes: IDSS = 12 mA, VP = -4 V
    run_step5_demo(idss_ma=12.0, vp_v=-4.0, output_path="outputs/step5_transfer_idss_12mA.png")
