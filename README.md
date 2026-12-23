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

Every card, row and button leads somewhere: a person, a data set, a pull request, a
connection and a finished page each have their own screen, and smaller things open
in a sheet.

Things to try: settle a decision, answer a question in one press, give the herd a
goal from the home screen, open a card on the board and move it (one that waits on
a person stays until it is answered), tap a zone on the
data map, change an agent's freedom, press **Pause all**, switch between light and dark.

## How it looks

Soft and tonal, on a porcelain ground. Colour does the organising: a container is
a tint with a rounded corner, with no borders and no shadows. Ink is for text and
for the one filled button on a screen, a lilac tint marks what is chosen, and a warm
tint means a person is needed. One typeface, Figtree, does the talking, and Outfit
in a light weight is kept for large figures.

One gradation runs from lilac up to pale gold, and it only ever shows real amounts
(`src/components/art.tsx`, `src/lib/dusk.ts`): a goal is a shape that fills toward
its target with a band for each agent, the month's budget fills with a band for
each team, and every team and agent keeps its own band colour on every screen. A
band never carries text or a status by itself, so labels on it stay in ink. Squares
are agents and circles are people, at every size.

Dusk is one of several looks that can be compared on any screen. The **Look** button
in the corner switches colour (Dusk, a deeper Dusk, Tide, Ember, Moss, Stone), type
(Figtree, Inter, Manrope, or DM Sans with soft serif figures) and corners (round,
soft, crisp), in light or dark. A look can be put in the address, before the `#`:
`?look=tide&type=inter&shape=crisp`. The sets live in `src/index.css` and
`src/lib/look.ts`.

It is built for a phone first: a tab bar, sheets that rise from the bottom, and
screens that slide in the direction you are going. On a desk the same screens sit
beside a sidebar.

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
same data, under **UI directions** (in **More** on a phone).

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
lucide for icons (the navigation icons are drawn for aix in `src/components/icons.tsx`).
Type is Figtree and Outfit, with three more sets for the look switcher. Charts and shapes are small hand-written components. Page transitions use the View Transitions API where
the browser has it (`src/lib/nav.tsx`) and a plain entrance where it does not. All
state lives in one in-memory store (`src/lib/store.tsx`) that stands in for the
future API.

```
src/
  data/         types and the mock company
  lib/          the store and small helpers
  components/   shell, sheets, work sheet, new-goal flow, art, shared UI pieces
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
