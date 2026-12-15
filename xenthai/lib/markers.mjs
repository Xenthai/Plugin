/**
 * The three states a field in a company document can be left in when it is not answered, written
 * into the document itself so the next session, the coverage tools and the roadmap all read the
 * same fact from the same place.
 *
 * - `pendiente`: nobody has asked yet. The scaffold's default.
 * - `omitido`: asked, and the person chose to skip it for now. Still owed, and re-offered in a later
 *   session rather than in the same one, which is the point of skipping.
 * - `no se sabe`: asked, and nobody at the company knows. Not owed by that person any more: it is a
 *   finding — a gap in what the company knows about itself — and it is attacked by requesting a
 *   document, deriving it from evidence or observing, never by asking the same person again.
 */
export const MARKER_WORDS = {
  pending: "pendiente",
  skipped: "omitido",
  unknown: "no se sabe",
};

/** Each marker as it is written in a document, e.g. `— omitido —`. */
export const MARKER_TEXT = Object.fromEntries(
  Object.entries(MARKER_WORDS).map(([key, word]) => [key, `— ${word} —`])
);

const pattern = (words, flags) =>
  new RegExp(`—\\s*(?:${words.map((w) => w.replace(/ /g, "\\s+")).join("|")})\\s*—`, flags);

/** A field that is still owed by someone: never asked, or skipped to be asked again later. */
export const OWED = pattern([MARKER_WORDS.pending, MARKER_WORDS.skipped], "");
export const OWED_ALL = pattern([MARKER_WORDS.pending, MARKER_WORDS.skipped], "g");

/** Any unanswered field, including the ones nobody at the company knows — a coverage gap. */
export const GAP = pattern(Object.values(MARKER_WORDS), "");
export const GAP_ALL = pattern(Object.values(MARKER_WORDS), "g");

/** A field nobody at the company could answer. */
export const UNKNOWN = pattern([MARKER_WORDS.unknown], "");

/** How many fields of a document's text sit in each state. */
export const countMarkers = (text) => {
  const count = (word) => (text.match(pattern([word], "g")) ?? []).length;
  return {
    pending: count(MARKER_WORDS.pending),
    skipped: count(MARKER_WORDS.skipped),
    unknown: count(MARKER_WORDS.unknown),
  };
};

/**
 * The fields of a document left in the state `re` matches, each named `section :: field` so it can
 * be read back to a person: the nearest `##`/`###` heading, then a table row's first cell or the
 * bold label in front of the marker. The `Esquema:` line is metadata and never a field.
 */
export const fieldLabels = (text, re) => {
  const labels = [];
  let section = "";
  for (const line of text.split(/\r?\n/)) {
    const heading = /^#{2,3}\s+(.*)$/.exec(line);
    if (heading) {
      section = heading[1].replace(GAP_ALL, "").replace(/[·\s]+$/, "").trim();
      continue;
    }
    if (!re.test(line) || /^\s*\*\*Esquema/.test(line)) continue;
    const row = /^\s*\|\s*([^|]+?)\s*\|/.exec(line);
    const bold = /^\s*\*\*([^*]+?):?\*\*/.exec(line);
    const bullet = /^\s*[-*]\s+(.*)$/.exec(line);
    const label = (row?.[1] ?? bold?.[1] ?? bullet?.[1] ?? "").replace(/\*/g, "").trim();
    if (!label || GAP.test(label)) continue;
    labels.push(section ? `${section} :: ${label}` : label);
  }
  return [...new Set(labels)];
};
