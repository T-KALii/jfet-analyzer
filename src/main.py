"""Entry point for running Step 5 JFET Transfer Characteristic."""

from transfer_model import run_step5_demo


def main() -> None:
    run_step5_demo(idss_ma=8.0, vp_v=-4.0, output_path="outputs/step5_transfer_idss_8mA.png")
    print("-" * 60)
    run_step5_demo(idss_ma=12.0, vp_v=-4.0, output_path="outputs/step5_transfer_idss_12mA.png")


if __name__ == "__main__":
    main()
