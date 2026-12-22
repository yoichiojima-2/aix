output "folder" {
  description = "The folder holding the cell, or null when no organisation was given."
  value       = local.in_org ? google_folder.cell[0].name : null
}

output "platform_project" {
  description = "Project id of the control plane."
  value       = google_project.platform.project_id
}

output "zones" {
  description = "Per zone: its project, data set and the identity its agents run as."
  value = {
    for k, z in var.zones : k => {
      project = google_project.zone[k].project_id
      dataset = "${google_project.zone[k].project_id}.${google_bigquery_dataset.zone[k].dataset_id}"
      agent   = google_service_account.agent[k].email
    }
  }
}
