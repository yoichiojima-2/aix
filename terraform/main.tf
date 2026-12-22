# A playground cell for aix.
#
#   folder "aix"                      (only when an organisation is given)
#   |-- <prefix>-platform             control plane and the audit trail, no business data
#   |-- <prefix>-zone-finance         one project per data zone:
#   |-- <prefix>-zone-sales             its own data set and its own agent identity
#
# The point of the layout is isolation: an agent identity is created inside its
# zone's project and is granted nothing outside it.

locals {
  in_org    = var.org_id != null
  folder_id = local.in_org ? google_folder.cell[0].folder_id : null

  labels = {
    app = "aix"
  }

  platform_services = [
    "bigquery.googleapis.com",
    "logging.googleapis.com",
    "pubsub.googleapis.com",
    "run.googleapis.com",
    "secretmanager.googleapis.com",
  ]

  zone_services = [
    "bigquery.googleapis.com",
    "iam.googleapis.com",
    "storage.googleapis.com",
  ]

  zone_service_pairs = {
    for pair in setproduct(keys(var.zones), local.zone_services) :
    "${pair[0]}/${pair[1]}" => { zone = pair[0], service = pair[1] }
  }
}

resource "google_folder" "cell" {
  count        = local.in_org ? 1 : 0
  display_name = var.folder_name
  parent       = "organizations/${var.org_id}"

  # Folders are protected from deletion by default. A playground should be removable.
  deletion_protection = var.deletion_policy != "DELETE"
}

# --- Platform project -------------------------------------------------------

resource "google_project" "platform" {
  name                = "aix platform"
  project_id          = "${var.project_prefix}-platform"
  folder_id           = local.folder_id
  billing_account     = var.billing_account
  auto_create_network = false
  deletion_policy     = var.deletion_policy
  labels              = merge(local.labels, { role = "platform" })
}

resource "google_project_service" "platform" {
  for_each           = toset(local.platform_services)
  project            = google_project.platform.project_id
  service            = each.value
  disable_on_destroy = false
}

# Every zone's audit logs land here. Agents get no access to this data set.
resource "google_bigquery_dataset" "audit" {
  project       = google_project.platform.project_id
  dataset_id    = "aix_audit"
  friendly_name = "aix audit trail"
  location      = var.region
  labels        = local.labels

  depends_on = [google_project_service.platform]
}

# --- One project per zone ---------------------------------------------------

resource "google_project" "zone" {
  for_each            = var.zones
  name                = "aix zone ${each.key}"
  project_id          = "${var.project_prefix}-zone-${each.key}"
  folder_id           = local.folder_id
  billing_account     = var.billing_account
  auto_create_network = false
  deletion_policy     = var.deletion_policy
  labels              = merge(local.labels, { role = "zone", zone = each.key })
}

resource "google_project_service" "zone" {
  for_each           = local.zone_service_pairs
  project            = google_project.zone[each.value.zone].project_id
  service            = each.value.service
  disable_on_destroy = false
}

resource "google_bigquery_dataset" "zone" {
  for_each      = var.zones
  project       = google_project.zone[each.key].project_id
  dataset_id    = each.key
  friendly_name = each.value.display_name
  description   = "Governed data for the ${each.value.display_name} zone."
  location      = var.region
  labels        = merge(local.labels, { zone = each.key })

  depends_on = [google_project_service.zone]
}

# The identity agents of this zone run as. It lives in the zone's own project
# and is granted read access to that zone's data set and nothing else.
resource "google_service_account" "agent" {
  for_each     = var.zones
  project      = google_project.zone[each.key].project_id
  account_id   = "agent-${each.key}"
  display_name = "aix agent, ${each.value.display_name} zone"

  depends_on = [google_project_service.zone]
}

resource "google_bigquery_dataset_iam_member" "agent_reads_own_zone" {
  for_each   = var.zones
  project    = google_project.zone[each.key].project_id
  dataset_id = google_bigquery_dataset.zone[each.key].dataset_id
  role       = "roles/bigquery.dataViewer"
  member     = google_service_account.agent[each.key].member
}

resource "google_project_iam_member" "agent_runs_queries" {
  for_each = var.zones
  project  = google_project.zone[each.key].project_id
  role     = "roles/bigquery.jobUser"
  member   = google_service_account.agent[each.key].member
}

# --- Audit trail ------------------------------------------------------------

# Send each zone's audit logs to the platform project, out of the agents' reach.
resource "google_logging_project_sink" "zone_audit" {
  for_each               = var.zones
  project                = google_project.zone[each.key].project_id
  name                   = "aix-audit"
  destination            = "bigquery.googleapis.com/projects/${google_project.platform.project_id}/datasets/${google_bigquery_dataset.audit.dataset_id}"
  filter                 = "logName:\"cloudaudit.googleapis.com\""
  unique_writer_identity = true

  bigquery_options {
    use_partitioned_tables = true
  }
}

resource "google_bigquery_dataset_iam_member" "sink_writes_audit" {
  for_each   = var.zones
  project    = google_project.platform.project_id
  dataset_id = google_bigquery_dataset.audit.dataset_id
  role       = "roles/bigquery.dataEditor"
  member     = google_logging_project_sink.zone_audit[each.key].writer_identity
}
