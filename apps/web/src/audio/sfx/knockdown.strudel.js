// sfx knockdown: 0.35 s, peak -7 dBFS
// A body hits the ground (#5317), yours or your target's: a low thump with
// a short gritty scrape after it, the slide across sand. Lower than
// hit-taken, the one loud cue in this set, because a knockdown is rare and
// decides the next two seconds.
setcpm(60);
stack(
  s("sine").freq(72).penv(-10).pattack(0.22).panchor(0).attack(0.002).decay(0.26).sustain(0),
  s("brown").attack(0.001).decay(0.1).sustain(0).lpf(260).gain(0.6).compress(0, 0.1),
  s("pink")
    .attack(0.01)
    .decay(0.16)
    .sustain(0)
    .bpf(900)
    .bpq(1.2)
    .tremolo(55)
    .tremolodepth(0.7)
    .gain(0.32)
    .compress(0.13, 0.35),
);
