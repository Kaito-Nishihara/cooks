#!/usr/bin/env bash
# サービスのイメージを作り、PostgreSQL とつないで起動できることを確かめる。道具のコンテナの中で動く。
# クラスタは使わない。確かめ終えたら、作った PostgreSQL とネットワークを消す。イメージは残す。
#
# 確かめること(「共通設計: 実行環境」の 4.7、決定の記録 0070):
#   3 つのサービスのイメージが作れる
#   コンテナを、管理者でない利用者で動かす
#   動かす段に、ビルドの道具が入っていない
#   設定を環境変数と鍵のファイルで渡すと、3 つとも要求を受けられる状態(ready)になる
set -uo pipefail

readonly TOOLS="/work/deploy/tools/bin/tools"
readonly SERVICES=(auth-service book-service kitchen-service)
readonly PREFIX="recipe-book-image-test"
readonly NETWORK="${PREFIX}"
readonly POSTGRES_IMAGE="postgres:18-alpine"
readonly INIT_SCRIPT="/work/services/test-db/init-test-databases.sh"
readonly READY_TIMEOUT_SECONDS=120

passed=0
failed=0
work_dir="$(mktemp -d)"

# 条件を 1 つ確かめる。引数は、名前と、成り立つべきコマンド
check() {
  local name="$1"
  shift
  if "$@" >/dev/null 2>&1; then
    printf 'ok   %s\n' "${name}"
    passed=$((passed + 1))
  else
    printf 'FAIL %s\n' "${name}"
    failed=$((failed + 1))
  fi
}

image_of() { printf 'recipe-book/%s:dev' "$1"; }
container_of() { printf '%s-%s' "${PREFIX}" "$1"; }

# 前の実行で残ったものも含めて、作ったコンテナとネットワークを消す
cleanup() {
  local name
  for name in postgres "${SERVICES[@]}"; do
    docker rm -f "$(container_of "${name}")" >/dev/null 2>&1 || true
  done
  docker network disconnect "${NETWORK}" "$(hostname)" >/dev/null 2>&1 || true
  docker network rm "${NETWORK}" >/dev/null 2>&1 || true
  rm -rf "${work_dir}"
}
trap cleanup EXIT

image_exists() { docker image inspect "$(image_of "$1")"; }

# 利用者が、名前でも番号でも管理者(root、0)でない
runs_as_non_root() {
  local user
  user="$(docker image inspect "$(image_of "$1")" --format '{{.Config.User}}')"
  [ -n "${user}" ] && [ "${user}" != "root" ] && [ "${user}" != "0" ]
}

# 動かす段に、Maven とコンパイラーが入っていない
has_no_build_tools() {
  docker run --rm --entrypoint sh "$(image_of "$1")" -c '! command -v mvn && ! command -v javac'
}

# 要求を受けられる状態(ready)になるまで待つ
wait_ready() {
  local url
  url="http://$(container_of "$1"):9000/q/health/ready"
  local deadline=$((SECONDS + READY_TIMEOUT_SECONDS))
  until curl -fsS -o /dev/null "${url}"; do
    [ "${SECONDS}" -lt "${deadline}" ] || return 1
    sleep 2
  done
}

# 公開の鍵の一覧に、鍵が 1 つ以上ある。auth-service が鍵のファイルを読めたことを示す
publishes_keys() {
  curl -fsS "http://$(container_of auth-service):8080/internal/auth/keys" | jq -e '.keys | length > 0'
}

# サービスのコンテナを作る。起動は、鍵のファイルを入れてから別に行う
create_service() {
  local name="$1" database="$2"
  shift 2
  docker create --name "$(container_of "${name}")" --network "${NETWORK}" \
    -e TZ=UTC \
    -e QUARKUS_DATASOURCE_JDBC_URL="jdbc:postgresql://$(container_of postgres):5432/${database}_test" \
    -e QUARKUS_DATASOURCE_USERNAME="${database}_app" \
    -e QUARKUS_DATASOURCE_PASSWORD=not-checked \
    "$@" "$(image_of "${name}")" >/dev/null
}

start_postgres() {
  docker run -d --name "$(container_of postgres)" --network "${NETWORK}" \
    -e POSTGRES_HOST_AUTH_METHOD=trust --tmpfs /var/lib/postgresql \
    "${POSTGRES_IMAGE}" >/dev/null || return 1
  local deadline=$((SECONDS + 60))
  # 初期化用の仮のサーバーを起動済みと見なさないよう、TCP で確かめる(services/compose.yaml と同じ)
  until docker exec "$(container_of postgres)" pg_isready -h 127.0.0.1 -U postgres >/dev/null 2>&1; do
    [ "${SECONDS}" -lt "${deadline}" ] || return 1
    sleep 1
  done
  # テストと同じ手順で、サービスごとの利用者とデータベースを作る
  docker exec -i -e POSTGRES_USER=postgres "$(container_of postgres)" sh <"${INIT_SCRIPT}"
}

start_services() {
  # 署名の鍵は、ここで使い捨てに作る。リポジトリにもホスト側にも残さない
  local key="${work_dir}/signing-key.pem"
  openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "${key}" 2>/dev/null || return 1
  # コンテナの中の利用者(管理者でない)が読めるようにする。消える鍵なので、読み取りを絞らない
  chmod 644 "${key}"

  create_service auth-service auth \
    -e APP_AUTH_WEB_ORIGIN=http://localhost:8080 \
    -e APP_AUTH_SIGNING_KEY_FILE=/tmp/signing-key.pem || return 1
  docker cp "${key}" "$(container_of auth-service):/tmp/signing-key.pem" || return 1

  local keys_url
  keys_url="http://$(container_of auth-service):8080/internal/auth/keys"
  create_service book-service book -e MP_JWT_VERIFY_PUBLICKEY_LOCATION="${keys_url}" || return 1
  create_service kitchen-service kitchen -e MP_JWT_VERIFY_PUBLICKEY_LOCATION="${keys_url}" || return 1

  local name
  for name in "${SERVICES[@]}"; do
    docker start "$(container_of "${name}")" >/dev/null || return 1
  done
}

show_logs_on_failure() {
  [ "${failed}" -eq 0 ] && return 0
  local name
  for name in "${SERVICES[@]}"; do
    printf '\n# %s のログ(最後の 30 行)\n' "${name}"
    docker logs --tail 30 "$(container_of "${name}")" 2>&1 || true
  done
}

cleanup
work_dir="$(mktemp -d)"

echo "# イメージを作る"
check "3 つのイメージを作れる" bash "${TOOLS}" build
for name in "${SERVICES[@]}"; do
  check "${name}: イメージがある" image_exists "${name}"
  check "${name}: 管理者でない利用者で動かす" runs_as_non_root "${name}"
  check "${name}: 動かす段にビルドの道具がない" has_no_build_tools "${name}"
done

echo "# PostgreSQL とつないで起動する"
docker network create "${NETWORK}" >/dev/null
# このコンテナから、サービスの稼働の確認に届くようにする
docker network connect "${NETWORK}" "$(hostname)"
check "PostgreSQL が起動する" start_postgres
check "3 つのサービスのコンテナが起動する" start_services
for name in "${SERVICES[@]}"; do
  check "${name}: 要求を受けられる状態になる" wait_ready "${name}"
done
check "auth-service: 鍵のファイルを読み、公開の鍵を配る" publishes_keys

show_logs_on_failure

printf '\n%d 件が通り、%d 件が失敗した\n' "${passed}" "${failed}"
[ "${failed}" -eq 0 ]
