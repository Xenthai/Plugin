import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { countMarkers, fieldLabels, GAP, OWED, UNKNOWN } from "../lib/markers.mjs";
import { boardUpdate, buildModel, nextStep, openQuestions, planSessions, renderHtml, roadmapTitle, SESSION_MINUTES, SESSION_QUESTIONS } from "../tools/roadmap.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const SANDBOX = join(HERE, "sandbox", "roadmap");
const TOOL = join(ROOT, "tools", "roadmap.mjs");
const SCAFFOLD_TOOL = join(ROOT, "tools", "scaffold.mjs");
const HOOK = join(ROOT, "hooks", "journal.mjs");
const METHOD = JSON.parse(readFileSync(join(ROOT, "capabilities", "method", "method.json"), "utf8")).datasets;

const node = (args, opts = {}) => spawnSync(process.execPath, args, { encoding: "utf8", ...opts });

/** A bound company holding the named scaffolds, materialised the way a session does it. */
const company = (name, docs) => {
  const dir = join(SANDBOX, name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, ".company.json"),
    JSON.stringify({ schema_version: 1, id: `${name}-1`, name: `Prueba ${name}`, store: { kind: "drive", root: "1AAA" } })
  );
  for (const doc of docs) {
    const r = node([SCAFFOLD_TOOL, "--document", `mapeo-empresa/${doc}`, "--company", dir]);
    if (r.status !== 0) throw new Error(`fixture setup failed for ${doc}: ${r.stderr}`);
  }
  return dir;
};

const docPath = (dir, name, file) => join(dir, `mapeo-Prueba ${name}`, file);
const rewrite = (path, fn) => writeFileSync(path, fn(readFileSync(path, "utf8")));

const cases = [];
const check = (name, fn) => cases.push([name, fn]);

check("--help exits 0", () => {
  const r = node([TOOL, "--help"]);
  return [r.status === 0 && /roadmap/i.test(r.stdout), `exit ${r.status}`];
});

check("no company bound exits 1 with a usable message", () => {
  const r = node([TOOL], { cwd: SANDBOX });
  return [r.status === 1 && /--company/.test(r.stderr), `exit ${r.status}`];
});

check("the three markers are told apart: skipped is owed, unknown is a gap but not owed", () => {
  const c = countMarkers("a — pendiente — b — omitido — c — no se sabe — d —  no  se  sabe —");
  const ok =
    c.pending === 1 && c.skipped === 1 && c.unknown === 2 &&
    OWED.test("— omitido —") && !OWED.test("— no se sabe —") && GAP.test("— no se sabe —") && UNKNOWN.test("— no se sabe —");
  return [ok, JSON.stringify(c)];
});

check("a field's label names its section and its row", () => {
  const labels = fieldLabels("## 2. Arquetipo\n| Mezcla | — no se sabe — |\n**Esquema:** — no se sabe —\n", UNKNOWN);
  return [labels.length === 1 && labels[0] === "2. Arquetipo :: Mezcla", JSON.stringify(labels)];
});

check("every field-guide step appears on the page, in stage order", () => {
  const dir = company("fresh", ["00-ESTADO.md"]);
  const m = buildModel({ root: dir, companyName: "Prueba fresh", date: "2026-12-15" });
  const steps = m.stages.flatMap((s) => s.steps).length;
  const order = m.stages.map((s) => s.id).join() === [...METHOD.fieldGuide.stages].sort((a, b) => a.order - b.order).map((s) => s.id).join();
  return [steps === METHOD.fieldGuide.steps.length && order && m.progress.done === 0, `${steps} steps, ${m.stages.length} stages`];
});

check("a fresh company starts at the first stage, at 0%, with no invented progress", () => {
  const dir = company("zero", ["00-ESTADO.md"]);
  const m = buildModel({ root: dir, companyName: "Prueba zero", date: "2026-12-15" });
  return [m.progress.percent === 0 && m.currentStage === "preparation" && m.nextSession === null, `${m.progress.percent}% at ${m.currentStage}`];
});

const opening = (dir, event = {}) => {
  const r = node([join(ROOT, "hooks", "bootstrap.mjs")], {
    cwd: dir,
    input: JSON.stringify({ hook_event_name: "SessionStart", source: "startup", ...event }),
    env: { ...process.env, CLAUDE_PLUGIN_ROOT: "" },
  });
  return JSON.parse(r.stdout).hookSpecificOutput.additionalContext;
};

