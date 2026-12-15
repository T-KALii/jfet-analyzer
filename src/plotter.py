"""Module 5: Result formatting and Transfer Characteristic plotting."""

from pathlib import Path
from typing import Dict, List
import matplotlib.pyplot as plt
from validate import JFETConfig
from self_bias import QPointResult


def display_and_plot(
    cfg: JFETConfig,
    curve: Dict[str, List],
    qpoint: QPointResult,
    output_image: str = "outputs/jfet_transfer_qpoint.png",
) -> None:
    print("=" * 52)
    print("N-CHANNEL JFET DC ANALYSIS SUMMARY")
    print("=" * 52)
    print(f"Device Params : IDSS = {cfg.idss_a * 1e3:.3f} mA, VP = {cfg.vp_v:.3f} V")
    print(f"Bias Circuit  : VDD = {cfg.vdd_v:.2f} V, RD = {cfg.rd_ohm:.1f} ohm, RS = {cfg.rs_ohm:.1f} ohm")
    print("-" * 52)
    print(f"Q-Point IDQ   : {qpoint.idq_ma:.3f} mA")
    print(f"Q-Point VGSQ  : {qpoint.vgsq_v:.3f} V")
    print(f"Q-Point VDSQ  : {qpoint.vdsq_v:.3f} V")
    print(f"VDS(sat)      : {qpoint.vds_sat_v:.3f} V")
    print(f"Region Status : {'Saturation (Active)' if qpoint.in_saturation else 'Ohmic / Non-Saturation'}")

    all_warnings = cfg.warnings + qpoint.warnings
    print("-" * 52)
    if all_warnings:
        print("WARNINGS:")
        for idx, w in enumerate(all_warnings, 1):
            print(f"  {idx}. {w}")
    else:
        print("WARNINGS: None")
    print("=" * 52)

    Path(output_image).parent.mkdir(parents=True, exist_ok=True)
    plt.figure(figsize=(8, 5))
    plt.plot(curve["vgs_v"], curve["id_ma"], label="Shockley Transfer Curve $I_D(V_{GS})$", linewidth=2)

    # Self-bias load line: ID = -VGS / RS (if RS > 0)
    if cfg.rs_ohm > 0:
        vgs_line = [v for v in curve["vgs_v"] if v <= 0]
        id_line_ma = [(-v / cfg.rs_ohm) * 1e3 for v in vgs_line]
        plt.plot(vgs_line, id_line_ma, "--", label=f"Self-Bias Load Line ($R_S$ = {cfg.rs_ohm:.0f} $\\Omega$)")

    plt.scatter([qpoint.vgsq_v], [qpoint.idq_ma], color="red", zorder=5, s=60,
                label=f"Q-Point ({qpoint.vgsq_v:.2f} V, {qpoint.idq_ma:.2f} mA)")
    plt.axvline(cfg.vp_v, color="gray", linestyle=":", label=f"Pinch-off $V_P$ = {cfg.vp_v:.2f} V")

    plt.title("N-Channel JFET Transfer Characteristic & DC Self-Bias Q-Point")
    plt.xlabel("Gate-Source Voltage $V_{GS}$ (V)")
    plt.ylabel("Drain Current $I_D$ (mA)")
    plt.ylim(bottom=0, top=max(curve["id_ma"]) * 1.15)
    plt.grid(True, linestyle="--", alpha=0.5)
    plt.legend()
    plt.tight_layout()
    plt.savefig(output_image, dpi=150)
    print(f"Saved plot to: {output_image}")
