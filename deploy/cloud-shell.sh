#!/usr/bin/env bash
# 在 Google Cloud Shell 内手动执行。plan 只读，create 仅创建新资源，status 只读，cert 仅下发公开证书。
set -euo pipefail
umask 077
die() { echo "$*" >&2; exit 1; }
mode=${1:-}
project=${2:-}
case "$mode:$#" in
  plan:2|create:2|status:2|cert:3) ;;
  *) die '用法：bash deploy/cloud-shell.sh plan|create|status|cert PROJECT_ID [origin.pem]' ;;
esac
[[ $project =~ ^[a-z][a-z0-9-]{4,28}[a-z0-9]$ ]] || die '请显式指定有效的项目 ID。'
[[ $(gcloud config get-value project) == "$project" ]] || die 'Cloud Shell 当前项目与指定 ID 不一致。'
project_gcloud() { gcloud --quiet --project="$project" "$@"; }
[[ $(project_gcloud projects describe "$project" --format='value(lifecycleState)') == ACTIVE ]] || die '项目不可用。'

region=us-west1
zone=us-west1-b
vm=mini-rouge
network=mr-game
subnet=mr-game-west
firewall=mr-cloudflare-https
tag=mr-origin
account=mr-runtime
email="$account@$project.iam.gserviceaccount.com"
bucket="$project-mini-rouge"
release=mini-rouge.tar.gz
domain=mini-rouge.shieldcooper.com
# https://www.cloudflare.com/ips-v6/，与 deploy/nginx.conf 同步维护。
cf6=2400:cb00::/32,2606:4700::/32,2803:f800::/32,2405:b500::/32,2405:8100::/32,2a06:98c0::/29,2c0f:f248::/32
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT

