"""Entry point for running Step 6 N-Channel JFET Self-Bias Q-Point analysis."""

from self_bias import solve_self_bias_qpoint, print_qpoint_report, plot_transfer_with_qpoint


def main() -> None:
    print("=== Case 1: VDD = 15 V, RD = 2 kohm, RS = 1 kohm, IDSS = 8 mA, VP = -4 V ===")
    res_15v = solve_self_bias_qpoint(vdd_v=15.0, rd_kohm=2.0, rs_kohm=1.0, idss_ma=8.0, vp_v=-4.0)
    print_qpoint_report(res_15v)
    plot_15v = plot_transfer_with_qpoint(res_15v, "outputs/step6_qpoint_vdd_15v.png")
    print(f"Saved plot: {plot_15v}\n")

    print("=== Case 2: VDD = 6 V, RD = 2 kohm, RS = 1 kohm, IDSS = 8 mA, VP = -4 V ===")
    res_6v = solve_self_bias_qpoint(vdd_v=6.0, rd_kohm=2.0, rs_kohm=1.0, idss_ma=8.0, vp_v=-4.0)
    print_qpoint_report(res_6v)
    plot_6v = plot_transfer_with_qpoint(res_6v, "outputs/step6_qpoint_vdd_6v.png")
    print(f"Saved plot: {plot_6v}")


if __name__ == "__main__":
    main()
