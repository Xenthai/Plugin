#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { extname } from "node:path";

/**
 * Words whose loss turns a sentence into its opposite. A cut that removes one of these is refused
 * outright, because the result is still made only of words the person said and reads as faithful.
 */
const NEGATION =
  /(?:^| )(no|nunca|jamás|nada|nadie|ningún|ninguno|ninguna|ningunos|ningunas|tampoco|ni|sin|excepto|salvo|apenas)(?= |$)/;

/** A piece of a cut quote shorter than this matches almost anywhere, so finding it proves nothing. */
const MIN_PIECE_WORDS = 2;

/** Text formats only: a `.docx` or a PDF read as UTF-8 yields noise that no quote would ever match. */
const SOURCE_TYPES = new Set([".txt", ".md", ".vtt", ".srt"]);

const CUT = /\s*(?:\[\s*(?:\.{3}|…)\s*\]|\(\s*(?:\.{3}|…)\s*\)|\.{3}|…)\s*/;
const MARKER = /en sus palabras/i;
const UNFILLED = /^—\s*(pendiente|omitido|no se sabe)\s*—/i;

/** Case, punctuation and spacing are the transcriber's; the words are the speaker's. */
const words = (text) =>
  text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Drops accents and keeps `ñ`, so *trabajó* meets *trabajo* while *año* never meets *ano*. */
const unaccented = (text) =>
  text
    .replace(/ñ/g, "\u0001")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\u0001/g, "ñ");

/**
 * The words of a transcript, without what a recorder adds around them: caption numbers, cue times,
 * leading timestamps and voice tags would otherwise sit in the middle of a sentence. A speaker's
 * name is left in, so a quote stitched across two people is not found.
 */
export const transcriptWords = (src) =>
  words(
    src
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .filter((line) => !/-->/.test(line) && !/^\s*\d+\s*$/.test(line) && !/^WEBVTT/.test(line))
      .map((line) =>
        line
          .replace(/<[^>]*>/g, " ")
          .replace(/^\s*(?:\*\*)?[[(]?\d{1,2}(?::\d{2}){1,2}(?:[.,]\d+)?[\])]?(?:\*\*)?(?=\s|$)/, " ")
      )
      .join("\n")
  );

/**
 * One session of the interview record, by a fragment of its heading. The record accumulates every
 * session of an engagement and a transcript covers one, so checking the whole file against it would
 * report every other session's quotes as invented.
 */
export const session = (src, fragment) => {
  const found = src.split(/^(?=#{1,3} )/m).filter((part) => {
    const heading = part.split(/\r?\n/, 1)[0];
    return /^### /.test(heading) && heading.toLowerCase().includes(fragment.toLowerCase());
  });
  if (found.length !== 1) throw new Error(`${found.length} sessions match "${fragment}"; name exactly one`);
  return found[0];
};

/**
 * The quotes of a document: each paragraph of the block quote that follows a line saying *en sus
 * palabras*. A line opening with a dash is who said it, and an unfilled marker is not a quote.
 */
export const quotesIn = (src) => {
  const quotes = [];
  let open = false;
  let current = [];
  const close = () => {
    if (current.length) quotes.push(current.join(" "));
    current = [];
  };
  for (const line of src.split(/\r?\n/)) {
    const quoted = /^\s*>\s?(.*)$/.exec(line);
    if (quoted && open) {
      const text = quoted[1].trim();
      if (!text || UNFILLED.test(text) || /^[—–-]/.test(text)) close();
      else current.push(text);
      continue;
    }
    close();
    if (line.trim()) open = MARKER.test(line);
  }
  close();
  return quotes;
};

/**
 * Where the pieces of a quote occur in order, taking the tightest span. The first occurrence of a
 * common opening can be minutes away from the sentence quoted, and would report a cut nobody made.
 */
const locate = (pieces, haystack) => {
  let best = null;
  const text = ` ${haystack} `;
  for (let start = text.indexOf(` ${pieces[0]} `); start !== -1; start = text.indexOf(` ${pieces[0]} `, start + 1)) {
    let end = start + pieces[0].length + 1;
    const gaps = [];
    for (const piece of pieces.slice(1)) {
      const at = text.indexOf(` ${piece} `, end);
      if (at === -1) return best;
      gaps.push(text.slice(end, at).trim());
      end = at + piece.length + 1;
    }
    if (!best || end - start < best.length) {
      best = { length: end - start, gaps, before: text.slice(0, start).trim().split(" ").pop() };
    }
  }
  return best;
};

