// sfx carry-dropped: 0.3 s, peak -10 dBFS
// Your team's flag or relic hit the ground (#5317): carry-ours' two notes
// falling, D4 then A3, muted under a low-pass, so the pair reads as one
// event opening and closing.
setcpm(60);
stack(
  s("sawtooth").freq(293.66).attack(0.002).decay(0.15).sustain(0).lpf(800).gain(0.5).compress(0, 0.15),
  s("sawtooth").freq(220).attack(0.002).decay(0.18).sustain(0).lpf(700).gain(0.55).compress(0.12, 0.3),
);