check_vm() {
  project_gcloud beta compute instances describe "$vm" --zone="$zone" \
    --format='json(labels,serviceAccounts,networkInterfaces,status)' |
    jq -er --arg email "$email" --arg subnet "$subnet" '
      .networkInterfaces[0] as $nic | $nic.ipv6AccessConfigs[0] as $v6 |
      select(.labels.app == "mini-rouge" and .serviceAccounts[0].email == $email and
        (.networkInterfaces | length) == 1 and ($nic.subnetwork | endswith("/subnetworks/" + $subnet)) and
        ($nic.accessConfigs // []) == [] and $v6.networkTier == "STANDARD" and $v6.externalIpv6) |
      "VM \(.status)   IPv6 STANDARD   AAAA \($v6.externalIpv6)"' ||
    die '实例身份或公网地址与部署计划不符。'
}

if [[ $mode == status || $mode == cert ]]; then
  check_vm
  # 串口可能混有系统日志，只提取最近一份公开 CSR 和部署状态。
  project_gcloud compute instances get-serial-port-output "$vm" --zone="$zone" --port=1 --start=0 |
    tr -d '\r' | awk -v csr="$tmp/request" '
      /^MINI_ROUGE_(READY|STARTUP_FAILED|CERT_REJECTED)$/ {print}
      /^MINI_ROUGE_(UPDATED|ROLLED_BACK) v[0-9]+[.][0-9]+[.][0-9]+$/ {print}
      /^-----BEGIN CERTIFICATE REQUEST-----$/ {buf=$0 ORS; next}
      buf && /^[a-zA-Z0-9+\/=]+$/ {buf=buf $0 ORS}
      buf && /^-----END CERTIFICATE REQUEST-----$/ {print buf $0 > csr; close(csr); buf=""}'
  if [[ $mode == status ]]; then
    if [[ -s $tmp/request ]]; then openssl req -in "$tmp/request" -verify -outform PEM; fi
    exit 0
  fi
  [[ -s $tmp/request && -s $3 ]] || die '缺少公开 CSR 或已签发的源站证书。'
  if grep -q 'PRIVATE KEY' -- "$3"; then die '拒绝包含私钥的文件。'; fi
  openssl x509 -in "$3" -out "$tmp/origin.pem"
  curl -qfsS --retry 3 --max-time 30 https://developers.cloudflare.com/ssl/static/origin_ca_rsa_root.pem -o "$tmp/origin-ca.pem"
  openssl verify -trusted "$tmp/origin-ca.pem" -purpose sslserver \
    -verify_hostname "$domain" "$tmp/origin.pem"
  openssl req -in "$tmp/request" -verify -pubkey -noout > "$tmp/public.pem"
  openssl x509 -in "$tmp/origin.pem" -pubkey -noout | cmp -s - "$tmp/public.pem" || die '证书与 CSR 不匹配。'
  project_gcloud compute instances add-metadata "$vm" --zone="$zone" --metadata-from-file="origin-cert=$tmp/origin.pem"
  exit 0
fi

# 对预览参数和已有资源先做只读检查。命令失败时终止，避免把权限错误视作名称可用。
[[ -s $release && -s deploy/gce-startup.sh ]] || die '当前目录缺少发布包或 deploy/gce-startup.sh。'
sha=$(sha256sum "$release" | cut -d' ' -f1)
echo "项目 $project   账号 $(project_gcloud auth list --filter=status=ACTIVE --format='value(account)')"
echo "$zone   $vm   e2-micro   Debian 12   30 GB pd-standard   IPv6 STANDARD   Cloudflare TCP 443"
echo "$network / $subnet   $email   gs://$bucket   mysql/ 保留 14 天   SHA256 $sha"
echo '免费额度由结算账号下各项目共享，创建前请核对已有用量。'
require_standard_ipv6() {
  CLOUDSDK_PAGER=cat project_gcloud beta compute "$@" create --help |
    grep -A 12 -F -- '--ipv6-network-tier' | grep -F STANDARD >/dev/null ||
    die '请使用支持 IPv6 Standard 的最新 Google Cloud CLI beta。'
}
require_standard_ipv6 networks subnets
require_standard_ipv6 instances
for key in disableAllIpv6 disableVpcExternalIpv6; do
  policy=$(gcloud resource-manager org-policies describe "compute.$key" --project="$project" --effective --format=json)
  jq -e '.booleanPolicy.enforced != true' <<< "$policy" >/dev/null || die "当前项目禁止 IPv6 子网，检查 compute.$key。"
done
require_unused_name() {
  local field=$1 name=$2 found
  shift 2
  found=$(project_gcloud "$@" list --format="value($field)")
  if grep -Fxq -- "$name" <<< "$found"; then die "资源已存在，停止创建：$name"; fi
}
require_unused_name name "$vm" compute instances
require_unused_name name "$vm" compute disks
require_unused_name name "$network" compute networks
require_unused_name name "$subnet" compute networks subnets
require_unused_name name "$firewall" compute firewall-rules
require_unused_name email "$email" iam service-accounts
require_unused_name name "$bucket" storage buckets
[[ $mode == create ]] || exit 0

# 仅新建。若中途失败，先检查已创建的资源，不自动删除或复用。
project_gcloud compute networks create "$network" --subnet-mode=custom
project_gcloud beta compute networks subnets create "$subnet" --region="$region" --network="$network" \
  --range=10.42.0.0/24 --enable-private-ip-google-access --stack-type=IPV4_IPV6 \
  --ipv6-access-type=EXTERNAL --ipv6-network-tier=STANDARD
project_gcloud compute firewall-rules create "$firewall" --network="$network" --direction=INGRESS \
  --action=ALLOW --rules=tcp:443 --source-ranges="$cf6" --target-tags="$tag"
project_gcloud iam service-accounts create "$account" --display-name='Mini Rouge runtime'
cat > "$tmp/lifecycle.json" <<'JSON'
{"rule":[{"action":{"type":"Delete"},"condition":{"age":14,"matchesPrefix":["mysql/"]}}]}
JSON
project_gcloud storage buckets create "gs://$bucket" --location="$region" --default-storage-class=STANDARD \
  --uniform-bucket-level-access --public-access-prevention --soft-delete-duration=0 \
  --lifecycle-file="$tmp/lifecycle.json"
project_gcloud storage cp --if-generation-match=0 "./$release" "gs://$bucket/release/$release"
objects="projects/_/buckets/$bucket/objects"
project_gcloud storage buckets add-iam-policy-binding "gs://$bucket" --member="serviceAccount:$email" \
  --role=roles/storage.objectViewer --condition="title=mr-release,expression=resource.name == '$objects/release/$release'"
project_gcloud storage buckets add-iam-policy-binding "gs://$bucket" --member="serviceAccount:$email" \
  --role=roles/storage.objectCreator --condition="title=mr-backup,expression=resource.name.startsWith('$objects/mysql/')"
project_gcloud beta compute instances create "$vm" --zone="$zone" --machine-type=e2-micro --provisioning-model=STANDARD \
  --image-project=debian-cloud --image-family=debian-12 --boot-disk-size=30GB --boot-disk-type=pd-standard \
  --subnet="$subnet" --stack-type=IPV4_IPV6 --no-address --ipv6-network-tier=STANDARD \
  --tags="$tag" --labels=app=mini-rouge --service-account="$email" --scopes=storage-rw \
  --metadata="mr-bucket=$bucket,mr-sha256=$sha,block-project-ssh-keys=TRUE" \
  --metadata-from-file=startup-script=deploy/gce-startup.sh,mr-update-script=deploy/update.sh,mr-update-service=deploy/update.service,mr-update-timer=deploy/update.timer
check_vm
echo "等实例启动后执行 bash deploy/cloud-shell.sh status $project 查看公开 CSR 和部署状态。"
