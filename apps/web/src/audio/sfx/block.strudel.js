// sfx block: 0.14 s, peak -12 dBFS
// An attack was blocked or dodged, on you or by you (#5317): a short dull
// wooden-metal clack. Shield rim, not a bell: a damped wood knock with one
// dry metal tick on top, and no ring, because it fires every swing.
setcpm(60);
stack(
  s("triangle").freq(310).penv(-5).pattack(0.05).panchor(0).attack(0.001).decay(0.055).sustain(0),
  s("pink").attack(0.0005).decay(0.04).sustain(0).bpf(1100).bpq(2).gain(0.7),
  s("white").attack(0.0003).decay(0.018).sustain(0).bpf(3400).bpq(4).lpf(6000).gain(0.25),
  s("brown").attack(0.001).decay(0.06).sustain(0).lpf(400).gain(0.35),
);
