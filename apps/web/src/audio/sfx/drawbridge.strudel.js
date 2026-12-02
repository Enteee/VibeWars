// sfx drawbridge: 1 s, peak -4 dBFS
// A drawbridge near you came down (#4582): its chains paying out and its
// timbers creaking through the 0.8 s fold, then the BANG of oak and iron
// landing across the ditch, lower and louder than a stone gate.
setcpm(60);
stack(
  s("sawtooth").freq(98).penv(-3).pattack(0.8).panchor(0).attack(0.05).decay(0.75).sustain(0).lpf(500).tremolo(9).tremolodepth(0.6).gain(0.12),
  s("pink").attack(0.001).decay(0.03).sustain(0).bpf(2600).bpq(3).gain(0.14).compress(0.04, 0.08),
  s("pink").attack(0.001).decay(0.03).sustain(0).bpf(2200).bpq(3).gain(0.12).compress(0.2, 0.24),
  s("pink").attack(0.001).decay(0.03).sustain(0).bpf(2800).bpq(3).gain(0.12).compress(0.36, 0.4),
  s("pink").attack(0.001).decay(0.03).sustain(0).bpf(2400).bpq(3).gain(0.1).compress(0.52, 0.56),
  s("pink").attack(0.001).decay(0.03).sustain(0).bpf(2000).bpq(3).gain(0.1).compress(0.66, 0.7),
  s("brown").attack(0.002).decay(0.2).sustain(0).lpf(360).compress(0.8, 1),
  s("sine").freq(52).penv(-12).pattack(0.15).panchor(0).attack(0.002).decay(0.2).sustain(0).gain(0.9).compress(0.8, 1),
  s("pink").attack(0.001).decay(0.06).sustain(0).bpf(850).bpq(1.2).gain(0.45).compress(0.8, 1),
  s("triangle").freq(310).attack(0.001).decay(0.15).sustain(0).gain(0.1).compress(0.8, 1),
);
