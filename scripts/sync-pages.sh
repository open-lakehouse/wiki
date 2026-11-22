#!/usr/bin/env bash
# Import the pages in content/ into the wiki.
#   content/Main/Apache_Spark.wiki         -> Apache Spark
#   content/Template/Infobox_software.wiki -> Template:Infobox software
#   content/MediaWiki/Common.css.wiki      -> MediaWiki:Common.css
# Every file ends in .wiki; the rest of the name is the page title.
#
# A page is written only if it does not exist yet, or if its latest
# revision was made by this sync. Once someone edits a page on the wiki,
# the wiki copy wins and the sync skips it (and says so). Pass --force to
# overwrite anyway. Unchanged pages get no new revision.
#
# Usage: scripts/sync-pages.sh [--force] [file ...]   (default: all of content/)
set -euo pipefail
cd "$(dirname "$0")/.."
set -a; source .env; set +a

force=0
if [[ "${1:-}" == "--force" ]]; then force=1; shift; fi

user="Open Lakehouse Wiki sync"
summary="Sync from open-lakehouse/wiki@$(git rev-parse --short HEAD 2>/dev/null || echo local)"
api="http://127.0.0.1:${WIKI_PORT:-8095}/w/api.php"

if [[ $# -gt 0 ]]; then files=("$@"); else mapfile -t files < <(find content -name '*.wiki' | sort); fi

title_of() {
  local f=$1 ns name
  ns=$(basename "$(dirname "$f")"); name=$(basename "$f" .wiki)
  if [[ "$ns" == "Main" ]]; then echo "${name//_/ }"; else echo "$ns:${name//_/ }"; fi
}

last_editor() {
  curl -s --get "$api" --data-urlencode "titles=$1" \
    --data "action=query&prop=revisions&rvprop=user&format=json&formatversion=2" |
    python3 -c 'import json,sys; p=json.load(sys.stdin)["query"]["pages"][0]; print("" if p.get("missing") else p["revisions"][0]["user"])'
}

declare -A byns
skipped=0
for f in "${files[@]}"; do
  t=$(title_of "$f")
  editor=$(last_editor "$t")
  if [[ $force == 0 && -n "$editor" && "$editor" != "$user" ]]; then
    echo "skip: [[$t]] was last edited on the wiki by $editor"
    skipped=$((skipped + 1))
    continue
  fi
  ns=$(basename "$(dirname "$f")")
  byns[$ns]+="/var/www/${f} "
done

for ns in "${!byns[@]}"; do
  prefix=""; [[ "$ns" != "Main" ]] && prefix="$ns:"
  # shellcheck disable=SC2086
  docker compose exec -T wiki php maintenance/run.php importTextFiles \
    --overwrite --rc --user "$user" --summary "$summary" --prefix "$prefix" ${byns[$ns]}
done

[[ $skipped -gt 0 ]] && echo "Skipped pages edited on the wiki. Copy their wiki text into content/ first, or use --force."
exit 0