check("the next step is the first open one, and a skipped step waits until nothing else is open", () => {
  const stages = (...states) => [{ name: "x", steps: states.map((state, i) => ({ id: `prep-${i + 1}`, title: "t", state })) }];
  const open = nextStep({ stages: stages("done", "skipped", "pending"), nextSession: null });
  const skipped = nextStep({ stages: stages("done", "skipped", "na"), nextSession: null });
  const none = nextStep({ stages: stages("done", "na"), nextSession: null });
  const session = nextStep({ stages: stages("pending"), nextSession: { role: "Ventas", minutes: 20, questions: [{}, {}] } });
  return [
    open.id === "prep-3" && skipped.id === "prep-2" && none === null && session.kind === "session" && session.questions === 2,
    `${open.id}, ${skipped.id}, ${none}, ${session.kind}`,
  ];
});

check("a new conversation is told the next step and to open with it; a resumed one is not", () => {
  const dir = company("opening", ["00-ESTADO.md"]);
  const fresh = opening(dir);
  const quiet = ["resume", "compact"].map((source) => opening(dir, { source }));
  const told = /NEXT STEP of the mapping, 0 of \d+ steps done: "[^"]+" \(prep-1/.test(fresh) && /without being asked/.test(fresh);
  return [told && quiet.every((c) => /Bound company/.test(c) && !/NEXT STEP/.test(c)), `told=${told}`];
});

check("without 00-ESTADO.md on the machine the hook sends the session to the store, never to zero progress", () => {
  const ctx = opening(company("nodisk", []));
  return [/NEXT STEP: 00-ESTADO\.md is not on this machine/.test(ctx) && !/steps done/.test(ctx), "sent to the store"];
});

check("a personal store is never told the next step of a client mapping", () => {
  const dir = company("personal", ["00-ESTADO.md"]);
  rewrite(join(dir, ".company.json"), (t) => JSON.stringify({ ...JSON.parse(t), kind: "personal" }));
  const ctx = opening(dir);
  return [/Bound company/.test(ctx) && !/NEXT STEP/.test(ctx), ctx.slice(0, 40)];
});

check("a step recorded in 00-ESTADO.md wins, and 'no aplica' leaves the total", () => {
  const dir = company("recorded", ["00-ESTADO.md"]);
  rewrite(docPath(dir, "recorded", "00-ESTADO.md"), (t) =>
    t.replace("| — pendiente — | | |\n\n## Sesiones", "| prep-1 | hecho | 1 |\n| `prep-2` | No aplica | |\n| prep-3 | omitido | 1 |\n\n## Sesiones")
  );
  const m = buildModel({ root: dir, companyName: "Prueba recorded", date: "2026-12-15" });
  const prep = m.stages[0];
  const states = prep.steps.slice(0, 3).map((s) => s.state).join();
  return [states === "done,na,skipped" && prep.total === prep.steps.length - 1 && prep.done === 1, `${states}; ${prep.done} of ${prep.total}`];
});

check("a step that leaves a document is done only when the document owes nothing", () => {
  const dir = company("leaves", ["00-ESTADO.md", "98-COBERTURA.md"]);
  const step = (m) => m.stages.flatMap((s) => s.steps).find((s) => s.id === "cov-1").state;
  const before = step(buildModel({ root: dir, companyName: "Prueba leaves", date: "x" }));
  rewrite(docPath(dir, "leaves", "98-COBERTURA.md"), (t) => t.replace(/—\s*pendiente\s*—/g, "dato"));
  const after = step(buildModel({ root: dir, companyName: "Prueba leaves", date: "x" }));
  rewrite(docPath(dir, "leaves", "98-COBERTURA.md"), (t) => t.replace("dato", "— omitido —"));
  const skipped = step(buildModel({ root: dir, companyName: "Prueba leaves", date: "x" }));
  return [before === "progress" && after === "done" && skipped === "progress", `${before} -> ${after} -> ${skipped}`];
});

check("--platform marks the other system's install step as not applicable", () => {
  const dir = company("platform", ["00-ESTADO.md"]);
  const only = METHOD.fieldGuide.steps.find((s) => s.platforms?.length === 1);
  if (!only) return [true, "no single-platform step in this field guide"];
  const other = only.platforms[0] === "windows" ? "macos" : "windows";
  const m = buildModel({ root: dir, companyName: "Prueba platform", date: "x", platform: other });
  const state = m.stages.flatMap((s) => s.steps).find((s) => s.id === only.id).state;
  return [state === "na", `${only.id} on ${other}: ${state}`];
});

