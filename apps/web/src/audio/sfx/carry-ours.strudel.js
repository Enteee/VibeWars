// sfx carry-ours: 0.25 s, peak -11 dBFS
// Your team picked up the flag or relic (#5317): a quick rising two-note
// pluck, A3 then D4, a fourth up. A string, low and calm, a notch below
// objective-ours' fanfare: the carry is the chance, the score is the prize.
setcpm(60);
stack(
  s("sawtooth").freq(220).attack(0.002).decay(0.14).sustain(0).lpf(2200).gain(0.5).compress(0, 0.14),
  s("sawtooth")
    .freq(293.66)
    .attack(0.002)
    .decay(0.15)
    .sustain(0)
    .lpf(2400)
    .gain(0.5)
    .compress(0.1, 0.25),
);
