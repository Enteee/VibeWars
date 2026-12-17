// sfx spell-failed: 0.3 s, peak -12 dBFS
// Your own cast failed (#5317): a soft fizzle, noise whose band falls from
// high to low as it dies: a low-pass that opens three octaves at once and
// closes over the length, above a high-pass floor. No pitch, no crack, so
// it is neither refused (a blip) nor interrupt (a snap): the spell went out.
setcpm(60);
stack(
  s("white")
    .attack(0.01)
    .decay(0.28)
    .sustain(0)
    .hpf(400)
    .lpf(600)
    .lpenv(3)
    .lpattack(0.005)
    .lpdecay(0.26)
    .gain(0.6),
  s("pink").attack(0.02).decay(0.2).sustain(0).lpf(900).gain(0.25).compress(0.06, 0.3),
);