check("open questions are cut into sessions no longer than the limits", () => {
  const groups = [{ role: "Dirección", minutes: 90, questions: Array.from({ length: 30 }, (_, i) => ({ question: `¿${i}?` })) }];
  const sessions = planSessions(groups);
  const ok = sessions.every((s) => s.minutes <= SESSION_MINUTES && s.questions.length <= SESSION_QUESTIONS) &&
    sessions.reduce((n, s) => n + s.questions.length, 0) === 30;
  return [ok, sessions.map((s) => `${s.questions.length}q/${s.minutes}m`).join(" ")];
});

check("questions are read by role from 99-preguntas-abiertas.md, never from its placeholder", () => {
  const dir = company("questions", ["99-preguntas-abiertas.md"]);
  const path = docPath(dir, "questions", "99-preguntas-abiertas.md");
  const blank = openQuestions(readFileSync(path, "utf8"));
  rewrite(path, (t) =>
    t
      .replace("### — pendiente — *(rol)*", "### Responsable de ventas")
      .replace("**Tiempo estimado:** — pendiente —", "**Tiempo estimado:** ~10 minutos")
      .replace(/^\| — pendiente — \| \| \*\(preguntar.*$/m, "| ¿Cuántas cotizaciones envía al mes? | volumen | preguntar |\n| ¿Quién aprueba un descuento? | autorización | preguntar |")
  );
  const filled = openQuestions(readFileSync(path, "utf8"));
  return [blank.length === 0 && filled.length === 1 && filled[0].role === "Responsable de ventas" && filled[0].questions.length === 2 && filled[0].minutes === 10, JSON.stringify(filled.map((g) => [g.role, g.questions.length]))];
});

check("skipped and unknown fields are listed apart, with their document", () => {
  const dir = company("marks", ["00-ESTADO.md", "00-PERFIL.md"]);
  rewrite(docPath(dir, "marks", "00-PERFIL.md"), (t) =>
    t.replace("| Arquetipo asignado | — pendiente — |", "| Arquetipo asignado | C · alto volumen |")
      .replace("| Mezcla, si aplica | — pendiente — |", "| Mezcla, si aplica | — no se sabe — |")
      .replace(/(\| Justificación, dos líneas \| )— pendiente — \|/, "$1— omitido — |")
  );
  const m = buildModel({ root: dir, companyName: "Prueba marks", date: "x" });
  const ok = m.unknown.length === 1 && /Mezcla/.test(m.unknown[0].field) && m.unknown[0].document === "00-PERFIL" &&
    m.skipped.length === 1 && /Justificación/.test(m.skipped[0].field) && m.archetype?.letter === "C";
  return [ok, `unknown ${m.unknown.length}, skipped ${m.skipped.length}, archetype ${m.archetype?.letter}`];
});

check("the page escapes document text, carries the artifact name, and is es-MX", () => {
  const dir = company("html", ["00-ESTADO.md", "99-preguntas-abiertas.md"]);
  rewrite(docPath(dir, "html", "99-preguntas-abiertas.md"), (t) =>
    t.replace("### — pendiente — *(rol)*", "### Dirección general")
      .replace(/^\| — pendiente — \| \| \*\(preguntar.*$/m, "| ¿Usa <script>alert(1)</script>? | x | preguntar |")
  );
  const html = renderHtml(buildModel({ root: dir, companyName: "Prueba html", date: "2026-12-15" }));
  const ok = !html.includes("<script>") && html.includes("&lt;script&gt;") && html.includes(`<title>${roadmapTitle("Prueba html")}</title>`) && html.includes('lang="es-MX"');
  return [ok, roadmapTitle("Prueba html")];
});

check("the page never names a skill, a tool or a file path the direction would not know", () => {
  const dir = company("words", ["00-ESTADO.md"]);
  const html = renderHtml(buildModel({ root: dir, companyName: "Prueba words", date: "x" }));
  const leaks = ["company-profile", "plugin-doctor", "tools/", ".mjs", "mapeo-empresa"].filter((w) => html.includes(w));
  return [leaks.length === 0, leaks.length ? `leaks: ${leaks.join(", ")}` : "none"];
});

check("the CLI writes the page into the engagement folder and keeps its address line", () => {
  const dir = company("cli", ["00-ESTADO.md"]);
  rewrite(docPath(dir, "cli", "00-ESTADO.md"), (t) => t.replace("**Roadmap del mapeo:** — pendiente —", "**Roadmap del mapeo:** https://claude.ai/artifact/abc"));
  const r = node([TOOL, "--company", dir, "--date", "2026-12-15"]);
  const json = JSON.parse(node([TOOL, "--company", dir, "--json"]).stdout);
  return [r.status === 0 && existsSync(join(dir, "roadmap", "index.html")) && json.url === "https://claude.ai/artifact/abc", `exit ${r.status}, url ${json.url}`];
});

check("the journal hook tells the session the roadmap is stale when 00-ESTADO.md is written, and only then", () => {
  const dir = company("hook", ["00-ESTADO.md"]);
  const fire = (file) =>
    node([HOOK], {
      input: JSON.stringify({ hook_event_name: "PostToolUse", tool_name: "Edit", tool_input: { file_path: join(dir, "mapeo-Prueba hook", file) }, cwd: dir }),
      cwd: dir,
    });
  const estado = fire("00-ESTADO.md");
  const perfil = fire("00-PERFIL.md");
  const said = /additionalContext/.test(estado.stdout) && /roadmap/i.test(estado.stdout);
  return [estado.status === 0 && said && perfil.stdout.trim() === "", `estado: ${said}, perfil silent: ${perfil.stdout.trim() === ""}`];
});

check("the 00-ESTADO.md scaffold carries the tables the roadmap reads", () => {
  const t = readFileSync(join(ROOT, "scaffold", "company", "mapeo-empresa", "00-ESTADO.md"), "utf8");
  const ok = /^## Ruta de la guía de campo$/m.test(t) && /^## Sesiones$/m.test(t) && /^\*\*Roadmap del mapeo:\*\*/m.test(t);
  return [ok, ok ? "all three present" : "missing a section the tool reads"];
});

check("--board carries step ids, dates and counts, and nothing a person said", () => {
  const dir = company("board", ["00-ESTADO.md", "99-preguntas-abiertas.md"]);
  const [first, second] = METHOD.fieldGuide.steps;
  rewrite(docPath(dir, "board", "00-ESTADO.md"), (t) =>
    t
      .replace(/(## Ruta de la guía de campo[\s\S]*?\n\| ---[^\n]*\n)/, `$1| \`${first.id}\` | hecho | 1 |\n| \`${second.id}\` | omitido | 1 |\n`)
      .replace(/(## Sesiones[\s\S]*?\n\| ---[^\n]*\n)/, "$1| 2 | 2026-12-15 | Perfil | Dirección | 40 | SECRETO |\n| 1 | 2026-12-08 | Inicio | Dirección | 30 | SECRETO |\n| 3 | 2027-01-05 | Procesos | Ventas | 45 | SECRETO |\n")
  );
  const out = join(dir, "digest", "avance.json");
  const args = [TOOL, "--company", dir, "--date", "2026-12-20", "--board"];
  const printed = node(args);
  const wrote = node([...args, "--out", out]);
  const u = JSON.parse(printed.stdout);
  const allowed = ["cliente", "completo", "hecho", "en_curso", "omitido", "no_aplica", "sesion", "preguntas_abiertas"];
  const ids = new Set(METHOD.fieldGuide.steps.map((s) => s.id));
  const lists = ["hecho", "en_curso", "omitido", "no_aplica"].flatMap((k) => u[k] ?? []);
  const ok =
    wrote.status === 0 && readFileSync(out, "utf8") === printed.stdout && !/SECRETO|Dirección/.test(printed.stdout) &&
    Object.keys(u).every((k) => allowed.includes(k)) && lists.every((id) => ids.has(id)) && new Set(lists).size === lists.length &&
    u.completo === true && u.hecho.includes(first.id) && u.omitido.includes(second.id) &&
    u.sesion.fecha === "2026-12-15" && u.sesion.minutos === 40 && Number.isInteger(u.preguntas_abiertas);
  return [ok, printed.stdout.replace(/\s+/g, " ").slice(0, 300)];
});

check("--board never asks the board to erase everything", () => {
  const steps = [{ id: "a", state: "pending" }];
  const u = boardUpdate({ company: "X", date: "2026-12-20", stages: [{ steps }], history: [], nextSession: null, laterSessions: [] });
  return [!("completo" in u) && u.preguntas_abiertas === 0, JSON.stringify(u)];
});

let failed = 0;
mkdirSync(SANDBOX, { recursive: true });
for (const [name, fn] of cases) {
  let ok = false;
  let detail = "";
  try {
    [ok, detail] = fn();
  } catch (err) {
    detail = `threw: ${err.message}`;
  }
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  ->  ${detail}` : ""}`);
}
rmSync(SANDBOX, { recursive: true, force: true });
console.log("");
console.log(`${cases.length - failed}/${cases.length} passed`);
process.exit(failed ? 1 : 0);
