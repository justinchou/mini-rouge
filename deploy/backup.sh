#!/usr/bin/env bash
set -euo pipefail
umask 077

env_file=${PROD_ENV_FILE:-.env.prod}
if (( $# == 0 )); then
  bucket=${BACKUP_BUCKET:-$(sed -n 's/^BACKUP_BUCKET=//p' "$env_file")}
  [[ $bucket =~ ^[a-z0-9][a-z0-9._-]+[a-z0-9]$ ]] || { echo '请设置 BACKUP_BUCKET 为纯桶名。' >&2; exit 2; }
  object="mysql/$(date -u +%Y%m%dT%H%M%SZ).sql.gz"
  dir=${TMPDIR:-/var/tmp}
elif [[ $# == 2 && $1 == --local && -n $2 && ! -e $2 && ! -L $2 ]]; then
  dir=$(dirname -- "$2")
else
  echo '用法：bash deploy/backup.sh [--local 新文件.sql.gz]' >&2
  exit 2
fi

tmp=$(mktemp "$dir/.mini-rouge.XXXXXXXXXX")
trap 'rm -f -- "$tmp"' EXIT

docker compose --env-file "$env_file" -f compose.prod.yaml exec -T db sh -ec '
  export MYSQL_PWD="$MYSQL_PASSWORD"
  exec mysqldump -u"$MYSQL_USER" --default-character-set=utf8mb4 \
    --single-transaction --quick --no-tablespaces --set-gtid-purged=OFF \
    --skip-add-drop-table --skip-add-locks "$MYSQL_DATABASE"
' | gzip -1 > "$tmp"

# 完整解压校验 CRC，并拒绝误连空库产生的备份。
gzip -dc "$tmp" | awk '
  /^CREATE TABLE `adventure_players`/ { players=1 }
  /^CREATE TABLE `adventure_action_logs`/ { actions=1 }
  /^CREATE TABLE `adventure_sessions`/ { sessions=1 }
  END { exit !(players && actions && sessions) }
' || { echo '备份文件损坏或游戏表缺失。' >&2; exit 1; }

if (( $# )); then
  ln -- "$tmp" "$2"
  exit 0
fi

digest=$(openssl dgst -md5 -binary "$tmp" | openssl base64 -A)
token=$(curl -qfsS --max-time 10 --retry 2 --noproxy '*' -H 'Metadata-Flavor: Google' \
  http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token |
  jq -er '.access_token | select(type == "string" and length > 0)')

# 令牌通过标准输入传给 curl，避免出现在进程参数中。
status=$(printf 'Authorization: Bearer %s\n' "$token" |
  curl -qfsS --max-time 300 --retry 2 -H @- -H 'Content-Type: application/gzip' \
    -H "Content-MD5: $digest" -H 'x-goog-if-generation-match: 0' \
    -T "$tmp" -o /dev/null -w '%{http_code}' "https://storage.googleapis.com/$bucket/$object")
[[ $status == 200 ]] || { echo "GCS HTTP $status" >&2; exit 1; }
echo "gs://$bucket/$object"
