// sfx condition-on: 0.22 s, peak -13 dBFS
// A condition landed on you (#5317): a short sour low pluck, E3 against F3,
// a minor second struck together and left dry. Smaller and plainer than
// hex-on's wobbling dyad: a condition is a nuisance, a hex is a problem.
setcpm(60);
stack(
  s("sawtooth").freq(164.8).attack(0.002).decay(0.2).sustain(0).lpf(1100).gain(0.5),
  s("sawtooth").freq(174.6).attack(0.002).decay(0.17).sustain(0).lpf(1100).gain(0.45),
  s("triangle").freq(329.6).attack(0.001).decay(0.06).sustain(0).gain(0.3),
);
