#!/bin/bash
# GCE Debian 12。启动脚本由实例元数据提供，发布包不包含任何私钥或数据库口令。
set -euo pipefail
umask 077
domain=mini-rouge.shieldcooper.com
root=/opt/mini-rouge
script=$(realpath "$0")
install -d -m 700 "$root" "$root/tls"
cd "$root"
exec 9>.startup.lock
flock -n 9 || exit 0
tmp=$(mktemp -d "$root/.setup.XXXXXXXX")
cleanup() {
  local status=$?
  rm -rf -- "$tmp"
  if (( status != 0 )); then echo MINI_ROUGE_STARTUP_FAILED > /dev/ttyS0; fi
}
trap cleanup EXIT

metadata() {
  curl -qfsS --noproxy '*' --max-time 10 --retry 3 -H 'Metadata-Flavor: Google' \
    "http://metadata.google.internal/computeMetadata/v1/instance/$1"
}

if [[ ${1:-} != --retry-origin ]]; then
  bucket=$(metadata attributes/mr-bucket)
  sha=$(metadata attributes/mr-sha256)
  [[ $bucket =~ ^[a-z0-9][a-z0-9._-]+[a-z0-9]$ && $sha =~ ^[a-f0-9]{64}$ ]] ||
    { echo '请检查 mr-bucket 和 mr-sha256。' >&2; exit 1; }

  # GCE 用路由通告下发 IPv6 默认路由。Docker 开启转发后，内核仍需接收通告。
  nic=$(ip -4 route show default | awk '{for (i=1;i<NF;i++) if ($i=="dev") {print $(i+1); exit}}')
  ra="/proc/sys/net/ipv6/conf/$nic/accept_ra"
  if [[ -n $nic && -f $ra && $(<"$ra") == 1 ]]; then
    echo 2 > "$ra"
    printf 'net.ipv6.conf.%s.accept_ra=2\n' "$nic" > /etc/sysctl.d/90-mini-rouge-ipv6.conf
  fi

  if ! docker compose version >/dev/null 2>&1 || ! command -v jq >/dev/null; then
    (
      umask 022
      export DEBIAN_FRONTEND=noninteractive
      install -d -m 755 /etc/apt/keyrings
      curl -q6fsS --retry 4 --max-time 60 https://download.docker.com/linux/debian/gpg -o "$tmp/docker.asc"
      install -m 644 "$tmp/docker.asc" /etc/apt/keyrings/docker.asc
      echo 'deb [signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/debian bookworm stable' \
        > /etc/apt/sources.list.d/docker.list
      apt-get -o Acquire::Retries=3 update
      apt-get -o Acquire::Retries=3 -o DPkg::Lock::Timeout=180 install -y --no-install-recommends \
        docker-ce docker-ce-cli containerd.io docker-compose-plugin jq openssl ca-certificates
    )
  fi
  systemctl enable --now docker.service

  # 每次开机核对本地缓存，只在版本变化或缓存丢失、损坏时重新下载。
  if [[ ! -f release.tar.gz ]] || ! printf '%s  release.tar.gz\n' "$sha" | sha256sum -c --status; then
    metadata service-accounts/default/token |
      jq -er '.access_token | select(type == "string" and length > 0) | "Authorization: Bearer " + .' |
      curl -q4fsS --retry-all-errors --retry 16 --retry-delay 30 --retry-max-time 600 --max-time 1200 -H @- -o "$tmp/release.tar.gz" \
        "https://storage.googleapis.com/$bucket/release/mini-rouge.tar.gz"
    printf '%s  %s\n' "$sha" "$tmp/release.tar.gz" | sha256sum -c -
    mv "$tmp/release.tar.gz" release.tar.gz
  fi
  if [[ ! -f .installed || $(<.installed) != "$sha" ]] ||
    ! docker image inspect mini-rouge-prod-web:latest mini-rouge-prod-api:latest mini-rouge-prod-db:latest >/dev/null 2>&1; then
    tar -xzf release.tar.gz -C "$tmp" --no-same-owner
    docker load -i "$tmp/images.tar"
    docker image inspect mini-rouge-prod-web:latest mini-rouge-prod-api:latest mini-rouge-prod-db:latest >/dev/null
    rm -f .version .update-pending
    install -m 600 "$tmp/compose.prod.yaml" compose.prod.yaml
    install -Dm 700 "$tmp/deploy/backup.sh" deploy/backup.sh
    for ext in service timer; do
      install -m 600 "$tmp/deploy/backup.$ext" "deploy/backup.$ext"
      install -m 644 "deploy/backup.$ext" "/etc/systemd/system/mini-rouge-backup.$ext"
    done
    systemctl daemon-reload
    printf '%s\n' "$sha" > .installed
  fi

  # 更新器与初始化脚本由同一管理员在创建实例时提供。发布身份无权修改这些文件。
  metadata attributes/mr-update-script > "$tmp/update.sh"
  bash -n "$tmp/update.sh"
  install -m 700 "$tmp/update.sh" deploy/update.sh
  for ext in service timer; do
    metadata "attributes/mr-update-$ext" > "$tmp/update.$ext"
    install -m 644 "$tmp/update.$ext" "/etc/systemd/system/mini-rouge-update.$ext"
  done
  systemctl daemon-reload
  bash deploy/update.sh --recover

  if [[ ! -e .env.prod ]]; then
    {
      printf 'PROD_DB_PASSWORD='
      openssl rand -hex 32
      printf 'PROD_DB_ROOT_PASSWORD='
      openssl rand -hex 32
      printf 'TLS_DIR=./tls\nHTTPS_BIND=[::]:443\nBACKUP_BUCKET=%s\n' "$bucket"
      printf 'WEB_IMAGE=mini-rouge-prod-web:latest\nAPI_IMAGE=mini-rouge-prod-api:latest\nMYSQL_IMAGE=mini-rouge-prod-db:latest\n'
    } > "$tmp/env"
    mv "$tmp/env" .env.prod
  fi

  if [[ ! -e tls/privkey.pem ]]; then
    openssl genrsa -out "$tmp/privkey.pem" 2048
    mv "$tmp/privkey.pem" tls/privkey.pem
  fi
