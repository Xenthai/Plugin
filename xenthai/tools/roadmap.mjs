#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readCompany } from "../lib/company.mjs";
import { OWED, UNKNOWN, countMarkers, fieldLabels } from "../lib/markers.mjs";
import { formatName } from "../lib/naming.mjs";
import {
  STORE_DOCUMENTS,
  familyDir,
  familyPattern,
  isFamily,
  resolveForCompany,
  toTemplatePath,
} from "../lib/store-layout.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const METHOD = JSON.parse(readFileSync(join(HERE, "..", "capabilities", "method", "method.json"), "utf8")).datasets;

const HELP = `Xenth AI roadmap — the mapping roadmap a company's direction reads, built from its own documents.

Reads the field guide (every stage and step, from the vendored method), the company's mapping
documents and the step and session tables in 00-ESTADO.md, and writes one self-contained HTML page
in es-MX: overall progress, every stage with its steps, the next short session's questions grouped
by the person who answers them, what was skipped to be asked again, and what nobody at the company
knows today. The page is a derived artefact for review: the markdown documents stay the source of
truth, and the page is rebuilt from them after every session and republished at the same address.

  node tools/roadmap.mjs [--company <dir>] [--out <file>] [--json] [--date <YYYY-MM-DD>]
                         [--platform windows|macos] [--board] [--help]

  --company <dir>   The engagement directory. Default: the bound company found from the cwd.
  --out <file>      Where to write the page. Default: <company>/roadmap/index.html.
  --json            Print the model the page is built from instead of writing the page.
  --board           Print the progress as the arguments of the Playbook connector's registrar_avance:
                    step ids by state, the last session's date and minutes, and how many questions
                    are open. No answer, name of a person or document. With --out, write it there.
  --date <date>     The date printed on the page. Default: today.
  --platform <p>    Marks the install step for the other operating system as not applicable.

A step that leaves a document is done when that document exists and owes no field; a step that
leaves nothing is done only when 00-ESTADO.md says so. Nothing is inferred from a conversation.

Exit 0 when the page (or the model) was produced. Exit 1 when no company is bound.
`;

/** Words the page uses for each step state, in the client's language. */
export const STATE_LABEL = {
  done: "Hecho",
  progress: "En curso",
  pending: "Pendiente",
  skipped: "Omitido",
  na: "No aplica",
};

/** The states 00-ESTADO.md's step table accepts, read in the client's own words. */
const RECORDED_STATE = {
  hecho: "done",
  pendiente: "pending",
  omitido: "skipped",
  "no aplica": "na",
  "en curso": "progress",
};

/** The longest a session is planned to run, so nobody answers tired (SESSION.md §6). */
export const SESSION_MINUTES = 45;

/** The most questions one session carries, whatever their estimated minutes add up to. */
export const SESSION_QUESTIONS = 12;

const cells = (line) => {
  const m = /^\s*\|(.+)\|\s*$/.exec(line);
  if (!m) return null;
  const parts = m[1].split("|").map((c) => c.trim());
  if (parts.every((c) => /^:?-{2,}:?$/.test(c))) return null;
  return parts;
};

/** The body rows of the table that follows `heading`, without its header row. */
const tableAfter = (text, heading) => {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => l.trim() === heading);
  if (start < 0) return [];
  const rows = [];
  let header = false;
  for (const line of lines.slice(start + 1)) {
    if (/^#{1,3}\s/.test(line)) break;
    if (!/^\s*\|/.test(line)) continue;
    const parts = cells(line);
    if (!parts) continue;
    if (!header) {
      header = true;
      continue;
    }
    rows.push(parts);
  }
  return rows;
};

const readText = (path) => (existsSync(path) ? readFileSync(path, "utf8") : null);

