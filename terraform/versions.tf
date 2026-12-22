terraform {
  required_version = ">= 1.6"

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = ">= 6.0"
    }
  }
}

# Credentials come from your own environment (for example
# `gcloud auth application-default login`). Nothing secret belongs in this folder.
provider "google" {
  region = var.region
}
