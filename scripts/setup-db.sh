#!/bin/sh
# 在本地共享的 MySQL 容器内初始化游戏专用库与账号。
set -eu
case "${DOCKER_HOST:-$(docker context inspect "$(docker context show)" --format '{{.Endpoints.docker.Host}}')}" in
  unix://*) ;;
  *) echo '请切换到本机 Docker。' >&2; exit 1 ;;
esac
if [ ! -f .env ]; then
  (umask 077; printf 'DB_PASSWORD=%s\nGAME_BIND=127.0.0.1\n' "$(openssl rand -hex 24)" > .env)
fi
pass=$(sed -n 's/^DB_PASSWORD=//p' .env)
printf '%s\n' "$pass" | grep -Eq '^[0-9a-f]{48}$' || { echo 'DB_PASSWORD 应为 48 位随机十六进制字符串。' >&2; exit 1; }
docker exec -i mysql_server sh -ec 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql --default-character-set=utf8mb4 -uroot' <<SQL
CREATE DATABASE IF NOT EXISTS mini_rouge_dev DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
CREATE USER IF NOT EXISTS 'mini_rouge_app'@'%' IDENTIFIED BY '$pass';
GRANT SELECT,INSERT,UPDATE,DELETE,CREATE,ALTER,INDEX,REFERENCES ON mini_rouge_dev.* TO 'mini_rouge_app'@'%';
SQL
if ! grep -q '^DB_PUBLIC_KEY_B64=' .env; then
  key=$(docker exec mysql_server cat /var/lib/mysql/public_key.pem | base64 | tr -d '\n')
  test -n "$key"
  printf 'DB_PUBLIC_KEY_B64=%s\n' "$key" >> .env
fi
