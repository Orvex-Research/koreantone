#!/usr/bin/env bash
# Starts the real Supabase services (database, login, data, files, functions) on this machine for the tests.
set -e; cd "$(dirname "$0")/.."
S=super-secret-jwt-token-with-at-least-32-characters-long; PW=postgres; U="127.0.0.1:54322/postgres"
docker rm -f kt-db kt-auth kt-rest kt-storage kt-fn >/dev/null 2>&1 || true
docker run -d --name kt-db --network host -e PGPORT=54322 -e POSTGRES_PORT=54322 -e POSTGRES_HOST=/var/run/postgresql -e POSTGRES_PASSWORD=$PW -e PGPASSWORD=$PW -e JWT_SECRET=$S -e JWT_EXP=3600 supabase/postgres:17.12.0.012 postgres -c config_file=/etc/postgresql/postgresql.conf -c port=54322 >/dev/null
q() { docker exec -i -e PGPASSWORD=$PW kt-db psql -h 127.0.0.1 -p 54322 -v ON_ERROR_STOP=1 -q "$@"; }
for i in $(seq 90); do q -U postgres -d postgres -c "select 1" >/dev/null 2>&1 && docker logs kt-db 2>&1 | grep -q "init process complete" && break; sleep 1; done; sleep 2
for r in authenticator supabase_auth_admin supabase_storage_admin; do q -U supabase_admin -d postgres -c "alter role $r with password '$PW'"; done
docker run -d --name kt-auth --network host -e GOTRUE_API_HOST=127.0.0.1 -e GOTRUE_API_PORT=9999 -e API_EXTERNAL_URL=http://127.0.0.1:54321/auth/v1 -e GOTRUE_DB_DRIVER=postgres -e GOTRUE_DB_DATABASE_URL="postgres://supabase_auth_admin:$PW@$U" -e GOTRUE_SITE_URL="${SITE:-http://127.0.0.1:8090}" -e GOTRUE_URI_ALLOW_LIST='**' -e GOTRUE_DISABLE_SIGNUP=false -e GOTRUE_JWT_ADMIN_ROLES=service_role -e GOTRUE_JWT_AUD=authenticated -e GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated -e GOTRUE_JWT_EXP=3600 -e GOTRUE_JWT_SECRET=$S -e GOTRUE_EXTERNAL_EMAIL_ENABLED=true -e GOTRUE_MAILER_AUTOCONFIRM="${CONFIRM:-true}" -e GOTRUE_SMTP_HOST=127.0.0.1 -e GOTRUE_SMTP_PORT=2500 -e GOTRUE_SMTP_ADMIN_EMAIL=a@example.com -e GOTRUE_SMTP_MAX_FREQUENCY=1s -e GOTRUE_RATE_LIMIT_EMAIL_SENT=1000 -e GOTRUE_MAILER_URLPATHS_RECOVERY=/auth/v1/verify -e GOTRUE_MAILER_URLPATHS_CONFIRMATION=/auth/v1/verify supabase/gotrue:v2.200.0 >/dev/null
for i in $(seq 40); do curl -sf 127.0.0.1:9999/health >/dev/null && break; sleep 0.5; done
KEY() { node -e 'const c=require("crypto"),b=x=>Buffer.from(JSON.stringify(x)).toString("base64url"),h=b({alg:"HS256",typ:"JWT"})+"."+b({role:process.argv[1],iss:"supabase",iat:1700000000,exp:2000000000});console.log(h+"."+c.createHmac("sha256",process.argv[2]).update(h).digest("base64url"))' $1 $S; }
ANON=$(KEY anon); SERVICE=$(KEY service_role)
docker run -d --name kt-storage --network host -e SERVER_PORT=5000 -e ANON_KEY=$ANON -e SERVICE_KEY=$SERVICE -e AUTH_JWT_SECRET=$S -e PGRST_JWT_SECRET=$S -e DATABASE_URL="postgres://supabase_storage_admin:$PW@$U" -e FILE_SIZE_LIMIT=52428800 -e STORAGE_BACKEND=file -e FILE_STORAGE_BACKEND_PATH=/tmp/storage -e TENANT_ID=stub -e REGION=stub -e GLOBAL_S3_BUCKET=stub -e ENABLE_IMAGE_TRANSFORMATION=false supabase/storage-api:v1.112.33 >/dev/null
for i in $(seq 60); do curl -sf 127.0.0.1:5000/status >/dev/null && break; sleep 0.5; done
# As the "postgres" role, the one the SQL editor uses: it is not a superuser, exactly like on supabase.com.
q -U postgres -d postgres -1 < "${SETUP:-supabase/1-setup.sql}"; [ -n "$SETUP" ] || q -U postgres -d postgres -1 < supabase/2-demo.sql
docker run -d --name kt-rest --network host -e PGRST_DB_URI="postgres://authenticator:$PW@$U" -e PGRST_DB_SCHEMAS=public,storage -e PGRST_DB_ANON_ROLE=anon -e PGRST_JWT_SECRET=$S -e PGRST_SERVER_PORT=3001 -e PGRST_DB_EXTRA_SEARCH_PATH=public,extensions -e PGRST_DB_MAX_ROWS=1000 postgrest/postgrest:v16.8 >/dev/null
docker run -d --name kt-fn --network host -v "$PWD/supabase/functions/store:/home/deno/functions/main:ro" -e SUPABASE_URL=http://127.0.0.1:54321 -e CALLBACK_URL=http://127.0.0.1:54321 -e SUPABASE_PUBLISHABLE_KEYS={\"default\":\"$ANON\"} -e SUPABASE_SECRET_KEYS={\"default\":\"sb_secret_test\"} -e SITE_URL=http://127.0.0.1:8090 --env-file tests/.fn.env supabase/edge-runtime:v1.69.6 start --main-service /home/deno/functions/main -p 9000 >/dev/null
q -U postgres -d postgres -c "insert into \"Secret\" values ('push_test','http://127.0.0.1:4100/push')"
cat > tests/.env.json <<J
{"anon":"$ANON","service":"$SERVICE"}
J
echo ready
