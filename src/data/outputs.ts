// The finished pages agents write for people. In the product these live in
// Notion; aix shows the same page so nobody has to leave to read it.

export interface OutputPage {
  place: string[]
  workKey?: string
  figures: { label: string; value: string; tone?: 'ok' | 'human' }[]
  sections: { heading: string; body: string[]; rows?: [string, string, string][] }[]
  sources: string[]
}

export const outputPages: Record<string, OutputPage> = {
  o1: {
    place: ['Agent outputs', 'Finance', 'Weekly reports'],
    workKey: 'FIN-130',
    figures: [
      { label: 'Collected this week', value: '¥62.3M', tone: 'ok' },
      { label: 'Against plan', value: '+8%', tone: 'ok' },
      { label: 'Days outstanding', value: '41.2' },
      { label: 'Still late', value: '¥18.9M', tone: 'human' },
    ],
    sections: [
      {
        heading: 'The week in one paragraph',
        body: [
          'Collections ran 8% above plan for the third week in a row. First reminders now go out on the day an invoice falls due, and two thirds of them are answered within 48 hours without anyone at Hinoki writing a word.',
          'Days sales outstanding fell from 41.6 to 41.2. At this pace the goal of 38 is reached in the second half of March, about two weeks early.',
        ],
      },
      {
        heading: 'Who explains what is still late',
        body: ['Three accounts hold 71% of everything overdue. Each has a different cause, so each has a different next step.'],
        rows: [
          ['Tsubame Construction', '¥4.2M, 34 days', 'Asked for a 60-day plan. Waiting for a decision.'],
          ['Aozora Housing', '¥5.1M, 19 days', 'Disputed two delivery notes. Evidence sent Monday.'],
          ['Studio Asagi', '¥4.1M, 12 days', 'Paid by transfer on Friday. Clears tomorrow.'],
        ],
      },
      {
        heading: 'What I will do next week',
        body: [
          'Send second reminders to eleven accounts that passed 14 days. Reconcile the Friday transfers before chasing anyone who has in fact paid. Report again next Tuesday.',
        ],
      },
    ],
    sources: ['Invoices and receipts', 'General ledger', 'Bank statement lines'],
  },
  o2: {
    place: ['Agent outputs', 'Operations', 'Forecasts'],
    workKey: 'OPS-214',
    figures: [
      { label: 'Insulation demand', value: '+30%', tone: 'human' },
      { label: 'Forecast error, 4 weeks', value: '6.1%', tone: 'ok' },
      { label: 'Products at risk', value: '14' },
      { label: 'Confidence', value: 'Medium' },
    ],
    sections: [
      {
        heading: 'What changes in January',
        body: [
          'A cold snap forecast for the second week of January lifts insulation demand by about 30% over a normal January. The same pattern in 2024 and 2025 came with a ten-day lead, which is enough time to order.',
          'Plywood stays tight. Kumo Lumber was late on five of its last eight deliveries, and the forecast assumes that continues until the supplier decision is made.',
        ],
      },
      {
        heading: 'Where stock runs short first',
        body: ['Fourteen of the top 200 products run out before their next delivery if nothing changes.'],
        rows: [
          ['Glass wool, 100 mm', 'Runs out 9 Jan', 'Order placed today, inside my limit.'],
          ['Structural plywood, 12 mm', 'Runs out 11 Jan', 'Depends on the supplier decision.'],
          ['Cedar, short lengths', 'Runs out 15 Jan', 'Quoting 10 working days meanwhile.'],
        ],
      },
      {
        heading: 'How sure I am',
        body: [
          'Medium. The weather signal is strong, the plywood assumption is the weak point. If the second supplier is approved this week, the plywood line moves from red to green and stockouts fall back under 2%.',
        ],
      },
    ],
    sources: ['Order lines (over a bridge from Sales)', 'Stock movements', 'Supplier contracts'],
  },
  o3: {
    place: ['Agent outputs', 'Operations', 'Scorecards'],
    workKey: 'OPS-216',
    figures: [
      { label: 'Suppliers above 95%', value: '11', tone: 'ok' },
      { label: 'On time, all deliveries', value: '93.4%' },
      { label: 'Lowest', value: '62%', tone: 'human' },
      { label: 'Deliveries scored', value: '418' },
    ],
    sections: [
      {
        heading: 'The short version',
        body: [
          'Eleven of fourteen suppliers delivered more than 95% of their orders on the promised day. Two sit between 85% and 95%. One, Kumo Lumber, delivered 62% on time and explains most of the plywood stockouts.',
        ],
      },
      {
        heading: 'The three to watch',
        body: [],
        rows: [
          ['Kumo Lumber', '62% on time', 'Five of the last eight deliveries late.'],
          ['Hoshi Timber', '88% on time', 'Late only on mixed loads. Asked to split them.'],
          ['Sumire Carpentry', '91% on time', 'New route since November. Improving weekly.'],
        ],
      },
      {
        heading: 'What I did about it',
        body: [
          'Moved two expected delivery dates by a day so customers were told before the slip, and asked Hoshi Timber to split mixed loads. Switching a supplier under contract is not mine to do, so that question is waiting for Kenji.',
        ],
      },
    ],
    sources: ['Stock movements', 'Supplier contracts'],
  },
  o4: {
    place: ['Agent outputs', 'Support', 'Drafts'],
    workKey: 'SUP-88',
    figures: [
      { label: 'Tickets these would answer', value: '23%', tone: 'ok' },
      { label: 'Articles drafted', value: '10' },
      { label: 'Reading time each', value: '1 min' },
      { label: 'Needs a person', value: '2', tone: 'human' },
    ],
    sections: [
      {
        heading: 'Why these ten',
        body: [
          'I grouped last month’s 1,940 tickets by what the customer was really asking. Ten questions account for almost a quarter of them, and none of the ten has an answer in the help centre today.',
        ],
      },
      {
        heading: 'The drafts',
        body: [],
        rows: [
          ['When will my order arrive?', '168 tickets', 'Draft ready'],
          ['Can I change the delivery address?', '91 tickets', 'Draft ready'],
          ['How do I return cut-to-size timber?', '74 tickets', 'Needs Sofia: policy wording'],
          ['Why was I charged a pallet fee?', '63 tickets', 'Needs Sofia: confirm the fee table'],
        ],
      },
      {
        heading: 'What happens when you approve them',
        body: [
          'I publish them to the help centre, link each from the matching ticket macro, and report in four weeks how many tickets they prevented.',
        ],
      },
    ],
    sources: ['Support tickets'],
  },
}
