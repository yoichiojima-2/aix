# aix

Run a company as a herd of AI employees.

People set goals in plain words. Agents plan the work, do it on governed company
data, check each other, and come to a person only when something truly needs a
human. Think of a personal agent, but for a whole organisation.

This repository is the first step: a clickable prototype of the product on mock
data, so the experience can be judged before any backend exists.

**Live demo: <https://yoichiojima-2.github.io/aix/>**

> Everything in the prototype is fictional. "Hinoki Supply Co.", its people, its
> customers and its suppliers are invented for the demo.

## Run it

Needs Node.js 20 or newer.

```sh
npm install
npm run dev        # opens on http://localhost:5173
```

Other commands:

```sh
npm run build      # type-check and build to dist/
npm run preview    # serve the built app
npm test           # render every screen and walk the core flows
```

## What to look at

| Screen | What it shows |
| --- | --- |
| **Today** | What needs a person, how the goals are doing, and what the herd did without you |
| **Inbox** | The only three things that may interrupt a person: a decision, a question, or something worth knowing |
| **Goals** | Outcomes with a measure, a team, a level of freedom and a budget. Try **New goal** |
| **Board** | Every piece of work, agent or human, in five lanes. Drag cards, click one for the full story |
| **Agents** | The AI employees: job, human sponsor, freedom, budget, what each can see |
| **Data** | Zones, the bridges between them, and the governed catalog |
| **Guardrails** | The six rules that decide what reaches a person, and who can see what |
| **Activity** | Runs, spend and the audit trail |
| **Improve** | How aix fixes itself through pull requests |
| **Connections** | Slack, Notion, GitHub and Google Cloud |

Things to try: settle a decision, answer a question in one press, start a new goal from the top bar, drag a card on
the board, change an agent's freedom, press **Pause all**, switch to dark mode.

## Two ideas the design rests on

**Approvals are the exception.** Six rules decide what reaches a person: money over
a limit, data crossing a zone, a step that cannot be undone, a new outside contact,
a change to the rules, and low confidence on high stakes. Nothing else may interrupt.
In the demo that is 7 decisions out of 1,284 pieces of work in a week.

**Isolation is what makes that safe.** Data lives in zones. An agent sees its own
zone and nothing else, and bridges between zones are declared once by the owner of
the data. An agent that cannot reach much does not need to be watched step by step.

## Three UI directions

The app is direction A. Two alternatives are built as single-screen mocks on the
same data, under **UI directions** in the sidebar.

| Direction | Idea | Best for |
| --- | --- | --- |
| **A. Board** | Work first: goals break into cards that move across lanes | Managers who think in tickets |
| **B. Briefing** | Conversation first: you talk to the company and it answers | Owners who want ten minutes a day |
| **C. Floor** | A live map of people, goals, agents and data | Operations rooms and demos |

## Docs

- [Product outline](docs/product.md): where aix sits among what exists, principles,
  objects, the six rules, roadmap
- [Architecture outline](docs/architecture.md): Google Cloud design, the isolation
  model, the agent runtime, Slack, Notion and the GitHub improvement loop
- [Playground on Google Cloud](terraform/README.md): Terraform for a folder with one
  project per data zone

## Stack

Vite, React, TypeScript and Tailwind CSS, with react-router for navigation and
lucide for icons. Charts are small hand-written SVG components. All state lives in
one in-memory store (`src/lib/store.tsx`) that stands in for the future API.

```
src/
  data/         types and the mock company
  lib/          the store and small helpers
  components/   shell, work drawer, new-goal flow, shared UI pieces
  pages/        one file per screen
  directions/   the alternative UI mocks
docs/           product and architecture outlines
terraform/      playground project layout on Google Cloud
```

## Status

A prototype. There is no backend, no sign-in and no real integration behind any
button. The Terraform has not been applied to a real account yet.

## Licence

[Apache 2.0](LICENSE)
