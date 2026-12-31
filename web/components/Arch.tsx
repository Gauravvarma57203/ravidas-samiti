// Cusped jharokha arch, used as a mask by .arch.
export function ArchMask() {
  const d = "M0 1V.4C0 .34 .05 .3 .1 .3C.09 .23 .16 .17 .24 .18C.24 .11 .33 .07 .41 .09C.44 .05 .48 .04 .5 0C.52 .04 .56 .05 .59 .09C.67 .07 .76 .11 .76 .18C.84 .17 .91 .23 .9 .3C.95 .3 1 .34 1 .4V1Z";
  return <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true"><clipPath id="arch" clipPathUnits="objectBoundingBox"><path d={d} /></clipPath></svg>;
}
