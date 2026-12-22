import type { Sensitivity } from './types'

// The columns of each governed data set, with the classification that decides
// what an agent sees. A masked column reaches an agent as a stable token: the
// agent can join and count on it, but never read the value.

export interface Column {
  name: string
  type: string
  level: Sensitivity
  masked: boolean
  note: string
}

const c = (name: string, type: string, level: Sensitivity, masked: boolean, note: string): Column => ({ name, type, level, masked, note })

const byDataset: Record<string, Column[]> = {
  'd-ledger': [
    c('entry_id', 'STRING', 'Internal', false, 'One row per journal line.'),
    c('posted_on', 'DATE', 'Internal', false, 'The day the entry hit the books.'),
    c('account_code', 'STRING', 'Internal', false, 'Chart of accounts code.'),
    c('amount_jpy', 'NUMERIC', 'Confidential', false, 'Signed amount in yen.'),
    c('counterparty', 'STRING', 'Confidential', false, 'Customer or supplier name.'),
    c('memo', 'STRING', 'Confidential', true, 'Free text. Masked because people paste anything into it.'),
    c('posted_by', 'STRING', 'Internal', false, 'The person or agent that posted it.'),
  ],
  'd-invoices': [
    c('invoice_id', 'STRING', 'Internal', false, 'The number printed on the invoice.'),
    c('account_id', 'STRING', 'Internal', false, 'Joins to the customer account.'),
    c('issued_on', 'DATE', 'Internal', false, 'Issue date.'),
    c('due_on', 'DATE', 'Internal', false, 'Due date after agreed terms.'),
    c('amount_jpy', 'NUMERIC', 'Confidential', false, 'Invoice total in yen.'),
    c('paid_jpy', 'NUMERIC', 'Confidential', false, 'What has been received so far.'),
    c('contact_email', 'STRING', 'Confidential', true, 'Personal data. An agent can send to it, but cannot read it.'),
    c('bank_reference', 'STRING', 'Restricted', true, 'Never leaves the Finance zone.'),
    c('promise_note', 'STRING', 'Confidential', false, 'What the customer promised, and when.'),
  ],
  'd-bank': [
    c('line_id', 'STRING', 'Internal', false, 'One row per statement line.'),
    c('booked_on', 'DATE', 'Internal', false, 'Booking date at the bank.'),
    c('amount_jpy', 'NUMERIC', 'Confidential', false, 'Signed amount in yen.'),
    c('account_number', 'STRING', 'Restricted', true, 'Our own account. Masked to the last four digits.'),
    c('payer_name', 'STRING', 'Restricted', true, 'Personal data when the payer is a sole trader.'),
    c('payer_account', 'STRING', 'Restricted', true, 'Never shown to an agent.'),
    c('narrative', 'STRING', 'Confidential', false, 'The text the payer typed.'),
  ],
  'd-crm': [
    c('account_id', 'STRING', 'Internal', false, 'One row per customer account.'),
    c('company_name', 'STRING', 'Internal', false, 'Trading name.'),
    c('tier', 'STRING', 'Confidential', false, 'Pricing tier A to D.'),
    c('owner', 'STRING', 'Internal', false, 'The account owner at Hinoki.'),
    c('contact_name', 'STRING', 'Confidential', true, 'Personal data.'),
    c('contact_phone', 'STRING', 'Confidential', true, 'Personal data.'),
    c('credit_limit_jpy', 'NUMERIC', 'Restricted', true, 'Set by Finance. Not visible to the quote desk.'),
    c('notes', 'STRING', 'Confidential', false, 'Conversation notes.'),
  ],
  'd-orders': [
    c('order_id', 'STRING', 'Internal', false, 'Order number.'),
    c('line_no', 'INT64', 'Internal', false, 'Line within the order.'),
    c('ordered_on', 'DATE', 'Internal', false, 'Order date.'),
    c('account_id', 'STRING', 'Internal', false, 'Removed in the view Operations reads.'),
    c('sku', 'STRING', 'Internal', false, 'Product code.'),
    c('quantity', 'NUMERIC', 'Internal', false, 'Units ordered.'),
    c('unit_price_jpy', 'NUMERIC', 'Confidential', true, 'Masked outside the Sales zone.'),
    c('promised_on', 'DATE', 'Internal', false, 'Delivery date promised to the customer.'),
  ],
  'd-pricebook': [
    c('sku', 'STRING', 'Internal', false, 'Product code.'),
    c('list_price_jpy', 'NUMERIC', 'Internal', false, 'Public list price.'),
    c('tier', 'STRING', 'Confidential', false, 'Pricing tier A to D.'),
    c('tier_discount', 'NUMERIC', 'Confidential', false, 'Discount for the tier.'),
    c('negotiated_price_jpy', 'NUMERIC', 'Confidential', false, 'Agreed price for one named customer.'),
    c('floor_price_jpy', 'NUMERIC', 'Restricted', true, 'The lowest price anyone may quote. Checked by the gateway, never shown.'),
    c('valid_until', 'DATE', 'Internal', false, 'When the price lapses.'),
  ],
  'd-stock': [
    c('movement_id', 'STRING', 'Internal', false, 'One row per movement.'),
    c('moved_at', 'TIMESTAMP', 'Internal', false, 'When the scan happened.'),
    c('sku', 'STRING', 'Internal', false, 'Product code.'),
    c('warehouse', 'STRING', 'Internal', false, 'One of nine warehouses.'),
    c('quantity', 'NUMERIC', 'Internal', false, 'Positive in, negative out.'),
    c('kind', 'STRING', 'Internal', false, 'Receipt, pick, transfer or adjustment.'),
    c('supplier_cost_jpy', 'NUMERIC', 'Confidential', true, 'Removed in the view Sales reads.'),
  ],
  'd-suppliers': [
    c('supplier', 'STRING', 'Internal', false, 'Supplier name.'),
    c('contract_pdf', 'FILE', 'Confidential', false, 'The signed contract.'),
    c('price_list', 'FILE', 'Confidential', false, 'Current prices per product.'),
    c('service_level', 'STRING', 'Internal', false, 'Promised on-time share and lead time.'),
    c('renewal_on', 'DATE', 'Internal', false, 'Next renewal date.'),
    c('signatory', 'STRING', 'Confidential', true, 'Personal data.'),
  ],
  'd-tickets': [
    c('ticket_id', 'STRING', 'Internal', false, 'Ticket number.'),
    c('opened_at', 'TIMESTAMP', 'Internal', false, 'When the customer wrote in.'),
    c('account_id', 'STRING', 'Internal', false, 'Joins to the customer account.'),
    c('subject', 'STRING', 'Internal', false, 'First line of the message.'),
    c('body', 'STRING', 'Confidential', false, 'The conversation. Card numbers are stripped on arrival.'),
    c('customer_email', 'STRING', 'Confidential', true, 'Personal data.'),
    c('satisfaction', 'INT64', 'Internal', false, 'One to five, when the customer answered.'),
  ],
  'd-hr': [
    c('employee_id', 'STRING', 'Restricted', true, 'Sealed zone.'),
    c('full_name', 'STRING', 'Restricted', true, 'Sealed zone.'),
    c('contract', 'FILE', 'Restricted', true, 'Sealed zone.'),
    c('salary_jpy', 'NUMERIC', 'Restricted', true, 'Sealed zone.'),
    c('review_notes', 'STRING', 'Restricted', true, 'Sealed zone.'),
  ],
  'd-runs': [
    c('run_id', 'STRING', 'Internal', false, 'One row per step an agent took.'),
    c('at', 'TIMESTAMP', 'Internal', false, 'When it happened.'),
    c('agent', 'STRING', 'Internal', false, 'Which agent acted.'),
    c('tool', 'STRING', 'Internal', false, 'The tool it called.'),
    c('outcome', 'STRING', 'Internal', false, 'Allowed, stopped, or sent to a person.'),
    c('rule', 'STRING', 'Internal', false, 'The rule that fired, if one did.'),
    c('cost_usd', 'NUMERIC', 'Internal', false, 'Model and compute cost of the step.'),
    c('payload', 'JSON', 'Confidential', true, 'Business data is removed before the step is stored here.'),
  ],
}

const generic: Column[] = [
  c('id', 'STRING', 'Internal', false, 'One row per record.'),
  c('created_at', 'TIMESTAMP', 'Internal', false, 'When the record was written.'),
  c('updated_at', 'TIMESTAMP', 'Internal', false, 'When it last changed.'),
  c('owner', 'STRING', 'Internal', false, 'The person or team responsible.'),
  c('details', 'JSON', 'Confidential', true, 'Not yet classified column by column, so it is masked.'),
]

export const columnsFor = (datasetId: string): Column[] => byDataset[datasetId] ?? generic