/** The step states recorded by hand in 00-ESTADO.md, keyed by field-guide step id. */
export const recordedSteps = (estado) => {
  const states = {};
  if (!estado) return states;
  for (const [id, state, session] of tableAfter(estado, "## Ruta de la guía de campo")) {
    const key = RECORDED_STATE[(state ?? "").toLowerCase().trim()];
    if (!id || OWED.test(id) || !key) continue;
    states[id.replace(/`/g, "").trim()] = { state: key, session: session || null };
  }
  return states;
};

/** The sessions table of 00-ESTADO.md, oldest first. */
export const recordedSessions = (estado) =>
  estado
    ? tableAfter(estado, "## Sesiones")
        .filter((r) => r[0] && !OWED.test(r[0]))
        .map(([n, date, stage, who, minutes, left]) => ({ n, date, stage, who, minutes, left }))
    : [];

/**
 * Whether a document a step leaves is finished: it exists, and owes no field. A family or a
 * directory counts once it holds one real instance and none of its instances owes a field.
 */
const leaveState = (root, companyName, storePath) => {
  const template = toTemplatePath(storePath);
  if (template === ".company.json") return existsSync(join(root, ".company.json")) ? "done" : "pending";
  if (template === "journal/") return existsSync(join(root, "journal")) ? "done" : "pending";
  if (isFamily(template)) {
    const dir = join(root, ...familyDir(template, companyName).split("/"));
    if (!existsSync(dir)) return "pending";
    const pattern = template.endsWith("/") ? null : familyPattern(template);
    const files = readdirSync(dir).filter((f) => (pattern ? pattern.test(f) : f !== "README.md"));
    if (!files.length) return "pending";
    if (!pattern) return "done";
    return files.some((f) => OWED.test(readFileSync(join(dir, f), "utf8"))) ? "progress" : "done";
  }
  const text = readText(join(root, ...resolveForCompany(template, companyName).split("/")));
  if (text === null) return "pending";
  return OWED.test(text) ? "progress" : "done";
};

const stepState = (root, companyName, step, recorded, platform) => {
  if (recorded[step.id]) return recorded[step.id].state;
  if (platform && step.platforms?.length && !step.platforms.includes(platform)) return "na";
  if (!step.leaves?.length) return "pending";
  const states = step.leaves.map((l) => leaveState(root, companyName, l));
  if (states.every((s) => s === "done")) return "done";
  return states.some((s) => s !== "pending") ? "progress" : "pending";
};

/** The open questions of 99-preguntas-abiertas.md, grouped by the role that answers them. */
export const openQuestions = (text) => {
  if (!text) return [];
  const groups = [];
  let current = null;
  let inRoles = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^##\s/.test(line)) {
      inRoles = /^##\s+Por persona/i.test(line);
      current = null;
      continue;
    }
    if (!inRoles) continue;
    const role = /^###\s+(.*)$/.exec(line);
    if (role) {
      const name = role[1].replace(/[*()]/g, "").replace(/\s*rol\s*$/i, "").trim();
      current = OWED.test(name) ? null : { role: name, minutes: null, questions: [] };
      if (current) groups.push(current);
      continue;
    }
    if (!current) continue;
    const time = /\*\*Tiempo estimado:\*\*\s*~?\s*(\d+)/i.exec(line);
    if (time) current.minutes = Number(time[1]);
    const parts = cells(line);
    if (!parts || /^Pregunta/i.test(parts[0])) continue;
    const [question, unlocks, how] = parts;
    if (!question || OWED.test(question)) continue;
    current.questions.push({ question, unlocks: unlocks || null, how: how || null });
  }
  return groups.filter((g) => g.questions.length);
};

/**
 * The next session: the first role's questions, cut to what fits in one short session. The rest of
 * that role's questions and every other role become the sessions after it, so the page always shows
 * a session that can actually be held rather than everything at once.
 */
export const planSessions = (groups) => {
  const sessions = [];
  for (const g of groups) {
    const per = g.minutes && g.questions.length ? g.minutes / g.questions.length : 4;
    for (let i = 0; i < g.questions.length; ) {
      const fit = Math.max(1, Math.min(SESSION_QUESTIONS, Math.floor(SESSION_MINUTES / per)));
      const questions = g.questions.slice(i, i + fit);
      sessions.push({ role: g.role, minutes: Math.min(SESSION_MINUTES, Math.ceil(per * questions.length)), questions });
      i += fit;
    }
  }
  return sessions;
};

const archetypeOf = (perfil) => {
  if (!perfil) return null;
  const row = perfil.split(/\r?\n/).find((l) => /^\|\s*Arquetipo asignado\s*\|/i.test(l));
  const value = row ? cells(row)?.[1] ?? "" : "";
  const letter = /\b([A-F])\b/.exec(value)?.[1];
  const found = METHOD.archetypes.archetypes.find((a) => a.letter === letter);
  if (!found) return null;
  const support = perfil.split(/\r?\n/).find((l) => /^\|\s*Actividades de apoyo/i.test(l));
  const supportValue = support ? cells(support)?.[1] : null;
  return {
    letter: found.letter,
    name: found.name,
    oneLiner: found.oneLiner,
    criticalProcesses: found.criticalProcesses,
    support: supportValue && !OWED.test(supportValue) ? supportValue : null,
  };
};

const linkOf = (estado) => {
  const line = estado?.split(/\r?\n/).find((l) => /^\*\*Roadmap del mapeo:\*\*/.test(l));
  const url = line && /(https:\/\/\S+)/.exec(line)?.[1];
  return url ?? null;
};

/** Every field of every store document left as skipped or unknown, with the document it lives in. */
const markedFields = (root, companyName) => {
  const skipped = [];
  const unknown = [];
  const skippedOnly = /—\s*omitido\s*—/;
  const visit = (rel, text) => {
    const counts = countMarkers(text);
    const doc = rel.split("/").pop().replace(/\.md$/, "");
    if (counts.skipped) for (const f of fieldLabels(text, skippedOnly)) skipped.push({ document: doc, field: f });
    if (counts.unknown) for (const f of fieldLabels(text, UNKNOWN)) unknown.push({ document: doc, field: f });
  };
  for (const d of STORE_DOCUMENTS) {
    if (d.family) {
      if (d.templatePath.endsWith("/")) continue;
      const dir = join(root, ...familyDir(d.templatePath, companyName).split("/"));
      if (!existsSync(dir)) continue;
      const pattern = familyPattern(d.templatePath);
      for (const f of readdirSync(dir).filter((x) => pattern.test(x))) visit(f, readFileSync(join(dir, f), "utf8"));
      continue;
    }
    const resolved = resolveForCompany(d.templatePath, companyName);
    const text = readText(join(root, ...resolved.split("/")));
    if (text) visit(resolved, text);
  }
  return { skipped, unknown };
};

/**
 * The one thing an engagement owes next, so a session can open with it instead of waiting for
 * somebody to remember to ask. A written session wins over the field guide, because its questions
 * came from the gaps in this company's own documents. Otherwise it is the first step nobody has
 * done, and a skipped step comes back only once nothing else is open: offering it again right away
 * would undo the skip.
 */
export const nextStep = ({ stages, nextSession }) => {
  if (nextSession) {
    return { kind: "session", role: nextSession.role, minutes: nextSession.minutes, questions: nextSession.questions.length };
  }
  const steps = stages.flatMap((s) => s.steps.map((step) => ({ ...step, stage: s.name })));
  const open = steps.find((s) => s.state === "pending" || s.state === "progress") ?? steps.find((s) => s.state === "skipped");
  if (!open) return null;
  const { executor } = METHOD.fieldGuide.steps.find((s) => s.id === open.id);
  return { kind: "step", id: open.id, title: open.title, stage: open.stage, skill: executor?.kind === "skill" ? executor.ref : null };
};

/** The whole roadmap as data: what the page shows, and what `--json` prints. */
export const buildModel = ({ root, companyName, date, platform = null }) => {
  const mapeo = (file) => join(root, ...resolveForCompany(`mapeo-empresa/${file}`, companyName).split("/"));
  const estado = readText(mapeo("00-ESTADO.md"));
  const recorded = recordedSteps(estado);
  const stages = [...METHOD.fieldGuide.stages]
    .sort((a, b) => a.order - b.order)
    .map((stage) => {
      const steps = METHOD.fieldGuide.steps
        .filter((s) => s.stage === stage.id)
        .sort((a, b) => a.order - b.order)
        .map((s) => ({
          id: s.id,
          title: s.title,
          participants: s.participants ?? [],
          state: stepState(root, companyName, s, recorded, platform),
          session: recorded[s.id]?.session ?? null,
        }));
      const counted = steps.filter((s) => s.state !== "na");
      const done = counted.filter((s) => s.state === "done").length;
      return { id: stage.id, name: stage.name, when: stage.when, chapter: stage.chapter, steps, done, total: counted.length };
    });
  const total = stages.reduce((n, s) => n + s.total, 0);
  const done = stages.reduce((n, s) => n + s.done, 0);
  const current = stages.find((s) => s.done < s.total) ?? null;
  const sessions = planSessions(openQuestions(readText(mapeo("99-preguntas-abiertas.md"))));
  const { skipped, unknown } = markedFields(root, companyName);
  return {
    company: companyName,
    date,
    url: linkOf(estado),
    progress: { done, total, percent: total ? Math.round((done / total) * 100) : 0 },
    currentStage: current ? current.id : null,
    stages,
    nextSession: sessions[0] ?? null,
    nextStep: nextStep({ stages, nextSession: sessions[0] ?? null }),
    laterSessions: sessions.slice(1).map((s) => ({ role: s.role, minutes: s.minutes, count: s.questions.length })),
    skipped,
    unknown,
    archetype: archetypeOf(readText(mapeo("00-PERFIL.md"))),
    history: recordedSessions(estado),
  };
};

/** The list of `registrar_avance` each step state goes in. A pending step is simply left out. */
const BOARD_STATE = { done: "hecho", progress: "en_curso", skipped: "omitido", na: "no_aplica" };

/**
 * The model as the arguments of the Playbook connector's `registrar_avance`. Only ids, dates and
 * counts, because it leaves the company's store for the practice's. `completo` makes the board drop
 * what these documents no longer say, so it is absent while no step has a state: the board refuses
 * to erase everything.
 */
export const boardUpdate = (m) => {
  const steps = {};
  for (const { id, state } of m.stages.flatMap((s) => s.steps)) {
    if (BOARD_STATE[state]) (steps[BOARD_STATE[state]] ??= []).push(id);
  }
  const held = m.history.filter((h) => /^\d{4}-\d{2}-\d{2}$/.test(h.date ?? "") && h.date <= m.date).map((h) => ({ fecha: h.date, minutos: Number.parseInt(h.minutes, 10) }));
  const last = held.sort((a, b) => a.fecha.localeCompare(b.fecha)).at(-1);
  return {
    cliente: m.company,
    ...(Object.keys(steps).length && { completo: true }),
    ...steps,
    ...(last && { sesion: last.minutos > 0 ? last : { fecha: last.fecha } }),
    preguntas_abiertas: (m.nextSession?.questions.length ?? 0) + m.laterSessions.reduce((n, s) => n + s.count, 0),
  };
};

/**
 * The few field-guide titles that name a slash command or a package, reworded for the direction,
 * who never sees the plugin's vocabulary. Matched by the command named, not by step id, so a
 * renumbered field guide keeps the wording; a command not listed falls back to a neutral phrase.
 */
const PLAIN_COMMAND = {
  "plugin-setup": "Revisar la lista de arranque",
  "company-new": "Dar de alta la empresa y su carpeta en Drive",
  "plugin-doctor": "Verificar que la instalación funciona",
};

/** A step's title as the direction reads it. */
export const plainTitle = (title) => {
  const command = /^Correr \/xenthai:(\S+)$/.exec(title);
  if (command) return PLAIN_COMMAND[command[1]] ?? "Paso técnico de la instalación";
  return title.replace(/\bxenthai@xenthai\b/, "de Xenth AI");
};

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const fieldText = (f) => f.field.replace(/\s*::\s*/, " · ");

const CSS = `
:root{--ink:#16181d;--muted:#5b6170;--line:#e4e6eb;--bg:#f7f8fa;--card:#fff;--accent:#2f5bea;--done:#1f8a4c;--progress:#b7791f;--skipped:#8a5cf6;--na:#9aa0ac}
*{box-sizing:border-box}body{margin:0;font:15px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink);background:var(--bg)}
main{max-width:980px;margin:0 auto;padding:28px 20px 64px}
h1{font-size:26px;margin:0 0 4px}h2{font-size:18px;margin:36px 0 12px}h3{font-size:15px;margin:0}
.sub{color:var(--muted);margin:0}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:18px 20px}
.hero{display:grid;grid-template-columns:1fr auto;gap:16px;align-items:center;margin-top:20px}
.big{font-size:40px;font-weight:700;font-variant-numeric:tabular-nums}
.bar{height:8px;background:var(--line);border-radius:99px;overflow:hidden;margin-top:10px}.bar>i{display:block;height:100%;background:var(--accent)}
.stages{display:grid;gap:10px}
details.stage{background:var(--card);border:1px solid var(--line);border-radius:12px}
details.stage>summary{list-style:none;cursor:pointer;padding:14px 18px;display:grid;grid-template-columns:28px 1fr auto;gap:12px;align-items:center}
details.stage>summary::-webkit-details-marker{display:none}
details.stage[open]>summary{border-bottom:1px solid var(--line)}
.num{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-size:13px;font-weight:600;background:var(--bg);border:1px solid var(--line)}
.stage.is-done .num{background:var(--done);border-color:var(--done);color:#fff}
.stage.is-current{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.stage.is-current .num{background:var(--accent);border-color:var(--accent);color:#fff}
.meta{color:var(--muted);font-size:13px}
.count{font-size:13px;color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap}
ul.steps{list-style:none;margin:0;padding:6px 18px 14px}
ul.steps li{display:grid;grid-template-columns:1fr auto;gap:12px;padding:8px 0;border-bottom:1px dashed var(--line)}
ul.steps li:last-child{border-bottom:0}
.chip{font-size:12px;padding:2px 8px;border-radius:99px;border:1px solid currentColor;white-space:nowrap;align-self:start}
.s-done{color:var(--done)}.s-progress{color:var(--progress)}.s-pending{color:var(--muted)}.s-skipped{color:var(--skipped)}.s-na{color:var(--na)}
ol.qs{margin:8px 0 0;padding-left:22px}ol.qs li{margin:6px 0}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
table{width:100%;border-collapse:collapse;font-size:14px}th,td{text-align:left;padding:8px 6px;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--muted);font-weight:600}
.empty{color:var(--muted);font-style:italic}
@media (max-width:640px){.hero,.grid2{grid-template-columns:1fr}.big{font-size:32px}}
`;

/** The artifact's name, in the one naming structure every artifact of this plugin takes. */
export const roadmapTitle = (company) =>
  company ? formatName({ company, type: "Web", name: "Roadmap del mapeo" }) : "Roadmap del mapeo";

/** The page itself: one self-contained es-MX document, written for the company's direction. */
export const renderHtml = (m) => {
  const name = m.company ?? "la empresa";
  const stageHtml = m.stages
    .map((s, i) => {
      const cls = s.total && s.done === s.total ? "is-done" : s.id === m.currentStage ? "is-current" : "";
      const steps = s.steps
        .map(
          (st) =>
            `<li><span>${esc(plainTitle(st.title))}${st.participants.length ? `<br><span class="meta">${esc(st.participants.join(", "))}</span>` : ""}</span><span class="chip s-${st.state}">${STATE_LABEL[st.state]}</span></li>`
        )
        .join("");
      return `<details class="stage ${cls}"${s.id === m.currentStage ? " open" : ""}><summary><span class="num">${i + 1}</span><span><h3>${esc(s.name)}</h3><span class="meta">${esc(s.when)}</span></span><span class="count">${s.done} de ${s.total}</span></summary><ul class="steps">${steps}</ul></details>`;
    })
    .join("");
  const current = m.stages.find((s) => s.id === m.currentStage);
  const next = m.nextSession
    ? `<div class="card"><h3>Con: ${esc(m.nextSession.role)} · unos ${m.nextSession.minutes} minutos</h3><ol class="qs">${m.nextSession.questions.map((q) => `<li>${esc(q.question)}</li>`).join("")}</ol>${
        m.laterSessions.length
          ? `<p class="meta" style="margin-top:12px">Después: ${m.laterSessions.map((s) => `${esc(s.role)} (${s.count} preguntas, ~${s.minutes} min)`).join(" · ")}</p>`
          : ""
      }</div>`
    : `<div class="card empty">Todavía no hay preguntas preparadas para la siguiente sesión. Se escriben al cerrar la sesión en curso.</div>`;
  const list = (items, empty) =>
    items.length
      ? `<ul>${items.map((f) => `<li>${esc(fieldText(f))} <span class="meta">(${esc(f.document)})</span></li>`).join("")}</ul>`
      : `<p class="empty">${empty}</p>`;
  const arch = m.archetype
    ? `<div class="card"><h3>${esc(m.archetype.letter)} · ${esc(m.archetype.name)}</h3><p class="sub">${esc(m.archetype.oneLiner)}</p><p style="margin:10px 0 0"><strong>Procesos que el mapeo busca primero:</strong> ${esc(m.archetype.criticalProcesses.join(", "))}.</p>${
        m.archetype.support ? `<p style="margin:6px 0 0"><strong>Actividades de apoyo a no olvidar:</strong> ${esc(m.archetype.support)}</p>` : ""
      }</div>`
    : `<div class="card empty">El tipo de negocio se define en la etapa "Perfil y arquetipo". A partir de ahí, las preguntas se ajustan a su giro.</div>`;
  const history = m.history.length
    ? `<table><thead><tr><th>#</th><th>Fecha</th><th>Etapa</th><th>Con quién</th><th>Minutos</th><th>Qué quedó</th></tr></thead><tbody>${m.history
        .map((h) => `<tr><td>${esc(h.n)}</td><td>${esc(h.date)}</td><td>${esc(h.stage)}</td><td>${esc(h.who)}</td><td>${esc(h.minutes)}</td><td>${esc(h.left)}</td></tr>`)
        .join("")}</tbody></table>`
    : `<p class="empty">Aún no se registra ninguna sesión.</p>`;
  return `<!DOCTYPE html>
<html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(roadmapTitle(m.company))}</title><style>${CSS}</style></head>
<body><main>
<h1>Roadmap del mapeo · ${esc(name)}</h1>
<p class="sub">Actualizado el ${esc(m.date)}. Esta página se rehace después de cada sesión a partir de los documentos del mapeo.</p>
<section class="card hero"><div><strong>${current ? `Etapa actual: ${esc(current.name)}` : "Mapeo completo"}</strong><div class="bar"><i style="width:${m.progress.percent}%"></i></div><p class="meta" style="margin:8px 0 0">${m.progress.done} de ${m.progress.total} pasos terminados</p></div><div class="big">${m.progress.percent}%</div></section>
<h2>Próxima sesión</h2>${next}
<h2>Su tipo de negocio</h2>${arch}
<div class="grid2"><section><h2>Para retomar</h2><p class="meta">Preguntas que se dejaron para otra sesión.</p>${list(m.skipped, "Nada pendiente de retomar.")}</section>
<section><h2>Lo que hoy no se sabe</h2><p class="meta">Datos que nadie en la empresa tiene hoy. No se vuelven a preguntar: se buscan en documentos, sistemas u observando el trabajo, y cada uno ya es un hallazgo.</p>${list(m.unknown, "Sin huecos de información registrados.")}</section></div>
<h2>Las etapas</h2><div class="stages">${stageHtml}</div>
<h2>Sesiones realizadas</h2><div class="card">${history}</div>
</main></body></html>
`;
};

const parseArgs = (argv) => {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith("--")) continue;
    const key = argv[i].slice(2);
    args[key] = ["json", "board", "help"].includes(key) ? true : (argv[++i] ?? "");
  }
  return args;
};

const main = () => {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    process.stdout.write(HELP);
    process.exit(0);
  }
  const ctx = args.company
    ? { ok: true, root: args.company, company: readCompany(args.company).company ?? null }
    : readCompany();
  if (!ctx.ok) {
    process.stderr.write(`no company bound (${ctx.reason}). Pass --company <dir> or run inside an engagement folder.\n`);
    process.exit(1);
  }
  const date = args.date || new Date().toISOString().slice(0, 10);
  const platform = ["windows", "macos"].includes(args.platform) ? args.platform : null;
  const model = buildModel({ root: ctx.root, companyName: ctx.company?.name ?? null, date, platform });
  if (args.board) {
    const body = `${JSON.stringify(boardUpdate(model), null, 2)}\n`;
    if (!args.out) {
      process.stdout.write(body);
      process.exit(0);
    }
    mkdirSync(dirname(args.out), { recursive: true });
    writeFileSync(args.out, body);
    process.stdout.write(`${args.out}\n`);
    process.exit(0);
  }
  if (args.json) {
    process.stdout.write(JSON.stringify(model, null, 2) + "\n");
    process.exit(0);
  }
  const out = args.out || join(ctx.root, "roadmap", "index.html");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, renderHtml(model));
  process.stdout.write(`${out}\n${model.progress.percent}% · ${model.progress.done} de ${model.progress.total} pasos · etapa actual: ${model.currentStage ?? "ninguna"}\n`);
  process.exit(0);
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
