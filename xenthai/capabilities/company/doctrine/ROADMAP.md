# Roadmap doctrine — the mapping as a guided sequence of short sessions, and the page that shows it

Implements: A2 §2 · A2 §8 · X6 §6

The roadmap is how a company's direction and the consultant see the whole engagement at once — every
stage of the field guide, where it stands, what the next session will ask and of whom, what was
skipped and what nobody knows — without anyone having to remember to ask for it. It is built by
`tools/roadmap.mjs` and published as an artifact by `engagement-roadmap`.

## 1. The page is derived; the documents are the state

The markdown documents in the company's store are the source of truth, as everywhere in this
plugin. The page is rebuilt from them, every time, by a tool that infers nothing from a conversation:

| What the page shows | Where it comes from |
| --- | --- |
| Every stage and step, in order | The field guide in `capabilities/method/method.json`, never retyped |
| A step that leaves a document | Done when that document exists and owes no field (`— pendiente —` or `— omitido —`) |
| A step that leaves nothing — a signature, a notice, an install | `00-ESTADO.md` § "Ruta de la guía de campo", written by the session that saw it happen |
| The next session and the ones after | `99-preguntas-abiertas.md` § "Por persona", cut into sessions of at most 45 minutes and 12 questions |
| What to pick up again, what nobody knows | Every `— omitido —` and `— no se sabe —` field in the store |
| The type of business, and the processes to hunt first | `00-PERFIL.md`'s archetype, read against the method's archetype table |
| The sessions held | `00-ESTADO.md` § "Sesiones" |

So a page that looks wrong is fixed in a document, never in the HTML. An edit to the page is lost at
the next rebuild, and worse, it makes the page say something the documents do not.

## 2. Who reads it: the direction, so it is written for them

The page is for the consultant and the company's direction. That fixes three things:

- **es-MX, *usted*, no internal vocabulary.** It names stages and steps in the field guide's own
  words and never a skill, a file path or a tool.
- **No internal notes.** The step table's session column and the sessions table are shown; nothing
  else from `00-ESTADO.md` is. A judgement about a person, a risk the consultant has not raised with
  the client yet, a commercial note — none of it belongs in a document this page reads.
- **Nothing that is not verifiable.** The page carries progress, questions and gaps. It never
  carries an outcome figure, a saving or a comparison; those go through the claims register first.

It is born private. The consultant shares it with the direction from the artifact's own Share menu;
nothing in this plugin can share it, and nothing should.

## 3. Three ways a question can be left, and what each one sets in motion

A person in a session may answer, skip, or say they do not know. All three are legitimate, and the
last two are recorded in the field itself, so every tool reads the same fact:

| Written in the field | Meaning | What happens next |
| --- | --- | --- |
| The answer | Answered, by a named role (`ENTREVISTAS.md`) | Read back aloud before moving on (`SESSION.md` §7) |
| `— omitido —` | The person chose to leave it for now | Still owed. Offered again in a **later** session, never later in the same one |
| `— no se sabe —` | Nobody at the company knows it | Not owed by that person any more. It is a finding: `engagement-coverage` turns it into a document request, a derivation or an observation, or a question to a different role. Never the same question to the same person |

Never record "no sé" as an answer, and never turn a skip into a guess to finish the table. A guessed
field reads exactly like a known one (`SESSION.md` §6). A field marked `— no se sabe —` is often
the most useful line in the diagnosis: a company that cannot say how many quotes it sends a month
has told you where to start.

## 4. The wizard: short sessions, one person at a time

The mapping runs as a sequence of sessions, each one small enough that nobody answers tired:

1. **At most 45 minutes and 12 questions**, and one role per session — `SESSION.md` §1 decides who
   each question belongs to, and mixing roles in one room changes the answers.
2. **Say at the start how many questions there are and where it ends** (`SESSION.md` §5), and keep
   the easy, concrete one for last (`SESSION.md` §6).
3. **The questions adapt to the company because their sources do.** The four questions of the
   profile come first; from the archetype on, the processes to hunt come from `00-PERFIL.md` §4 and
   the gaps from `98-COBERTURA.md`, so two companies in different trades get different sessions from
   the same field guide.
4. **The session ends by closing the loop, in this order:** answers written into their documents;
   `engagement-coverage` rewrites `99-preguntas-abiertas.md`; `00-ESTADO.md` gets its step states and
   a new row in "Sesiones" — written last; the page is rebuilt and republished; the practice's board is
   brought up to date (§7); every changed document is uploaded to the store. A session that skips the last two leaves the direction reading a page
   that is a session behind, and the next container reading documents that never reached Drive.

## 5. Where it runs: a claude.ai project, or a machine with a synced folder

| | Claude Desktop with a synced Drive folder | A claude.ai project with the Drive connector |
| --- | --- | --- |
| Local copy the tool reads | The synced folder itself | The engagement folder in the container — download `00-ESTADO.md`, `00-PERFIL.md`, `99-preguntas-abiertas.md` and every document the session touches before building |
| Getting changes into Drive | The sync client | The session uploads each changed document through the connector, as `company-new` does |
| The hook that says the page is stale | Runs | Does not run in chat on the web. The closing order in §4 is the only control, so it is followed every time |
| Install steps of the field guide | Recorded as they happen | The Desktop-only install steps are recorded once as `no aplica` at setup |

### What makes the next session start by itself

Nobody should have to ask what comes next, so the opening is a control and not a habit:

- **On a machine**, the start-up hook reads the documents and hands every new conversation the next
  step, with the order to open with it. A resumed conversation is left alone.
- **In a claude.ai project**, no hook runs. The project's own instructions carry the same order, from
  `capabilities/company/templates/PROJECT-INSTRUCTIONS.md`, pasted once at setup.

Both need somebody to open a conversation. **Between sessions**, the weekly session preparation reads the
documents and tells the consultant what is next, with the questions and the invitation already written
(`SCHEDULING.md` §4). It writes and sends nothing: holding the session is still a person's work.

## 6. Publishing and republishing

- **The first publish is part of setup**, right after the binding, so the direction has the page
  from day one. Title `🌐 <Empresa>: Web: Roadmap del mapeo` (the naming doctrine's structure; the page's `<title>` already carries it), icon `map`.
- **Its address goes into `00-ESTADO.md`** on the line `**Roadmap del mapeo:**`. That line is how
  every later session — in another conversation, another container — finds the same artifact.
- **Every later publish replaces that same artifact.** Read its current version first and publish
  over it; a second artifact splits the direction's bookmark from the live page, and nobody notices
  until a meeting.
- **Record each publish** with `tools/journal.mjs --event delivery --capability company`, so the
  journal can say when the direction last saw a current page.

## 7. The practice's board

A consultant with several companies needs one place that says where each one stands. The Playbook connector gives Claude
that board, and Claude keeps it: nobody marks a step by hand. `tools/roadmap.mjs --board` turns the documents into the
arguments of its `registrar_avance`, so the board says what the documents say.

- **Only ids, dates and counts leave the company's store.** Never an answer, a figure, a document or a person's name.
- **The documents win.** The board is derived, like the page. When the two disagree, record again from the documents.
- **It is optional.** Without the connector nothing here stops: `digest/avance.json` holds the same thing for the
  practice to read.

## Before you finish

- The page was built from documents downloaded or synced in this session, not from memory.
- `00-ESTADO.md` was written last, and the page was republished after it, to the same address.
- Every `— no se sabe —` became an action for `engagement-coverage`, not a repeated question.