/** One quote against the transcripts: `problem` fails the run, `warning` asks a person to look. */
export const checkQuote = (quote, sources) => {
  const pieces = quote.split(CUT).map(words).filter(Boolean);
  if (!pieces.length) return { problem: "holds no words" };
  if (pieces.length > 1 && pieces.some((p) => p.split(" ").length < MIN_PIECE_WORDS)) {
    return { problem: "a piece of this cut quote is too short to verify" };
  }
  let warning;
  let hit = sources.map((s) => locate(pieces, s)).find(Boolean);
  if (!hit) {
    hit = sources.map((s) => locate(pieces.map(unaccented), unaccented(s))).find(Boolean);
    if (!hit) return { problem: "not in the transcript, word for word" };
    warning = "matches only without accents, which can change who did it or when";
  }
  const dropped = hit.gaps.map((g) => NEGATION.exec(g)?.[1]).find(Boolean);
  if (dropped) return { problem: `the cut drops "${dropped}"; quote the two parts separately` };
  if (NEGATION.test(hit.before)) warning = `starts right after "${hit.before}"; check that it still means the same`;
  return { warning };
};

const HELP = `Xenth AI quotes — whether what a document says a person said is in the transcript.

  node tools/quotes.mjs <document.md> --source <transcript> [--source <transcript> ...]
                        [--session "<part of the ### heading>"] [--json]

Reads the block quotes under a line that says "en sus palabras", as 04-evidencia/ENTREVISTAS.md
has them, and looks for each one word for word. Case, punctuation and timestamps are ignored. A cut
is written ... or [...], and a cut that drops a negation fails.

Transcripts are .txt, .md, .vtt or .srt. They are read where they are and never copied.

Exit 0 when every quote is there, 1 when one is not, 2 when nothing could be checked.

It cannot see who said the line, a comma that changes it ("no, lo hacemos"), a transcription error,
or whether the quote is fair to what the person meant. A person still reads those.`;

const refuse = (message) => {
  process.stderr.write(`${message}\n`);
  process.exit(2);
};

const read = (path) => {
  try {
    return readFileSync(path, "utf8");
  } catch (err) {
    return refuse(`cannot read ${path}: ${err.code}`);
  }
};

const main = () => {
  const argv = process.argv.slice(2);
  if (argv.includes("--help") || argv.includes("-h")) {
    process.stdout.write(`${HELP}\n`);
    process.exit(0);
  }
  const sources = [];
  const documents = [];
  let fragment = null;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--json") json = true;
    else if (arg === "--source" || arg === "--session") {
      const value = argv[++i];
      if (!value || value.startsWith("--")) refuse(`${arg} needs a value`);
      if (arg === "--source") sources.push(value);
      else fragment = value;
    } else if (arg.startsWith("--")) refuse(`unknown option ${arg}`);
    else documents.push(arg);
  }
  if (documents.length !== 1 || !sources.length) refuse("give one document and at least one --source; see --help");

  const transcripts = sources.map((path) => {
    if (!SOURCE_TYPES.has(extname(path).toLowerCase())) {
      refuse(`${path}: export the transcript as text first (${[...SOURCE_TYPES].join(", ")})`);
    }
    return transcriptWords(read(path)) || refuse(`${path}: the transcript is empty`);
  });

  let text = read(documents[0]);
  if (fragment !== null) {
    try {
      text = session(text, fragment);
    } catch (err) {
      refuse(`${documents[0]}: ${err.message}`);
    }
  }
  const quotes = quotesIn(text);
  if (!quotes.length) refuse(`${documents[0]}: no quotes under "en sus palabras", so nothing was checked`);

  const results = quotes.map((quote) => ({ quote, ...checkQuote(quote, transcripts) }));
  const failed = results.filter((r) => r.problem).length;
  if (json) process.stdout.write(`${JSON.stringify({ checked: results.length, failed, results }, null, 2)}\n`);
  else {
    for (const { quote, problem, warning } of results) {
      if (problem ?? warning) {
        const shown = quote.length > 80 ? `${quote.slice(0, 80)}…` : quote;
        process.stdout.write(`${problem ? "FAIL" : "LOOK"}  ${problem ?? warning}\n      > ${shown}\n`);
      }
    }
    process.stdout.write(`${results.length - failed}/${results.length} quotes are in the transcript\n`);
  }
  process.exit(failed ? 1 : 0);
};

if (process.argv[1]?.endsWith("quotes.mjs")) main();
