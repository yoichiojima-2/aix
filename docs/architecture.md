# aix: architecture outline

Status: design only. Nothing below is implemented yet except the UI prototype.
Google Cloud product names changed during 2026 (for example, Dataplex became
Knowledge Catalog and parts of Vertex AI moved under Gemini Enterprise Agent
Platform), so check each name against current documentation before building.

## Shape

```
                 People: Slack, Notion, the aix web app
                                  |
  +-------------------------------+--------------------------------+
  |  Control plane (platform project)                              |
  |  web app and API . work graph . planner . decisions . audit    |
  +-------------------------------+--------------------------------+
                                  |
                    Gateway: the one door for tools,
                    models and anything leaving a zone
                                  |
        +-------------------------+--------------------------+
        |                         |                          |
  +-----+------+            +-----+------+             +-----+------+
  | Zone:      |  bridge    | Zone:      |   bridge    | Zone:      |
  | Finance    +----------->| Sales      |<------------+ Operations |
  | data+agents|  (view)    | data+agents|   (view)    | data+agents|
  +------------+            +------------+             +------------+
   each zone = its own project, service perimeter, keys and identities
```

Three planes:

- **Control plane.** The web app, the API, the work graph (goals, work items,
  decisions), the planner that turns goals into work, and the audit store.
  Holds no business data.
- **Zones.** Where data and agents live. One zone per business domain.
- **Gateway.** The single choke point between an agent and everything else.

## Why approvals can be rare: the isolation model

The product promise is that a person is asked only for what truly matters. That is
only responsible if an agent that goes wrong cannot do much harm. Isolation does
the work that approvals would otherwise do.

| Layer | Mechanism on Google Cloud | What it guarantees |
| --- | --- | --- |
| Zone | One project per zone, inside a VPC Service Controls perimeter, with its own encryption keys | Data cannot be copied out of the zone, even by a mistake or a stolen credential |
| Identity | One identity per agent (Agent Identity or a dedicated service account), no shared keys, bound to its home zone with IAM and principal access boundaries | An agent can only ever be granted what its own zone holds |
| Sandbox | Each run in a fresh, short-lived container with no public network route (Cloud Run or GKE Sandbox) | A run cannot reach the internet or another run. Nothing persists between runs |
| Bridge | A narrowed, read-only data product (authorised view or data share) published from one zone to another, declared in code and approved once by the data owner | Cross-zone data moves only through reviewed doors, in a reduced shape |
| Gateway | Every tool call, model call and outbound message passes one policy check | The six rules are enforced in one place the agent cannot skip |
| Reversibility | Agents write to staging copies and drafts first. Table snapshots and time travel keep a way back | Most mistakes inside a zone can be undone, so they need review afterwards, not approval before |
| Audit | Every step written to an append-only store agents cannot edit | Any action can be traced and replayed |

Consequences:

- **Inside its zone and reversible: no approval.** A second agent peer-checks the
  work, and a sample is reviewed afterwards.
- **A human is asked only at a boundary:** money over the zone's limit, data
  leaving a zone outside a bridge, an irreversible step, a new outside contact,
  a change to the rules, or low confidence on high-stakes work.
- **Untrusted content narrows a run.** A run that has read content from outside
  the company (an email, a web page, an uploaded file) loses the ability to send
  anything outside its zone for the rest of that run unless a check passes. Private
  data, untrusted input and an outbound channel are never all present unchecked.
  Prompt screening (Model Armor) runs at the gateway.
- **The sealed zone.** Some data (employee records) gets a zone with no agents and
  no bridges until the company decides otherwise.

### Three layers before a person

1. **The boundary.** Zone, identity and sandbox. Deterministic, enforced by the
   cloud, and built to fail closed.
2. **An automated check.** The gateway's rules, and a peer check by a second agent
   that starts from a clean context and never reviews its own work.
3. **A person**, for the short list below.

