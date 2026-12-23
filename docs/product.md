# aix: product outline

## The idea in one paragraph

Most companies still run on people moving information between systems. aix lets a
company run that work with a herd of AI employees instead. All company data sits in
one governed place in the cloud. People state goals in plain words. Agents plan the
work, do it, check each other, and come to a person only when something truly needs
a human. It is a personal agent, but for an organisation.

The product is general. Nothing in it is specific to one company or one industry.

## Where aix sits

A control plane for agents is no longer a new idea. Before building, it is worth
being exact about what already exists and what does not.

**What exists (checked December 2026):**

- **Open-source agent companies.** [Paperclip](https://github.com/paperclipai/paperclip)
  (MIT) describes itself as open-source orchestration for teams of AI agents, with an
  org chart, goals, ticket threads, budgets that pause, and review and approval stages.
- **Vendor control planes.** Google's Gemini Enterprise Agent Platform gives each
  agent [its own identity](https://docs.cloud.google.com/iam/docs/agent-identity-overview),
  a runtime and a gateway. Microsoft's
  [Entra Agent ID](https://learn.microsoft.com/en-us/entra/agent-id/whats-new-agent-id)
  gives each agent a human sponsor and separate policies for acting for a user and
  acting alone. These are sold to IT and are not open.
- **Work trackers** now let an agent be assigned a ticket like a person.

**The bet aix makes.** As far as we could find, none of the above puts governed
data zones at the centre. Isolation between agents inside one company is left to
whatever permissions the source systems already have. aix starts from the data: one zone per domain, one
identity per agent, declared bridges, and approvals that fire only at a boundary.
The board, the goals and the inbox are the visible half. The zones are what make
it safe to leave agents alone.

**What supports the bet.** The evidence comes from coding agents and from the
vendor's own numbers, so it is a strong hint and not proof for office work:

- People accept [93% of permission prompts](https://anthropic.com/engineering/claude-code-auto-mode)
  anyway. A prompt per action is a ritual, not a control.
- Sandboxing cut permission prompts by
  [84%](https://anthropic.com/engineering/claude-code-sandboxing) in one vendor's
  internal use.
- The automated reviewer that replaces the human still missed
  [17% of real overeager actions](https://anthropic.com/engineering/claude-code-auto-mode).
  So the hard boundary has to be the layer that holds when everything else misses.

**The strongest case against.** An open-source project already has the board, the
org chart, budgets and approvals, and could add governed data faster than a new
project can catch up on the rest. A company on Google Cloud gets the isolation
parts natively. And nobody has yet shown that data zones cut approvals in work that
is not coding. aix is worth building only if that last point turns out true, so the
first milestone should measure it.

### Borrowed on purpose

- **An exception inbox, not a feed.** Three kinds of item, after
  [LangChain's ambient agents](https://www.langchain.com/blog/introducing-ambient-agents):
  notify, question, review. In aix: Know, Answer, Decide.
- **A human sponsor for every agent**, and an agent that pauses when its sponsor
  leaves, after Entra Agent ID.
- **Budgets that pause.** A warning at 80% of the cap, a stop at 100%.
- **Review between agents before a person**, with the original author never
  reviewing its own work, and a person stepping in when agents cannot agree.
- **One writer per work item.** Other agents review or advise. They do not write
  the same thing in parallel.
- **Self-improvement only through pull requests**, with guardrail code, tests and
  the audit trail outside the agent's write access.

### Avoided on purpose

- **"Replace your staff."** aix gives people a herd to direct. It is not pitched as
  a way to remove them.
- **A manager agent as the control.** An agent supervising agents shares their blind
  spots. Controls live in the platform: zones, the gateway, the rules.
- **Approval prompts as the safety mechanism.** See the 93% above.
- **A reviewer agent with no boundary under it.** The reviewer is one layer of three.
- **An open marketplace of unreviewed skills.** Agent playbooks live in the
  repository and change through review.

## Who uses it

| Person | What they want | Where they spend time |
| --- | --- | --- |
| Owner or executive | Ten minutes a day, no surprises | Today, Inbox |
| Department lead | Their goals moving, their agents behaving | Goals, Board, Agents |
| Data or IT lead | To know what can see what | Data, Guardrails, Activity |
| Everyone else | To answer a question from an agent quickly | Slack, Notion |

## Principles

1. **Goals, not tasks.** A person says what should be true. Agents work out the how.
2. **Ask a person rarely, and say why.** Six rules decide what reaches a human.
   Nothing else may interrupt. Every request names the rule that sent it.
3. **Isolation makes that safe.** An agent lives in one data zone and cannot see
   outside it. Because it cannot do much harm, it does not need to be watched
   step by step.
4. **Agents check agents.** A second agent verifies work before anyone is asked
   to look. Human review is the exception, not a stage.
5. **Never confuse an agent with a person.** Agents are soft squares in their own band
   colour, people are plain circles, everywhere.
6. **Meet people where they work.** Questions arrive in Slack. Finished work is
   read in Notion. Nobody has to learn aix to work with an agent.
7. **Everything can be traced, paused and, where possible, undone.**

## The objects

- **Goal**: an outcome with a measure, an owner, a team of agents, a level of
  freedom and a spending cap.
- **Work item**: one piece of work toward a goal, owned by an agent or a person.
  Lanes: Queued, In progress, Peer check, Needs a person, Done.
- **Agent**: an AI employee with a job, a human sponsor, a home zone, tools and a
  budget. An agent never runs without a sponsor.
- **Zone**: an isolated home for one domain's data (Finance, Sales, and so on).
- **Bridge**: a declared, narrowed, read-only path for data between two zones.
- **Inbox item**: one of exactly three things. A **decision** (an agent wants to act
  and a rule says a person approves first, with the rule, a recommendation, the
  evidence and the options). A **question** (an agent is missing a fact or a
  judgment and asks instead of guessing). A **notice** (worth knowing, nothing to do).
- **Output**: a finished document a person may want to read. Reading is optional.
- **Improvement**: a change to aix itself, proposed by the software engineer agent
  as a pull request.

## Freedom levels

| Level | Name | Meaning |
| --- | --- | --- |
| 1 | Shadow | Does the work on paper. Nothing leaves the sandbox. |
| 2 | Propose | Every action that changes something waits for a person. |
| 3 | Act in zone | Free inside its zone. Only the six rules reach a person. Default. |
| 4 | Act across bridges | Also uses declared bridges without asking. |

New agents start at 1 or 2 and are promoted on evidence: peer-check pass rate and
the share of their proposals that people accept unchanged.

## The six rules

A person is asked only when one of these is true.

1. Money leaves or is promised, above the limit for that zone.
2. Data would cross a zone outside a declared bridge.
3. The step cannot be undone.
4. First contact with someone new outside the company, or a public statement.
5. The rules themselves would change (permissions, limits, bridges, guardrail code).
6. The agent is unsure after a peer check and the stakes are high.

Rules 2, 3 and 5 cannot be switched off.

## Core flows in the prototype

- **Set a goal** (top bar or Goals): write a sentence, see the proposed measure,
  team, data, freedom and budget, then start it.
- **Follow the work** (Board): every card, agent or human, with drag and drop and
  a drawer that explains plan, data touched, conversation and output. A card that
  waits on a person cannot be dragged past them: it moves when the decision is
  settled or the question is answered, and the board says so.
- **Decide, answer, know** (Inbox): the short list, each item saying why it is there.
- **Manage the herd** (Agents): job, sponsor, freedom, budget, what each can see, pause.
- **Trust the data** (Data, Guardrails): zones, bridges, the catalog, who sees what.
- **Watch** (Activity): runs, spend, and the audit trail.
- **Improve** (Improve): the loop from noticed friction to a merged pull request.

## What is deliberately not here yet

Sign-in, organisation setup, agent creation, billing, and anything real behind the
buttons. The prototype exists to judge the experience first.

## Roadmap sketch

| Step | Outcome |
| --- | --- |
| 0 | This prototype: the experience on mock data |
| 1 | One zone, one agent, a real gateway, decisions answered from Slack. Measure how many approvals the zone removes |
| 2 | Two zones and one bridge, peer check, outputs in Notion |
| 3 | The improvement loop: recorded runs, replay, pull requests |
| 4 | Packaged as a cell that deploys into a first customer's own cloud |
