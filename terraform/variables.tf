variable "project_prefix" {
  description = "Short prefix for every project id. Project ids are global, so pick something unique, for example aix plus a few random letters."
  type        = string

  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{2,13}$", var.project_prefix))
    error_message = "Use 3 to 14 lowercase letters, digits or hyphens, starting with a letter."
  }
}

variable "billing_account" {
  description = "Billing account id to attach to the projects, in the form XXXXXX-XXXXXX-XXXXXX."
  type        = string
}

variable "org_id" {
  description = "Numeric organisation id. Leave null for an account without an organisation; the folder is then skipped and projects are created without a parent."
  type        = string
  default     = null
}

variable "folder_name" {
  description = "Display name of the folder that holds the cell. Only used when org_id is set."
  type        = string
  default     = "aix"
}

variable "region" {
  description = "Region for data sets and other regional resources."
  type        = string
  default     = "asia-northeast1"
}

variable "zones" {
  description = "Data zones to create. Each key becomes one isolated project with its own data set and agent identity."
  type = map(object({
    display_name = string
  }))
  default = {
    finance = { display_name = "Finance" }
    sales   = { display_name = "Sales and customers" }
  }

  validation {
    condition     = alltrue([for k in keys(var.zones) : can(regex("^[a-z][a-z0-9]{1,9}$", k))])
    error_message = "Zone keys must be 2 to 10 lowercase letters or digits, starting with a letter."
  }
}

variable "deletion_policy" {
  description = "DELETE lets `terraform destroy` remove the projects, which suits a playground. Use PREVENT for anything you care about."
  type        = string
  default     = "DELETE"
}
