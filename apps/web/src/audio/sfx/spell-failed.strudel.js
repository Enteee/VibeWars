// sfx spell-failed: 0.3 s, peak -12 dBFS
// Your own cast failed (#5317): a soft fizzle, band-passed noise whose band
// falls from high to low as it dies. No pitch, no crack, so it is neither
// refused (a blip) nor interrupt (a snap): the spell just went out.
setcpm(60);
stack(
  s("white")
    .attack(0.01)
    .decay(0.28)
    .sustain(0)
    .bpf(500)
    .bpq(1.5)
    .bpenv(3)
    .bpattack(0.005)
    .bpdecay(0.26)
    .bpsustain(0)
    .gain(0.6),
  s("pink").attack(0.02).decay(0.2).sustain(0).lpf(900).gain(0.25).compress(0.06, 0.3),
);
