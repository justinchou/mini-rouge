#!/usr/bin/env bash
# 在已授权的 Google Cloud Shell 中为首个部署项目配置一次 GitHub 发布身份。
set -euo pipefail
project=project-67ea5cc7-cc93-4472-9b4
number=1038963728938
[[ $(gcloud config get-value project) == "$project" ]]
[[ $(gcloud projects describe "$project" --format='value(projectNumber)') == "$number" ]]
pool=mini-rouge-releases
bucket=$project-mini-rouge
account=mr-runtime@$project.iam.gserviceaccount.com
root="projects/_/buckets/$bucket"
cloud() { gcloud --quiet --project="$project" "$@"; }

cloud services enable iam.googleapis.com sts.googleapis.com
cloud iam workload-identity-pools create "$pool" --location=global --display-name='Mini Rouge releases'
condition="assertion.repository_owner_id == '2976188' && assertion.repository == 'justinchou/mini-rouge'"
condition+=" && assertion.event_name == 'release' && assertion.ref_type == 'tag'"
condition+=" && assertion.workflow_ref == 'justinchou/mini-rouge/.github/workflows/release.yml@' + assertion.ref"
condition+=" && assertion.ref.matches('^refs/tags/v(0|[1-9][0-9]*)[.](0|[1-9][0-9]*)[.](0|[1-9][0-9]*)$')"
cloud iam workload-identity-pools providers create-oidc github --location=global \
  --workload-identity-pool="$pool" --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping='google.subject=assertion.sub,attribute.owner_id=assertion.repository_owner_id' \
  --attribute-condition="$condition"
principal="principalSet://iam.googleapis.com/projects/$number/locations/global/workloadIdentityPools/$pool/attribute.owner_id/2976188"
cloud storage buckets add-iam-policy-binding "gs://$bucket" --member="$principal" \
  --role=roles/storage.objectCreator --condition="title=mr-publish,expression=resource.name.startsWith('$root/objects/versions/')" >/dev/null
cloud storage buckets add-iam-policy-binding "gs://$bucket" --member="serviceAccount:$account" \
  --role=roles/storage.objectViewer --condition="title=mr-updates,expression=resource.name == '$root' || resource.name.startsWith('$root/objects/versions/')" >/dev/null
echo MR_FEDERATION_CONFIGURED
