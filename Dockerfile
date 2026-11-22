# MediaWiki LTS with the Apache setup for Wikipedia-style URLs:
#   /wiki/Page_Name  -> articles
#   /w/...           -> index.php, api.php, load.php, rest.php, images
FROM mediawiki:1.43

RUN a2enmod headers rewrite

COPY config/apache-wiki.conf /etc/apache2/conf-enabled/wiki.conf

# Brand assets, served at /w/olw-assets/
COPY assets /var/www/html/olw-assets