Automated reviewers miss things: one vendor reports its reviewer missing
[17% of real overeager actions](https://anthropic.com/engineering/claude-code-auto-mode).
That is acceptable only because layer 1 does not depend on layer 2 being right.

### What still needs a person

| Trigger | Example | Why isolation is not enough |
| --- | --- | --- |
| Money over the limit | A payment plan on a large balance | The harm is outside the system |
| New bridge | Quote desk wants credit limits | It changes the isolation itself |
| Irreversible step | Signing or cancelling a contract | There is no undo |
| New outside contact | First email to a regulator | It speaks for the company |
| Rule change | A pull request touching guardrail code | It changes what all of this guarantees |
| Unsure and high stakes | Two agents disagree on a large order | Judgment is the product here |

Temporary elevation (an agent needs wider access for one task) goes through a
time-boxed grant that a named person approves and that expires by itself
(Privileged Access Manager).

### Waiting work has one way out

Once a rule or an agent's question has put a piece of work in front of a person, the
work graph holds it there. It leaves in exactly three ways: the decision is settled,
the question is answered, or the ask is withdrawn by the agent that raised it or by
its sponsor, with the reason kept in the audit trail. A generic status change (a drag
on the board, a bulk edit, another agent's update) is refused for that work, and the
refusal says which decision or question is in the way.

The check lives in the control plane's API, not in any screen, so the board, Slack
and a script all meet the same answer. The reverse holds too: nobody moves work into
"Needs a person" by hand, so everything in the inbox can name the rule or the
question that sent it. The prototype enforces this in its store (`src/lib/work.ts`)
for decisions and questions. Withdrawing an ask is not in the prototype yet.

## Data plane

- **Tables: BigQuery.** Storage and compute are separate, so very large tables are
  normal. Partitioning and clustering keep scans cheap.
- **Files: Cloud Storage.** Contracts, drawings, exports. Open table formats through
  BigLake when a customer needs them.
- **Operational records: Postgres (AlloyDB or Cloud SQL)** where a zone needs
  row-level transactions.
- **Governance: Knowledge Catalog** for classification and lineage, policy tags for
  column-level access, dynamic masking for sensitive columns, row-level security
  where one table serves several teams.
- **Agent access.** Agents query through a data tool at the gateway. Every query
  gets a dry run first, a hard cap on bytes scanned taken from the run's budget,
  and a log line. Results stay in the zone.
- **Discovery.** An agent can search the catalog of its own zone, plus the names
  and descriptions of bridges it could request. It never sees data it has no path to.

## Agent runtime

The agent loop itself (model, tools, context) is a commodity. aix should adopt an
engine and own the layer above it.

- **Interface.** aix defines a small `AgentRuntime` contract: start a run with a
  work item and an identity, stream events, pause for a decision, resume with the
  answer, cancel. Any engine behind that contract can be swapped.
- **What aix owns:** the work graph, planning from goals, zones and bridges, the
  gateway and its rules, decisions, peer check, budgets, and the improvement loop.
- **Candidate engines:** an agent SDK loop hosted in the zone's sandbox, or a
  managed agent runtime on Google Cloud. Start with whichever gives per-agent
  identity, durable pause and resume, and a clean event stream soonest.
- **Models** are reached only through the gateway, so the model can change per
  agent without touching agent code.
- **Agents sleep until woken.** No polling. A run starts for assigned work, a reply
  from a person, or a schedule.
- **Long work** is durable: a run is a sequence of recorded steps, so a restart or
  a pause for a decision resumes from the last step instead of starting over.
- **Peer check.** A finished piece of work goes to a second agent, chosen from a
  different goal where one has the access, before it is marked done.

## People in the loop

- **Slack.** Decisions arrive as one message per decision in a channel per zone,
  with the options as buttons. A reply in the thread goes back to the agent. A daily
  digest replaces status pings. Agents work in channels and not in direct messages,
  so every exchange is on the record.
- **Notion.** Outputs land in one database, each page linked back to its work item
  and evidence. Comments on a page return to the agent as feedback.

Two limits shape the integrations:

- **Slack throttles history reads for some apps.** Commercially distributed apps
  outside the Slack Marketplace get
  [one request a minute](https://docs.slack.dev/changelog/2025/05/29/rate-limit-changes-for-non-marketplace-apps)
  on `conversations.history` and `conversations.replies`. Apps a customer builds for
  itself are not affected. So aix should rely on events pushed by Slack, keep its own
  copy of the threads it takes part in, and ship as an app each customer installs as
  its own.
- **Notion allows about three requests a second** per connection on most plans, with
  [size limits per request](https://developers.notion.com/reference/request-limits).
  That is fine for review pages and too slow for bulk output. Large artefacts stay in
  the zone's storage, and the Notion page carries a summary and a link.
- **The web app.** The same decisions, plus everything the other two cannot show:
  the board, the data map, the guardrails and the audit trail.

## The improvement loop (GitHub)

1. **Notice.** The software engineer agent reads run history in the platform
   project: where agents stopped, retried, or asked a person.
2. **Propose.** It writes a short plan as an issue.
3. **Change.** It opens a pull request. It never pushes to the main branch.
4. **Check.** Unit tests, guardrail tests, a security scan, and a replay of recorded
   runs to confirm no decision that used to reach a person would now be skipped.
5. **Review.** Paths that hold guardrail code require a named human reviewer.
   Everything else can merge on green checks.
6. **Roll out.** A canary share of runs first, automatic rollback on regression,
   then everywhere.

Agent playbooks (prompts, skills, tool descriptions) are versioned files in the same
repository and improve through the same loop.

## Safety controls beyond isolation

- **Sponsors.** Every agent has a named person accountable for it. When the sponsor
  changes role or leaves, the agent pauses until a new one is named, so no agent is
  left running for nobody.
- **Two modes of acting.** An agent working toward a goal acts alone, with its own
  identity and its zone's limits. An agent doing something for a specific person
  never gets more than that person could do.
- **Budgets.** A monthly cap per agent and per goal. The sponsor hears at 80%. Work
  pauses at 100% until the cap is raised.
- **Kill switches.** Per agent, per zone, and global. A pause parks work in flight
  and resumes from the same step.
- **Evaluation before promotion.** An agent moves up a freedom level on evidence,
  not on a calendar.
- **Standards.** The design aims to be mappable to ISO/IEC 27001 and ISO/IEC 42001
  control sets. That mapping is not written yet.

## Deployment and tenancy

The unit of deployment is a **cell**: one company's control plane, gateway and zones.

- **Preferred: in the customer's own cloud.** A cell is a folder of projects in the
  customer's Google Cloud organisation, created by Terraform. Data never leaves
  their cloud. Updates arrive through the improvement loop.
- **Later: hosted.** The same cell, one folder per customer, operated by the vendor.

`terraform/` in this repository creates a playground cell: an optional folder, a
platform project, and one project per zone with its data set and agent identity.

## Open questions

1. Which deployment model comes first: the customer's cloud or hosted?
2. Which first domain proves the product: finance operations, sales operations or
   support?
3. How strict should the default money limits be per zone?
4. Does the first version need Level 4 (act across bridges) at all?
5. Build on an existing open-source control plane and add the data zones, or stay a
   separate project? Undecided.
6. A goal such as "prepare the quarterly review" needs data from several zones. Is
   that one agent with bridges, or one agent per zone handing over summaries?
