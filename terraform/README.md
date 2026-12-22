# Playground cell on Google Cloud

Creates the project layout aix is designed around, so the isolation model can be
tried on a real account:

```
folder "aix"                  only when you give an organisation id
|-- <prefix>-platform         control plane and audit trail, no business data
|-- <prefix>-zone-finance     one project per data zone, each with
|-- <prefix>-zone-sales         its own BigQuery data set and agent identity
```

Each zone's agent identity can read its own zone's data set and run queries in its
own project. It is granted nothing anywhere else. Audit logs from every zone are
routed to a data set in the platform project that agents cannot reach.

## Apply

You need Terraform 1.6 or newer, the gcloud CLI, and permission to create projects
and attach billing (plus folder creation if you use an organisation).

```sh
gcloud auth application-default login
cd terraform
cp terraform.tfvars.example terraform.tfvars   # then edit it
terraform init
terraform plan
terraform apply
```

`terraform destroy` removes everything again.

## Cost

Empty projects, data sets and service accounts cost nothing by themselves. Charges
start when you load data, run queries beyond the free tier, or deploy services.

## Not included yet

- **Service perimeters.** VPC Service Controls needs an organisation and an access
  policy. It is the next step once the layout exists, and it is what turns each
  zone from "separate project" into "data cannot leave".
- **Bridges.** Authorised views between zones.
- **The control plane itself.** Nothing is deployed into the platform project.

## Status

This configuration was written without access to a Google Cloud account and has not
been applied. Read the plan before you apply it.
