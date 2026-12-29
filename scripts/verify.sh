#!/bin/sh
# 每次调用独占网络和临时数据，退出时只回收此次 Compose 项目。
set -eu
cd "$(dirname "$0")/.."
role=${1:-}
case "$role" in
  ''|*[!a-z0-9-]*) echo '用法：scripts/verify.sh 岗位代号 [full | api 命令... | browser 命令...]' >&2; exit 2 ;;
esac
shift
target=${1:-verify}
case "$target" in
  verify|full) ;;
  api|browser) shift ;;
  *) echo '只支持 full、api 或 browser' >&2; exit 2 ;;
esac
context=$(docker context show)
socket=$(docker context inspect "$context" --format '{{.Endpoints.docker.Host}}')
case "$socket" in unix://*) ;; *) echo '请切换到本机 Docker context。' >&2; exit 1 ;; esac
case "${DOCKER_HOST:-$socket}" in unix://*) ;; *) echo '请使用本机 Docker 套接字。' >&2; exit 1 ;; esac

project="mr-verify-$role-$$"
label="label=com.docker.compose.project=$project"
resources() {
  docker ps -aq --filter "$label" || return 1
  docker network ls -q --filter "$label" || return 1
  docker volume ls -q --filter "$label"
}
existing=$(resources)
if [ -n "$existing" ]; then
  echo "同名项目已存在，保持原状 $project" >&2
  exit 1
fi

export COMPOSE_DISABLE_ENV_FILE=1
VERIFY_PASSWORD=$(openssl rand -hex 24)
export VERIFY_PASSWORD
VERIFY_ADMIN_PASSWORD=$(openssl rand -hex 24)
export VERIFY_ADMIN_PASSWORD
export VERIFY_BROWSER_IMAGE=${MR_BROWSER_IMAGE:-$project-browser}
compose() {
  docker compose -p "$project" -f compose.verify.yaml "$@"
}
mount_dirs=''
lock=.mr-verify.lock
cleanup() {
  status=$?
  trap - EXIT
  trap '' INT TERM HUP
  compose logs --no-color --tail 20 api web || true
  compose --profile test down --volumes --rmi local --remove-orphans || status=1
  if [ -z "${MR_BROWSER_IMAGE:-}" ] && docker image inspect "$VERIFY_BROWSER_IMAGE" >/dev/null 2>&1; then
    docker image rm "$VERIFY_BROWSER_IMAGE" || status=1
  fi
  if ! remaining=$(resources) || [ -n "$remaining" ]; then
    echo "无法确认资源已清理，保留 $lock 和挂载点，请检查 $project" >&2
    exit 1
  fi
  echo "已核查 $project 无残留容器、网络或卷。"
  for path in $mount_dirs; do
    rmdir "$path" 2>/dev/null || true
  done
  rm -f "$lock/project" && rmdir "$lock" || status=1
  exit "$status"
}
# 同一工作树的只读源码挂载共用子目录。持锁直到容器和本轮新建的空目录回收完毕。
if ! mkdir "$lock" 2>/dev/null; then
  echo "无法独占当前工作树，请检查 $lock/project 并等待上一轮清理完成。" >&2
  exit 1
fi
trap cleanup EXIT
trap 'exit 130' INT TERM HUP
printf '%s\n' "$project" > "$lock/project"

# 源码只读挂载前需先准备子挂载点。只移除由本次创建且仍为空的目录。
for path in dist node_modules local-docs; do
  if mkdir "$path" 2>/dev/null; then
    mount_dirs="$mount_dirs $path"
  else
    test -d "$path"
  fi
done
printf '项目 %s，代码 %s @ %s，Docker %s %s\n' "$project" "$PWD" "$(git rev-parse --short HEAD)" "$context" "$socket"
compose up -d --build --wait --wait-timeout 120 api web
for service in api web; do
  container=$(compose ps -q "$service")
  source_dir=$(docker inspect "$container" --format '{{range .Mounts}}{{if eq .Destination "/app"}}{{.Source}}{{end}}{{end}}')
  test "${source_dir#/host_mnt}" = "$PWD" || { echo "$service 挂载目录异常 $source_dir" >&2; exit 1; }
  echo "$service 已挂载 $source_dir"
done
compose ps
compose exec -T db sh -ec 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u"$MYSQL_USER" "$MYSQL_DATABASE" -e "SELECT @@global.time_zone, @@session.time_zone, NOW(), UTC_TIMESTAMP()"'
case "$target" in
  api) compose exec -T api "$@" ;;
  verify|full) compose exec -T api sh -ec 'npm run check && npm test && npm run build' ;;
esac
if [ "$target" = full ] || [ "$target" = browser ]; then
  if [ -n "${MR_BROWSER_IMAGE:-}" ]; then
    docker image inspect "$VERIFY_BROWSER_IMAGE" >/dev/null
  else
    compose build browser
  fi
  capture=/app/local-docs
  if [ -n "${MR_CAPTURE:-}" ]; then
    case "$MR_CAPTURE" in *[!a-zA-Z0-9_-]*) echo '截图目录名只接受字母、数字、下划线与短横线' >&2; exit 2 ;; esac
    mkdir -p "local-docs/$MR_CAPTURE"
    capture="$PWD/local-docs/$MR_CAPTURE:/app/local-docs"
  fi
  if [ "$target" = browser ]; then
    compose run --rm -T --no-deps -v "$capture" browser "$@"
  else
    for mobile in 0 1; do
      compose run --rm -T --no-deps -v "$capture" -e "QA_MOBILE=$mobile" browser
    done
  fi
fi
