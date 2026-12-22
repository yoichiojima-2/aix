# aix: product outline

## The idea in one paragraph

Most companies still run on people moving information between systems. aix lets a
company run that work with a herd of AI employees instead. All company data sits in
one governed place in the cloud. People state goals in plain words. Agents plan the
work, do it, check each other, and come to a person only when something truly needs
a human. It is a personal agent, but for an organisation.

The product is general. Nothing in it is specific to one company or one industry.

## Who uses it

| Person | What they want | Where they spend time |
| --- | --- | --- |
| Owner or executive | Ten minutes a day, no surprises | Today, Decisions |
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
5. **Never confuse an agent with a person.** Agents are iris squares, people are
   neutral circles, everywhere.
6. **Meet people where they work.** Questions arrive in Slack. Finished work is
   read in Notion. Nobody has to learn aix to work with an agent.
7. **Everything can be traced, paused and, where possible, undone.**

## The objects

- **Goal**: an outcome with a measure, an owner, a team of agents, a level of
  freedom and a spending cap.
- **Work item**: one piece of work toward a goal, owned by an agent or a person.
  Lanes: Queued, In progress, Peer check, Needs a person, Done.
- **Agent**: an AI employee with a job, a manager, a home zone, tools and a budget.
- **Zone**: an isolated home for one domain's data (Finance, Sales, and so on).
- **Bridge**: a declared, narrowed, read-only path for data between two zones.
- **Decision**: something only a person should settle, with the rule that sent it,
  a recommendation, the evidence and the options.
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
  a drawer that explains plan, data touched, conversation and output.
- **Decide** (Decisions): the short list, each with the rule that sent it.
- **Manage the herd** (Agents): job, freedom, budget, what each can see, pause.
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
| 1 | One zone, one agent, a real gateway, decisions answered from Slack |
| 2 | Two zones and one bridge, peer check, outputs in Notion |
| 3 | The improvement loop: recorded runs, replay, pull requests |
| 4 | Packaged as a cell that deploys into a first customer's own cloud |
