# Open Lakehouse Wiki

The server for [openlakehouse.io/wiki](https://openlakehouse.io/wiki/): MediaWiki (the software Wikipedia runs) and MariaDB in Docker.

## How a request reaches the wiki

```
visitor
  -> openlakehouse.io/wiki/*, /w/*          (Vercel, openlakehouse-io repo: rewrites in vercel.json)
  -> https://wiki-origin.systemsnull.net    (Cloudflare tunnel, no open ports on the host)
  -> 127.0.0.1:8095                         (this compose stack)
```

Visitors and search engines only see `openlakehouse.io`. MediaWiki builds every link and canonical URL from `WIKI_SERVER`, so the origin hostname never shows in pages. A request that reaches the origin directly (without Vercel's `X-Forwarded-Host: openlakehouse.io`) gets `X-Robots-Tag: noindex` so that it can never be indexed as a duplicate.

| Path | What it serves |
|---|---|
| `/wiki/Page_Name` | Articles |
| `/w/index.php` | Editing, history, special pages |
| `/w/api.php`, `/w/rest.php` | Action API and REST API (VisualEditor uses REST) |
| `/w/load.php`, `/w/images/...` | CSS/JS bundles and uploaded files |
| `/w/sitemap/sitemap-index-openlakehouse.xml` | Sitemap of all articles, rebuilt every 6 hours by the `jobs` container |

## Run it

Requirements: Docker with Compose v2, and about 2 GB RAM free.

```bash
./scripts/init.sh                # first run: creates .env, installs tables, starts everything
docker compose up -d             # later runs
docker compose logs -f wiki      # logs
./scripts/backup.sh              # database dump + images into backups/
```

`init.sh` writes `.env` with random secrets and an admin password (`WIKI_ADMIN_PASSWORD`). `.env` is gitignored; keep a copy somewhere safe, since the backups are useless without the database password.

For production, set `WIKI_SERVER=https://openlakehouse.io` in `.env` and run `docker compose up -d`. For local testing, leave it at `http://localhost:8095`.

## Configuration

All settings are in [`config/LocalSettings.php`](config/LocalSettings.php). Secrets come from `.env`.

- **Editing:** anyone can read and create an account; editing needs an account. Uploads open after 4 days and 10 edits (`autoconfirmed`).
- **Spam:** QuestyCaptcha (questions and answers in `.env` as `WIKI_CAPTCHA_JSON`) on account creation, failed logins and edits that add external links; rate limits for new accounts; AbuseFilter, SpamBlacklist and TitleBlacklist are on. External links get `rel=nofollow`.
- **Email:** off until an SMTP relay is set up. Turn it on to get password resets and email confirmation.
- **License:** CC BY-SA 4.0, the same as Wikipedia.
- **Extensions:** VisualEditor, ParserFunctions, Scribunto (Lua, for infoboxes), Cite, SyntaxHighlight, TemplateData, CategoryTree, DiscussionTools, Echo, AbuseFilter and others bundled with MediaWiki 1.43 LTS.

## Real visitor IPs

The chain is visitor, Vercel, Cloudflare, Docker. MediaWiki must trust the forwarded IPs, or every editor looks like a Vercel server and one IP block would hit everyone.

- **Now (temporary):** any request that came through the Cloudflare tunnel (`CF-Ray` header) has its `X-Forwarded-For` chain trusted. Someone who calls the origin hostname directly can fake their IP, which only weakens IP blocks. Account blocks, captcha and rate limits still work.
- **Fix:** set `WIKI_PROXY_KEY` in `.env` and have the site send the same value in an `X-Wiki-Proxy-Key` header on its rewrites (this needs Vercel Routing Middleware, since `vercel.json` rewrites cannot add request headers). With the key set, only requests carrying it are trusted.

## Moving to another host

1. `./scripts/backup.sh` on the old host.
2. Copy the repo, `.env` and the newest `backups/` files to the new host.
3. `docker compose up -d db`, then load the dump:
   `gunzip -c backups/wiki-<ts>.sql.gz | docker compose exec -T db sh -c 'mariadb -u"$MARIADB_USER" -p"$MARIADB_PASSWORD" "$MARIADB_DATABASE"'`
4. Restore images: `docker compose up -d wiki`, then
   `docker compose exec -T wiki tar -C /var/www/html -xzf - < backups/images-<ts>.tar.gz`
5. `docker compose exec wiki php maintenance/run.php update --quick`
6. Point the tunnel (or the Vercel rewrite destination) at the new host.

## Upgrading MediaWiki

Change the tag in the `Dockerfile` (stay on an LTS release), then:

```bash
./scripts/backup.sh
docker compose build && docker compose up -d
docker compose exec wiki php maintenance/run.php update --quick
```
