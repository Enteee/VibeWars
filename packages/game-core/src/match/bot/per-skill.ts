import type { Skill } from "../../skills/types.js";

/**
 * `worked`, worked out once a skill (#5794): skill and status data are
 * frozen at import, so its answer never changes. It must read nothing
 * else. A copy of a skill is a new key, worked out afresh.
 */
export function perSkill<T>(worked: (skill: Skill) => T): (skill: Skill) => T {
  const answers = new WeakMap<Skill, { readonly answer: T }>();
  return (skill) => {
    let known = answers.get(skill);
    if (known === undefined) {
      known = { answer: worked(skill) };
      answers.set(skill, known);
    }
    return known.answer;
  };
}
