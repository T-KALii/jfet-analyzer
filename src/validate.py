"""Module 1 & 2: Input unit conversion and parameter validation for N-channel JFET."""

from dataclasses import dataclass, field
from typing import List


CURRENT_UNITS = {"a": 1.0, "ma": 1e-3, "ua": 1e-6}
VOLTAGE_UNITS = {"v": 1.0, "mv": 1e-3}
RESISTANCE_UNITS = {"ohm": 1.0, "kohm": 1e3, "mohm": 1e6}


@dataclass
class JFETConfig:
    idss_a: float
    vp_v: float
    vgs_min_v: float
    vgs_max_v: float
    vdd_v: float
    rd_ohm: float
    rs_ohm: float
    warnings: List[str] = field(default_factory=list)


def convert_to_si(value: float, unit: str, table: dict, name: str) -> float:
    key = unit.strip().lower()
    if key not in table:
        raise ValueError(f"Unsupported unit '{unit}' for {name}. Allowed: {list(table.keys())}")
    return float(value) * table[key]


def validate_inputs(
    idss: float,
    idss_unit: str,
    vp: float,
    vp_unit: str,
    vgs_min: float,
    vgs_max: float,
    vgs_unit: str,
    vdd: float,
    vdd_unit: str,
    rd: float,
    rd_unit: str,
    rs: float,
    rs_unit: str,
) -> JFETConfig:
    warnings: List[str] = []

    idss_a = convert_to_si(idss, idss_unit, CURRENT_UNITS, "IDSS")
    vp_v = convert_to_si(vp, vp_unit, VOLTAGE_UNITS, "VP")
    vgs_min_v = convert_to_si(vgs_min, vgs_unit, VOLTAGE_UNITS, "VGS_min")
    vgs_max_v = convert_to_si(vgs_max, vgs_unit, VOLTAGE_UNITS, "VGS_max")
    vdd_v = convert_to_si(vdd, vdd_unit, VOLTAGE_UNITS, "VDD")
    rd_ohm = convert_to_si(rd, rd_unit, RESISTANCE_UNITS, "RD")
    rs_ohm = convert_to_si(rs, rs_unit, RESISTANCE_UNITS, "RS")

    if idss_a <= 0:
        raise ValueError("IDSS must be greater than 0 A.")
    if vp_v >= 0:
        raise ValueError("For an N-channel JFET, pinch-off voltage VP must be negative (VP < 0 V).")
    if vgs_min_v >= vgs_max_v:
        raise ValueError("VGS_min must be strictly less than VGS_max.")
    if vdd_v <= 0:
        raise ValueError("Supply voltage VDD must be greater than 0 V.")
    if rd_ohm < 0 or rs_ohm < 0:
        raise ValueError("Resistors RD and RS must be non-negative.")

    if vgs_min_v < vp_v:
        warnings.append(
            f"VGS sweep includes cutoff region (VGS <= VP = {vp_v:.3f} V); ID is clamped to 0 mA."
        )
    if vgs_max_v > 0:
        warnings.append(
            f"VGS_max = {vgs_max_v:.3f} V > 0 V: Gate-source junction may become forward-biased."
        )

    return JFETConfig(
        idss_a=idss_a,
        vp_v=vp_v,
        vgs_min_v=vgs_min_v,
        vgs_max_v=vgs_max_v,
        vdd_v=vdd_v,
        rd_ohm=rd_ohm,
        rs_ohm=rs_ohm,
        warnings=warnings,
    )
