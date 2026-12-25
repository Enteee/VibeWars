/** The text before `jobs:` and each job's block, keyed by job id. */
/**
 * @param {string} text
 * @returns {{ head: string, jobs: Record<string, string> }}
 */
export function split(text) {
  const at = text.search(/^jobs:\s*$/m);
  const head = text.slice(0, at);
  const body = text.slice(at).replace(/^jobs:\s*\n/, "");
  /** @type {Record<string, string>} */
  const jobs = {};
  const parts = body.split(/^ {2}([\w-]+):\s*$/m);
  for (let i = 1; i < parts.length; i += 2) jobs[String(parts[i])] = String(parts[i + 1]);
  return { head, jobs };
}
