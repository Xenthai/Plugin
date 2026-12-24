import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readCompany, isInside, isPersonal, storeLabel } from "../lib/company.mjs";
import { record } from "../lib/journal.mjs";

/**
 * Connector methods that write, for every store provider the plugin knows. Matched by trailing
 * method name because a connector's server id is a per-install uuid; only the method name is
 * stable across installs. The union is deliberate: an unbound write must be vetoed whatever the
 * provider, and with no manifest there is nothing to say which provider it is. Google Drive's names
 * come first; the `sharepoint_*` names are the Microsoft 365 connector's, which cover OneDrive
 * despite the prefix.
 */
const STORE_WRITE =
  /__(create_file|copy_file|update_file|share_file|trash_file|upload_file|sharepoint_(?:upload_file|update_file|create_folder|rename_item|move_item|copy_item|delete_item))$/;

/**
 * The write tools of the Google Docs, Sheets and Slides connectors. They change a file the person
 * already has, and people use them for work that belongs to no company, so with nothing bound they
 * are warned about and never vetoed (decision 43).
 */
const DOCUMENT_WRITE =
  /__(update_doc|update_presentation|update_spreadsheet|update_values|update_formulas|append_values|batch_clear_values|insert_dimension|copy_sheet_to_another_spreadsheet)$/;

/**
 * Local file-writing tools whose target must stay inside the engagement directory. Bash is absent
 * on purpose and that absence is the guard's largest hole: a shell redirect writes anywhere. The
 * agreed compromise is policy plus audit — skills forbid shell writes to company material, and the
 * journal extracts the paths a command touches so a violation is at least visible.
 */
const LOCAL_WRITE = new Set(["Write", "Edit", "NotebookEdit"]);

const readEvent = async () => {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  return raw ? JSON.parse(raw) : {};
};

/**
 * Vetoes the call. Exit code 2 is the only value Claude Code treats as a veto on PreToolUse, and
 * the reason goes to stderr so the operator reads it verbatim.
 *
 * Only two things are ever vetoed, and neither needs a list to maintain: a store write with no
 * company bound, and a local write outside the bound company's directory. Everything else that is
 * sensitive but reversible is recorded and announced, never blocked — a guard that interrupts
 * often is one the operator learns to click through.
 */
const block = (title, lines) => {
  process.stderr.write(["", `XENTH AI — WRITE BLOCKED: ${title}`, "", ...lines.map((l) => "  " + l), ""].join("\n") + "\n");
  process.exit(2);
};

/**
 * Announces without deciding anything. It travels as JSON because nobody sees the stderr of a hook
 * that exits 0: `systemMessage` is what the person reads, and `additionalContext` what Claude reads.
 */
const notice = (forPerson, forClaude) =>
  process.stdout.write(
    JSON.stringify({
      systemMessage: `XENTH AI — ${forPerson}`,
      hookSpecificOutput: { hookEventName: "PreToolUse", additionalContext: `XENTH AI — ${forClaude}` },
    })
  );

/**
 * Whether this is the first time the session is warned. A warning on every cell written is one the
 * person stops reading. A marker that cannot be written, for any reason but already existing, warns.
 */
const firstWarning = (sessionId) => {
  const key = createHash("sha256").update(String(sessionId ?? "")).digest("hex").slice(0, 16);
  try {
    writeFileSync(join(tmpdir(), `xenthai-unbound-${key}`), "", { flag: "wx" });
    return true;
  } catch (err) {
    return err?.code !== "EEXIST";
  }
};

const main = async () => {
  const event = await readEvent();
  const tool = event.tool_name ?? "";
  const input = event.tool_input ?? {};

  const isStoreWrite = STORE_WRITE.test(tool);
  const isLocalWrite = LOCAL_WRITE.has(tool);
  const isDocumentWrite = DOCUMENT_WRITE.test(tool);
  if (!isStoreWrite && !isLocalWrite && !isDocumentWrite) return;

  const ctx = readCompany(event.cwd ?? process.cwd());

  if (isStoreWrite && !ctx.ok) {
    block("this session is not bound to a store", [
      `Tool:   ${tool}`,
      `Reason: ${ctx.reason}`,
      "",
      "Writing to a store requires a .company.json in the working directory tree. It declares a",
      'client\'s store, or your own with "kind": "personal" — the veto is the same either way and',
      "only the absence of a binding is refused.",
      "Open the right folder and try again.",
    ]);
  }

  if (!ctx.ok) {
    if (isDocumentWrite && firstWarning(event.session_id)) {
      notice(
        "no hay ninguna empresa abierta en esta sesión, así que este cambio no queda en la bitácora de ninguna. Si es trabajo de un cliente, abra primero su carpeta.",
        `no company is bound (${ctx.reason}) and this call edits a Google document. The call was allowed. If the document belongs to a client, say so and ask the operator to open that company's folder; otherwise carry on. This is said once per session.`
      );
    }
    return;
  }
  const { company, root } = ctx;

  if (isStoreWrite && /__share_file$/.test(tool)) {
    const email = typeof input.emailAddress === "string" ? input.emailAddress.trim() : "";
    const isPublic = input.permissionId === "anyoneWithLink";
    const recipient = isPublic ? "ANYONE WITH THE LINK" : email || (input.chatSpaceId ? "a Google Chat space" : "an unnamed recipient");
    const whose = isPersonal(company) ? `your own material in ${company.name}` : `${company.name}'s material`;
    const whoseEs = isPersonal(company) ? `su propio material de ${company.name}` : `material de ${company.name}`;
    const recipientEs = isPublic ? "CUALQUIER PERSONA CON EL ENLACE" : email || (input.chatSpaceId ? "un espacio de Google Chat" : "un destinatario sin nombre");
    notice(
      `se comparte ${whoseEs} con ${recipientEs} (${input.role ?? "?"}). Queda en la bitácora.`,
      `sharing ${whose} with ${recipient} as ${input.role ?? "?"}. Recorded in the journal.`
    );
    record(
      {
        event: "ai_action",
        tool,
        target: { fileId: input.fileId ?? null, role: input.role ?? null },
        why: "share requested",
        detail: isPublic ? "recipient: anyone with the link" : `recipient domain: ${email.includes("@") ? email.split("@")[1] : "unknown"}`,
      },
      event
    );
  }

  if (isLocalWrite) {
    const path = input.file_path ?? input.path ?? input.notebook_path;
    if (typeof path === "string" && !isInside(root, path)) {
      block("write outside the bound store's directory", [
        `Bound store:  ${storeLabel(company)}`,
        `Directory:    ${root}`,
        `Target path:  ${path}`,
        "",
        "This session is bound to a store, so it does not write outside its folder.",
      ]);
    }
  }
};

/**
 * Fails CLOSED on a decided mismatch and OPEN on an undecidable one. A bug here must not brick
 * every tool call in every session, so an internal error lets the call through — and records it,
 * because a guard that silently stops guarding is the worst of both worlds.
 */
main().catch((err) => {
  try {
    record({ event: "guard_error", result: "error", why: "company guard failed internally", detail: String(err && err.message).slice(0, 300) });
  } catch {}
  process.stderr.write("Xenth AI — the company guard could not evaluate this call and let it through. It was recorded in the journal.\n");
  process.exit(0);
});
