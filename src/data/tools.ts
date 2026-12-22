// What each tool lets an agent do, what the gateway checks on every call, and
// when it was last used. Keyed by the tool name on the agent.

export interface ToolInfo {
  kind: 'Company system' | 'Communication' | 'Data' | 'Engineering'
  may: string[]
  mayNot: string
  gateway: string
  lastUsed: string
  calls7d: number
  /** The connection behind the tool, when there is one. */
  connectionId?: 'slack' | 'notion' | 'github' | 'gcp'
}

const fallback: ToolInfo = {
  kind: 'Company system',
  may: ['Read what its zone holds', 'Write inside its own work'],
  mayNot: 'Anything outside its zone.',
  gateway: 'Every call is checked against the six rules before it runs.',
  lastUsed: 'Today',
  calls7d: 120,
}

const tools: Record<string, ToolInfo> = {
  'Invoice ledger': {
    kind: 'Company system',
    may: ['Read open and paid invoices', 'Mark an invoice as reminded', 'Draft a payment plan for a person to approve'],
    mayNot: 'Write off or change the amount of an invoice.',
    gateway: 'Any change to money owed above the zone limit goes to a person first.',
    lastUsed: '4 minutes ago',
    calls7d: 1840,
  },
  'Email (known contacts)': {
    kind: 'Communication',
    may: ['Write to contacts the company has written to before', 'Reply inside an existing conversation'],
    mayNot: 'Write to someone new outside the company without a person.',
    gateway: 'The recipient is checked against known contacts. A first contact waits for a person.',
    lastUsed: '11 minutes ago',
    calls7d: 412,
  },
  Slack: {
    kind: 'Communication',
    may: ['Post in the channel for its zone', 'Ask a named person a question in a thread'],
    mayNot: 'Send direct messages, so everything stays on the record.',
    gateway: 'Only the channels mapped to its zone are reachable.',
    lastUsed: '2 minutes ago',
    calls7d: 96,
    connectionId: 'slack',
  },
  Notion: {
    kind: 'Communication',
    may: ['Create a page in the outputs database', 'Update pages it wrote'],
    mayNot: 'Edit pages written by people or by other agents.',
    gateway: 'Pages carry a summary and a link. Large files stay in governed storage.',
    lastUsed: 'Yesterday',
    calls7d: 14,
    connectionId: 'notion',
  },
  'Bank feed': {
    kind: 'Data',
    may: ['Read statement lines as they arrive', 'Match lines to ledger entries'],
    mayNot: 'Start, approve or cancel a payment.',
    gateway: 'Read only. Account numbers are masked before the agent sees them.',
    lastUsed: '18 minutes ago',
    calls7d: 2210,
  },
  'General ledger': {
    kind: 'Company system',
    may: ['Read every entry', 'Post matching entries inside the reconciliation journal'],
    mayNot: 'Post to a closed period or change the chart of accounts.',
    gateway: 'Entries outside the reconciliation journal go to a person.',
    lastUsed: '18 minutes ago',
    calls7d: 1530,
  },
  CRM: {
    kind: 'Company system',
    may: ['Read accounts, contacts and open deals', 'Log calls, notes and quotes it sent'],
    mayNot: 'Delete an account or reassign its owner.',
    gateway: 'Deleting or merging records cannot be undone, so it waits for a person.',
    lastUsed: '6 minutes ago',
    calls7d: 980,
  },
  'Price book': {
    kind: 'Data',
    may: ['Read list prices and agreed discounts', 'Price a quote inside the agreed tiers'],
    mayNot: 'Invent a discount outside the tiers.',
    gateway: 'A price below the floor for the tier goes to a person.',
    lastUsed: '6 minutes ago',
    calls7d: 640,
  },
  'Stock view (bridge)': {
    kind: 'Data',
    may: ['Read stock on hand and lead times per product'],
    mayNot: 'See supplier prices or change any stock figure.',
    gateway: 'Read only, through a declared bridge from Operations.',
    lastUsed: '9 minutes ago',
    calls7d: 502,
  },
  BigQuery: {
    kind: 'Data',
    may: ['Query the tables in its zone', 'Write results to its own scratch dataset'],
    mayNot: 'Query another zone, or export rows out of the perimeter.',
    gateway: 'Each query runs as the agent itself. Large scans count against its budget.',
    lastUsed: '1 minute ago',
    calls7d: 3120,
    connectionId: 'gcp',
  },
  'Forecast notebooks': {
    kind: 'Data',
    may: ['Run the forecasting notebooks', 'Save a new forecast version'],
    mayNot: 'Overwrite a forecast a person has signed off.',
    gateway: 'A forecast that drives a large order gets a peer check first.',
    lastUsed: '40 minutes ago',
    calls7d: 58,
  },
  'Purchasing (draft orders)': {
    kind: 'Company system',
    may: ['Draft replenishment orders', 'Place orders under the purchasing limit'],
    mayNot: 'Place an order above the limit or with a new supplier.',
    gateway: 'The order total is compared with the limit for the zone before it is placed.',
    lastUsed: 'Today, 09:14',
    calls7d: 71,
  },
  Purchasing: {
    kind: 'Company system',
    may: ['Read open orders', 'Move an expected delivery date', 'Confirm a delivery'],
    mayNot: 'Change a supplier under contract.',
    gateway: 'A change that cannot be undone goes to a person.',
    lastUsed: '22 minutes ago',
    calls7d: 264,
  },
  'Supplier portal': {
    kind: 'Company system',
    may: ['Read delivery confirmations', 'Ask a supplier to confirm a date'],
    mayNot: 'Accept new terms on behalf of the company.',
    gateway: 'Sign-ins use a credential held by the gateway. The agent never sees it.',
    lastUsed: '35 minutes ago',
    calls7d: 188,
  },
  Helpdesk: {
    kind: 'Company system',
    may: ['Read and answer tickets', 'Close a ticket the customer confirmed'],
    mayNot: 'Delete a ticket or hide a complaint.',
    gateway: 'A first reply to a journalist or a regulator goes to a person.',
    lastUsed: '1 minute ago',
    calls7d: 2460,
  },
  'Order history (bridge)': {
    kind: 'Data',
    may: ['Read what a customer ordered and when it shipped'],
    mayNot: 'See prices agreed with other customers.',
    gateway: 'Read only, through a declared bridge from Sales.',
    lastUsed: '3 minutes ago',
    calls7d: 1320,
  },
  Returns: {
    kind: 'Company system',
    may: ['Open a return', 'Refund up to the limit for Support'],
    mayNot: 'Refund above the limit.',
    gateway: 'The refund amount is compared with the limit before money moves.',
    lastUsed: '12 minutes ago',
    calls7d: 84,
  },
  GitHub: {
    kind: 'Engineering',
    may: ['Open branches and pull requests', 'Merge when every check passes'],
    mayNot: 'Merge a change to guardrail code without a named person.',
    gateway: 'A pull request that touches the rules always goes to human review.',
    lastUsed: 'Today, 08:47',
    calls7d: 139,
    connectionId: 'github',
  },
  CI: {
    kind: 'Engineering',
    may: ['Run tests', 'Replay recorded runs against a change'],
    mayNot: 'Skip or disable a check.',
    gateway: 'Check definitions are guardrail code, so changing them needs a person.',
    lastUsed: 'Today, 08:52',
    calls7d: 212,
    connectionId: 'github',
  },
  'Run history (read)': {
    kind: 'Data',
    may: ['Read where other agents stopped or asked', 'Read timings and costs'],
    mayNot: 'Read the business data inside a run.',
    gateway: 'Read only. Payloads are stripped before the agent sees a run.',
    lastUsed: '2 hours ago',
    calls7d: 47,
  },
  'Evaluation suite': {
    kind: 'Engineering',
    may: ['Score a change against recorded decisions', 'Publish the score on the pull request'],
    mayNot: 'Change which recorded decisions count.',
    gateway: 'The suite is guardrail code. It is versioned and reviewed by a person.',
    lastUsed: 'Today, 08:55',
    calls7d: 33,
  },
}

export const toolInfo = (name: string): ToolInfo => tools[name] ?? fallback
