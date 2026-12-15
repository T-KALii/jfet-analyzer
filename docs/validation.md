# JFET Analyzer - Manual Reference & Validation

## Step 5: Transfer Characteristic (ID vs VGS)
- IDSS=12 mA, VP=-4 V, VGS -4V to 0V: ID(-2V)=3.00 mA, ID(0V)=12.00 mA -> matches step5_transfer_idss_12mA.png
- IDSS=8 mA, VP=-4 V, VGS -4V to 0V: ID(-2V)=2.00 mA, ID(0V)=8.00 mA -> matches step5_transfer_idss_8mA.png

## Step 6: Self-Bias Q-Point & Saturation Check
- VDD=15 V, RD=2 kohm, RS=1 kohm, IDSS=8 mA, VP=-4 V: IDQ=2.00 mA, VGSQ=-2.00 V, VDSQ=9.00 V, VDS(sat)=2.00 V -> Saturation Valid (no warning)
- VDD=6 V, RD=2 kohm, RS=1 kohm, IDSS=8 mA, VP=-4 V: IDQ=2.00 mA, VGSQ=-2.00 V, VDSQ=0.00 V, VDS(sat)=2.00 V -> WARNING (saturation assumption failed)

## Step 7: Equation Verification & Validation Table (J1, J3, J4, J5)

### Validation Table
| Case | Input | Expected | Observed | Result |
| :--- | :--- | :--- | :--- | :--- |
| J1 | IDSS=8 mA, VP=-4 V, VGS=0 V | ID=8.00 mA | ID=8.00 mA ('Active') | PASS |
| J3 | IDSS=8 mA, VP=-4 V, VGS=-2 V | ID=2.00 mA | ID=2.00 mA ('Active') | PASS |
| J4 | VDD=15 V, RD=2 kohm, RS=1 kohm, IDSS=8 mA, VP=-4 V | IDQ=2.00 mA, VGSQ=-2.00 V, VDSQ=9.00 V, VDS(sat)=2.00 V, Saturation Valid, no warning | IDQ=2.00 mA, VGSQ=-2.00 V, VDSQ=9.00 V, VDS(sat)=2.00 V, saturation_valid=True, warnings=[] | PASS |
| J5 | VDD=6 V, RD=2 kohm, RS=1 kohm, IDSS=8 mA, VP=-4 V | IDQ=2.00 mA, VGSQ=-2.00 V, VDSQ=0.00 V (< VDS(sat)=2.00 V), Warning shown | IDQ=2.00 mA, VGSQ=-2.00 V, VDSQ=0.00 V, VDS(sat)=2.00 V, saturation_valid=False, WARNING shown | PASS |

### Reference Calculations & Root Selection
- **Transfer (J3: VGS = -2 V, IDSS = 8 mA, VP = -4 V):**
  ID = IDSS * (1 - VGS / VP)^2 = 8 * (1 - (-2) / (-4))^2 = 8 * (1 - 0.5)^2 = 8 * 0.25 = 2.00 mA.
- **Self-Bias (J4: VDD = 15 V, RD = 2 kohm, RS = 1 kohm, IDSS = 8 mA, VP = -4 V):**
  From bias line VGS = -ID * RS and Shockley's equation, solving for the physically valid operating point gives IDQ = 2.00 mA and VGSQ = -2.00 V.
  Then VDSQ = VDD - IDQ * (RD + RS) = 15 - 2 * (2 + 1) = 9.00 V, and VDS(sat) = VGSQ - VP = -2 - (-4) = 2.00 V. Since VDSQ >= VDS(sat), normal saturation holds.
- **Root Selection Rationale:**
  When solving quadratic/nonlinear bias equations, we select the root that produces a non-negative drain current in active depletion/saturation operation and keeps gate-source voltage within the pinch-off boundary (VP <= VGS <= 0 for n-channel JFET), discarding mathematically extraneous roots that violate physical device behavior or operating assumptions.
