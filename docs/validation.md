# JFET Analyzer - Manual Reference & Validation

## Step 5: Transfer Characteristic (ID vs VGS)
- IDSS=12 mA, VP=-4 V, VGS -4V to 0V: ID(-2V)=3.00 mA, ID(0V)=12.00 mA -> matches step5_transfer_idss_12mA.png
- IDSS=8 mA, VP=-4 V, VGS -4V to 0V: ID(-2V)=2.00 mA, ID(0V)=8.00 mA -> matches step5_transfer_idss_8mA.png

## Step 6: Self-Bias Q-Point & Saturation Check
- VDD=15 V, RD=2 kohm, RS=1 kohm, IDSS=8 mA, VP=-4 V: IDQ=2.00 mA, VGSQ=-2.00 V, VDSQ=9.00 V, VDS(sat)=2.00 V -> Saturation Valid (no warning)
- VDD=6 V, RD=2 kohm, RS=1 kohm, IDSS=8 mA, VP=-4 V: IDQ=2.00 mA, VGSQ=-2.00 V, VDSQ=0.00 V, VDS(sat)=2.00 V -> WARNING (saturation assumption failed)
