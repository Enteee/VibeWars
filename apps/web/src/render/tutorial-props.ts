import type { BlessingRingProp, CarriedRelicProp, ChamberProp } from "./chamber-art.js";

/**
 * A prop the scene draws (#3326): scenery only, such as the tutorial's
 * holy chamber (#4553), its blessing's ring or a carried relic.
 * Nothing in the simulation knows it is there, so it cannot be clicked,
 * targeted or hurt. Client-only and yours alone.
 */
export type TutorialProp = ChamberProp | CarriedRelicProp | BlessingRingProp;
