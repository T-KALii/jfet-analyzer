"""Module 4: DC Self-Bias Q-Point Solver for N-channel JFET."""

import math
from dataclasses import dataclass
from typing import List
from validate import JFETConfig


@dataclass
class QPointResult:
    idq_ma: float
    vgsq_v: float
    vdsq_v: float
    vds_sat_v: float
    in_saturation: bool
    warnings: List[str]


def solve_self_bias(cfg: JFETConfig) -> QPointResult:
    """Solve DC self-bias Q-point using Shockley equation and VGS = -ID * RS."""
    warnings: List[str] = []

    if cfg.rs_ohm == 0:
        idq_a = cfg.idss_a
        vgsq_v = 0.0
    else:
        # From ID = IDSS * (1 - (-ID * RS)/VP)^2 = IDSS * (1 + ID * RS / VP)^2
        # Let k = IDSS * (RS / VP)^2, solve k*ID^2 + (2*IDSS*RS/VP - 1)*ID + IDSS = 0
        a = cfg.idss_a * (cfg.rs_ohm / cfg.vp_v) ** 2
        b = (2.0 * cfg.idss_a * cfg.rs_ohm / cfg.vp_v) - 1.0
        c = cfg.idss_a

        disc = b**2 - 4.0 * a * c
        if disc < 0:
            raise RuntimeError("No real solution found for self-bias Q-point.")

        sqrt_disc = math.sqrt(disc)
        id1 = (-b - sqrt_disc) / (2.0 * a)
        id2 = (-b + sqrt_disc) / (2.0 * a)

        valid_ids = [
            i_val for i_val in (id1, id2)
            if 0.0 <= i_val <= cfg.idss_a * 1.0001 and (-i_val * cfg.rs_ohm) >= cfg.vp_v
        ]
        if not valid_ids:
            raise RuntimeError("Self-bias solution lies outside valid physical JFET range.")

        idq_a = min(valid_ids)
        vgsq_v = -idq_a * cfg.rs_ohm

    vdsq_v = cfg.vdd_v - idq_a * (cfg.rd_ohm + cfg.rs_ohm)
    vds_sat_v = vgsq_v - cfg.vp_v
    in_saturation = vdsq_v >= vds_sat_v

    if vdsq_v < 0:
        warnings.append(
            f"VDSQ = {vdsq_v:.3f} V < 0 V: Supply VDD is too low for chosen RD and RS."
        )
    elif not in_saturation:
        warnings.append(
            f"Ohmic/Triode Region Warning: VDSQ ({vdsq_v:.3f} V) < VDS(sat) ({vds_sat_v:.3f} V). "
            "Shockley saturation model may overestimate IDQ."
        )

    return QPointResult(
        idq_ma=idq_a * 1e3,
        vgsq_v=vgsq_v,
        vdsq_v=vdsq_v,
        vds_sat_v=vds_sat_v,
        in_saturation=in_saturation,
        warnings=warnings,
    )
