# サービスのイメージ(「共通設計: 実行環境」の 4.7、決定の記録 0070)。
# 3 つのサービスで 1 つのファイルを使い、SERVICE で作るものを選ぶ。
# 材料は services/ の全体である。共通のライブラリ(service-common)を一緒にビルドするためである。
#
# 作り方(リポジトリの直下で。ふだんは道具のコンテナの build を使う):
#   docker build -f services/Dockerfile --build-arg SERVICE=auth-service -t recipe-book/auth-service:dev services
# ビルドの間だけ使う置き場(--mount=type=cache)を使うので、BuildKit で作る。

# ビルドの段。版は services/compose.yaml の maven と合わせる
FROM maven:3.9.11-eclipse-temurin-21 AS build
ARG SERVICE
WORKDIR /build/services
COPY . .
# テストは走らせない。テストには services/compose.yaml の PostgreSQL が要り、
# イメージを作る前に maven verify で済ませるためである。
# 取ってきたライブラリは、作り直しのたびに取り直さないよう、ビルドの間だけ使う置き場に残す
RUN --mount=type=cache,target=/root/.m2 \
    test -n "${SERVICE}" || { echo "SERVICE を指定してください。例: --build-arg SERVICE=auth-service" >&2; exit 1; }; \
    mvn --batch-mode --no-transfer-progress -pl "${SERVICE}" -am package -Dmaven.test.skip=true

# 動かす段。Quarkus がひな型で使う、Java の実行環境だけが入ったイメージである。
# ビルドの道具とソースは入れない
FROM registry.access.redhat.com/ubi9/openjdk-21-runtime:1.24
ARG SERVICE
ENV LANGUAGE="en_US:en"

# Quarkus が書き出す形(fast-jar)のまま置く。変わりにくいものから順に置き、層を使い回せるようにする。
# 持ち主を、管理者でない利用者(185)にする
COPY --from=build --chown=185 /build/services/${SERVICE}/target/quarkus-app/lib/ /deployments/lib/
COPY --from=build --chown=185 /build/services/${SERVICE}/target/quarkus-app/*.jar /deployments/
COPY --from=build --chown=185 /build/services/${SERVICE}/target/quarkus-app/app/ /deployments/app/
COPY --from=build --chown=185 /build/services/${SERVICE}/target/quarkus-app/quarkus/ /deployments/quarkus/

# 8080 は利用者の要求、9000 は稼働の確認(「共通設計: サービスの共通構成」の 4.8)
EXPOSE 8080 9000
USER 185

# Quarkus のログを、JBoss の仕組みで出す。外から届くように、すべての住所で待ち受ける
ENV JAVA_OPTS_APPEND="-Dquarkus.http.host=0.0.0.0 -Djava.util.logging.manager=org.jboss.logmanager.LogManager"
ENV JAVA_APP_JAR="/deployments/quarkus-run.jar"

ENTRYPOINT ["/opt/jboss/container/java/run/run-java.sh"]