fi

# 单独验证 Cloudflare Origin RSA 签发链、服务器用途、主机名和本机公钥。
if [[ ! -s tls/origin-ca.pem ]]; then
  curl -q6fsS --retry 4 --max-time 60 https://developers.cloudflare.com/ssl/static/origin_ca_rsa_root.pem -o "$tmp/ca"
  openssl x509 -in "$tmp/ca" -out tls/origin-ca.pem
fi
valid_origin() {
  [[ -s $1 ]] &&
    openssl verify -trusted tls/origin-ca.pem -purpose sslserver -verify_hostname "$domain" "$1" >/dev/null &&
    openssl x509 -in "$1" -pubkey -noout | cmp -s - "$tmp/public.pem"
}

openssl pkey -in tls/privkey.pem -pubout > "$tmp/public.pem"
if ! valid_origin tls/fullchain.pem; then
  if [[ ${1:-} != --retry-origin ]]; then
    openssl req -new -sha256 -key tls/privkey.pem -subj "/CN=$domain" \
      -addext "subjectAltName=DNS:$domain" -out tls/origin.csr
    { printf '\n'; cat tls/origin.csr; } > /dev/ttyS0
    [[ $script == "$root/gce-startup.sh" ]] || install -m 700 "$script" "$root/gce-startup.sh"
    if ! systemctl is-active --quiet mini-rouge-origin.timer; then
      systemd-run --unit=mini-rouge-origin --on-active=1min --on-unit-inactive=1min \
        --timer-property=AccuracySec=5s "$root/gce-startup.sh" --retry-origin
    fi
  fi
  metadata attributes/origin-cert > "$tmp/cert" 2>/dev/null || exit 0
  valid_origin "$tmp/cert" || { echo MINI_ROUGE_CERT_REJECTED > /dev/ttyS0; exit 0; }
  mv "$tmp/cert" tls/fullchain.pem
fi

docker compose --env-file .env.prod -f compose.prod.yaml up -d --no-build --pull never --wait --wait-timeout 300
curl -q6fsS --noproxy '*' --max-time 10 --retry 2 --resolve "$domain:443:[::1]" \
  --cacert tls/origin-ca.pem "https://$domain/api/health" -o /dev/null
systemctl enable --now mini-rouge-backup.timer mini-rouge-update.timer
if systemctl is-active --quiet mini-rouge-origin.timer; then
  systemctl stop mini-rouge-origin.timer
fi
echo MINI_ROUGE_READY > /dev/ttyS0
