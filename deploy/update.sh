#!/bin/bash
# 由 mini-rouge-update.timer 执行。仅更新两个应用镜像，沿用本机的 Compose 配置。
set -euo pipefail
umask 077
export LC_ALL=C
domain=mini-rouge.shieldcooper.com
number='(0|[1-9][0-9]*)'
semver="v$number[.]$number[.]$number"
serial() {
  if [[ -c /dev/ttyS0 && -w /dev/ttyS0 && $2 =~ ^$semver$ ]]; then
    printf '%s %s\n' "$1" "$2" > /dev/ttyS0 || true
  fi
}
remove_tag() {
  if docker image inspect "$1" >/dev/null 2>&1; then docker image rm "$1"; fi
}
compose() { docker compose --env-file .env.prod -f compose.prod.yaml "$@"; }
activate() {
  compose up -d --no-deps --no-build --pull never --wait --wait-timeout 150 api web
  curl -q6fsS --noproxy '*' --max-time 10 --retry 4 --retry-delay 3 --retry-all-errors \
    --resolve "$domain:443:[::1]" --cacert tls/origin-ca.pem "https://$domain/api/health" |
    jq -e '.ok == true' >/dev/null
}

# .version 的原子替换是提交点。若替换前断电，下次启动先恢复旧标签。
recover() {
  [[ -s .update-pending ]] || return 0
  local pending service image
  pending=$(<.update-pending)
  if [[ ! -s .version || $(<.version) != "$pending" ]]; then
    echo "回滚未完成的更新 $pending" >&2
    for service in api web; do
      image=mini-rouge-prod-$service
      # 避免覆盖 latest 后失去失败镜像的引用。容器替换成功后按专用标签删除。
      if ! docker image inspect "$image:rejected" >/dev/null 2>&1 &&
          docker image inspect "$image:latest" >/dev/null 2>&1; then
        docker image tag "$image:latest" "$image:rejected"
      fi
      docker image tag "$image:rollback" "$image:latest"
    done
    if [[ ${1:-} != --recover ]]; then activate; fi
    serial MINI_ROUGE_ROLLED_BACK "$pending"
  fi
  rm -f .update-pending
}

clear_rejected() {
  local service
  for service in api web; do remove_tag "mini-rouge-prod-$service:rejected"; done
}

# 开机时由已持有同一把锁的启动脚本调用，稍后由它统一启动三个服务。
clean_staging() { find . -maxdepth 1 -type d -name ".update.????????" -exec rm -rf -- {} +; }
if [[ ${1:-} == --recover ]]; then clean_staging; recover --recover; exit 0; fi
exec 9>.startup.lock
flock -n 9 || exit 0
clean_staging
recover
clear_rejected
tmp=$(mktemp -d .update.XXXXXXXX)
cleanup() {
  rm -rf -- "$tmp"
  if [[ -s .update-pending ]]; then
    recover
    clear_rejected
  fi
}
trap cleanup EXIT
trap 'exit 143' TERM
trap 'exit 130' INT

bucket=$(sed -n 's/^BACKUP_BUCKET=//p' .env.prod)
[[ $bucket =~ ^[a-z0-9][a-z0-9._-]+[a-z0-9]$ ]] || { echo '存储桶名无效。' >&2; exit 1; }
token=$(curl -q4fsS --max-time 10 --retry 2 --noproxy '*' -H 'Metadata-Flavor: Google' \
  http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token |
  jq -er '.access_token | select(type == "string" and length > 0)')
storage() {
  printf 'Authorization: Bearer %s\n' "$token" |
    curl -q4fsS --noproxy '*' --connect-timeout 15 --retry 2 --max-time 600 -H @- "$@"
}

# 只列举一次版本目录，按需翻页。每个可发布版本必须同时包含镜像包和校验文件。
query="https://storage.googleapis.com/storage/v1/b/$bucket/o?prefix=versions%2F&maxResults=1000&fields=items(name),nextPageToken"
page=
while :; do
  storage "$query${page:+&pageToken=$page}" -o "$tmp/list"
  jq -r --arg pattern "\\Aversions/(?<version>$semver)[.](tar[.]gz|sha256)\\z" \
    '.items[]?.name | capture($pattern) | .version' "$tmp/list" >> "$tmp/versions"
  page=$(jq -r '(.nextPageToken // "") | @uri' "$tmp/list")
  [[ -n $page ]] || break
done
version=$(sort -V "$tmp/versions" | uniq -d | tail -n 1)
[[ -n $version ]] || exit 0
if [[ -e .version ]]; then
  current=$(<.version)
  [[ $current =~ ^$semver$ ]] || { echo '当前版本号无效。' >&2; exit 1; }
  [[ $(printf '%s\n' "$current" "$version" | sort -V | tail -n 1) != "$current" ]] || exit 0
fi

url="https://storage.googleapis.com/$bucket/versions/$version"
sha=$(storage "$url.sha256" --max-filesize 128)
[[ $sha =~ ^[0-9a-f]{64}$ ]] || { echo '版本摘要无效。' >&2; exit 1; }
storage "$url.tar.gz" -o "$tmp/release.tar.gz"
printf '%s  %s\n' "$sha" "$tmp/release.tar.gz" | sha256sum -c -
tar -xOzf "$tmp/release.tar.gz" images.tar > "$tmp/images.tar"
tar -xOf "$tmp/images.tar" manifest.json |
  jq -e '[.[].RepoTags[] | sub("^docker[.]io/library/"; "")] | sort ==
    ["mini-rouge-prod-api:latest","mini-rouge-prod-web:latest"]' >/dev/null

# 保存实际运行镜像。保留最近一次回滚标签，不清理其他项目的镜像。
for service in api web; do
  image=$(docker container inspect --format '{{.Image}}' "$(compose ps -q "$service")")
  rollback="mini-rouge-prod-$service:rollback"
  remove_tag "$rollback"
  docker image tag "$image" "$rollback"
done
printf '%s\n' "$version" > "$tmp/version"
cp "$tmp/version" "$tmp/pending"
mv "$tmp/pending" .update-pending
docker image load --platform linux/amd64 -i "$tmp/images.tar"
activate
mv "$tmp/version" .version
rm -f .update-pending
serial MINI_ROUGE_UPDATED "$version"
echo "已更新 Web 和 API 到 $version"
