import { describe, expect, it } from "vitest";

import cs from "./cs/describe.js";
import fi from "./fi/describe.js";
import pl from "./pl/describe.js";
import tr from "./tr/describe.js";

describe("case changes around non-ASCII letters", () => {
  it("declines a word that ends in an accented letter", () => {
    expect(cs.from({ text: "poškození", from: "ostatní spojenci" })).toBe(
      "poškození od ostatních spojenců",
    );
  });

  it("declines a word that starts with an accented letter", () => {
    expect(cs.from({ text: "poškození", from: "útoky" })).toBe("poškození od útoků");
  });

  it("does not take a word for the start of a longer one", () => {
    expect(cs.from({ text: "poškození", from: "bodyček" })).toBe("poškození od bodyček");
  });

  it("changes a Polish word with an inner accented letter", () => {
    expect(pl.appliesAnAToAFoe({ test: false, words: "klątwa" })).toBe("nakłada na wroga klątwę");
  });
});

describe("word edges next to ı, ä and ü (#2670)", () => {
  it("puts a Turkish Canı into the second person", () => {
    expect(tr.endsIfItEndsIfYou({ onFoe: false, when: "Canı %50 altına düştüğünde" })).toBe(
      "Canın %50 altına düştüğünde biter",
    );
  });

  it("keeps the capital of a Turkish name that ends in ı", () => {
    expect(tr.your({ attacks: "Saldırı", text: "Gölge Adımı sona erer" })).toMatch(
      /: Gölge Adımı sona erer$/,
    );
  });

  it("finds a Finnish place word that ends in ä", () => {
    expect(fi.ofThatTarget({ upTo: "Viholliset vieressä", what: " ottavat", paid: "" })).toBe(
      "viholliset tuon kohteen vieressä  ottavat",
    );
  });

  it("says a Finnish place word that ends in ä around you", () => {
    expect(
      fi.targetAndCasterAroundYouCasterAround({
        includesCentre: undefined,
        reached: "Viholliset lähellä",
        around: "caster",
        alsoAround: undefined,
        bearing: "",
        using: "",
        onlyIf: "",
      }),
    ).toBe("Viholliset lähelläsi");
  });
});
