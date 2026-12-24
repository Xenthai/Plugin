import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { checkQuote, quotesIn, transcriptWords } from "../tools/quotes.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const SANDBOX = join(HERE, "sandbox", "quotes");

rmSync(SANDBOX, { recursive: true, force: true });
mkdirSync(SANDBOX, { recursive: true });

const write = (name, body) => {
  const path = join(SANDBOX, name);
  writeFileSync(path, body, "utf8");
  return path;
};

const run = (...args) =>
  spawnSync(process.execPath, [join(ROOT, "tools", "quotes.mjs"), ...args], { encoding: "utf8", cwd: ROOT });

/** Invented speech in the shape a captions export gives: cue times and numbers split the sentences. */
const VTT = `WEBVTT

1
00:00:01.000 --> 00:00:04.000
<v Operadora>Las cotizaciones las hago yo,

2
00:00:04.000 --> 00:00:09.000
<v Operadora>pero no las mando sin que el jefe las revise. El pedido lo capturó Ventas.

3
00:00:09.000 --> 00:00:12.000
<v Operadora>No es caro para el cliente.
`;

const SOURCE = [transcriptWords(VTT)];

const record = (first, second = "— pendiente —") => `# 04-evidencia/ENTREVISTAS

### 2026-12-01 · fase 3 · con la operadora

**Lo que dijo, en sus palabras:**

> ${first}

**Qué se decidió en esta sesión:**

> Esto no es una cita.

### 2026-12-08 · fase 4 · con la directora

**Lo que dijo, en sus palabras:**

> ${second}
`;

const transcript = write("session.vtt", VTT);

const cases = [];
const check = (name, fn) => cases.push([name, fn]);
const verdict = (quote) => checkQuote(quote, SOURCE);

check("a real quote passes across caption breaks, case and punctuation", () => {
  const r = verdict("«Las cotizaciones las hago yo, pero no las mando»");
  return [!r.problem && !r.warning, r.problem ?? r.warning ?? "found"];
});

check("a tidied quote fails", () => {
  const r = verdict("Yo hago las cotizaciones");
  return [/word for word/.test(r.problem ?? ""), r.problem ?? "passed"];
});

check("a word cut in half is not a match", () => {
  const r = verdict("cotizaciones las hag");
  return [Boolean(r.problem), r.problem ?? "passed"];
});

check("an honest cut passes and one that drops a negation fails", () => {
  const honest = verdict("Las cotizaciones [...] hago yo");
  const reversed = verdict("Las cotizaciones las hago yo, pero ... las mando");
  return [!honest.problem && /drops "no"/.test(reversed.problem ?? ""), reversed.problem ?? "passed"];
});

check("the tightest span is used, not the first occurrence of the opening", () => {
  const source = [transcriptWords("El pedido no llegó. Luego el pedido urgente sale el lunes.")];
  const r = checkQuote("el pedido ... sale el lunes", source);
  return [!r.problem, r.problem ?? "found in the later sentence"];
});

check("a one-word piece of a cut is refused rather than matched anywhere", () => {
  const r = verdict("Las cotizaciones ... revise");
  return [/too short/.test(r.problem ?? ""), r.problem ?? "passed"];
});

check("an accent difference and a dropped leading negation ask for a look", () => {
  const accent = verdict("El pedido lo capturo Ventas");
  const leading = verdict("es caro para el cliente");
  return [
    !accent.problem && /accents/.test(accent.warning ?? "") && /right after "no"/.test(leading.warning ?? ""),
    `${accent.warning}; ${leading.warning}`,
  ];
});

check("only the words block is read, and attributions and unfilled fields are not quotes", () => {
  const found = quotesIn(record("Primera línea\n> sigue aquí\n>\n> Segunda cita\n> — la operadora"));
  return [found.join("|") === "Primera línea sigue aquí|Segunda cita", found.join("|")];
});

check("the shipped interview scaffold yields no quotes until it is filled", () => {
  const scaffold = readFileSync(
    join(ROOT, "scaffold", "company", "mapeo-empresa", "04-evidencia", "ENTREVISTAS.md"),
    "utf8"
  );
  const filled = scaffold.replace("> — pendiente —", "> Las cotizaciones las hago yo");
  return [quotesIn(scaffold).length === 0 && quotesIn(filled).length === 1, "empty reads 0, filled reads 1"];
});

check("--session limits the check to the session the transcript covers", () => {
  const doc = write("two.md", record("Las cotizaciones las hago yo", "Eso lo dije en otra junta"));
  const whole = run(doc, "--source", transcript);
  const one = run(doc, "--source", transcript, "--session", "2026-12-01");
  const ambiguous = run(doc, "--source", transcript, "--session", "2026-12");
  return [
    whole.status === 1 && one.status === 0 && ambiguous.status === 2,
    `whole ${whole.status}, one ${one.status}, ambiguous ${ambiguous.status}`,
  ];
});

check("nothing checked is exit 2, never a pass", () => {
  const empty = run(write("empty.md", record("— pendiente —")), "--source", transcript);
  const binary = run(write("one.md", record("Las cotizaciones las hago yo")), "--source", "junta.docx");
  const none = run(write("one.md", record("Las cotizaciones las hago yo")));
  return [
    [empty, binary, none].every((r) => r.status === 2),
    `empty ${empty.status}, docx ${binary.status}, no source ${none.status}`,
  ];
});

check("--help exits 0", () => {
  const r = run("--help");
  return [r.status === 0 && r.stdout.includes("--source"), `exit ${r.status}`];
});

let failed = 0;
for (const [name, fn] of cases) {
  let ok = false;
  let note = "";
  try {
    [ok, note] = fn();
  } catch (err) {
    note = `threw: ${err.message}`;
  }
  if (!ok) failed++;
  process.stdout.write(`${ok ? "PASS" : "FAIL"}  ${name}  ->  ${note}\n`);
}
rmSync(SANDBOX, { recursive: true, force: true });
process.stdout.write(`\n${cases.length - failed}/${cases.length} passed\n`);
process.exit(failed ? 1 : 0);
