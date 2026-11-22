#!/usr/bin/env bash
# Back up the wiki: a database dump plus the uploaded images.
# Writes backups/wiki-<timestamp>.sql.gz and backups/images-<timestamp>.tar.gz,
# and keeps the newest KEEP (default 14) of each.
set -euo pipefail
cd "$(dirname "$0")/.."
set -a; source .env; set +a

ts=$(date -u +%Y%m%dT%H%M%SZ)
keep=${KEEP:-14}
mkdir -p backups

docker compose exec -T db mariadb-dump --single-transaction --quick \
  -u"$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" | gzip > "backups/wiki-$ts.sql.gz"

docker compose exec -T wiki tar -C /var/www/html -czf - images > "backups/images-$ts.tar.gz"

for prefix in wiki images; do
  ls -1t backups/$prefix-*.gz 2>/dev/null | tail -n +$((keep + 1)) | xargs -r rm --
done

echo "Backed up to backups/wiki-$ts.sql.gz and backups/images-$ts.tar.gz"
