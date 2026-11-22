<?php
# Open Lakehouse Wiki settings.
# Secrets and per-host values come from the environment (.env, never committed).
# Docs: https://www.mediawiki.org/wiki/Manual:Configuration_settings

if ( !defined( 'MEDIAWIKI' ) ) {
	exit;
}

function olwEnv( string $name, ?string $default = null ): ?string {
	$value = getenv( $name );
	return ( $value === false || $value === '' ) ? $default : $value;
}

## Identity
$wgSitename = 'Open Lakehouse Wiki';
$wgMetaNamespace = 'Open_Lakehouse_Wiki';
$wgLanguageCode = 'en';
$wgLocaltimezone = 'UTC';

## URLs: openlakehouse.io/wiki/Page_Name, scripts under /w
## WIKI_SERVER is https://openlakehouse.io in production and
## http://localhost:8095 for local testing.
$wgServer = olwEnv( 'WIKI_SERVER', 'https://openlakehouse.io' );
$wgCanonicalServer = $wgServer;
$wgScriptPath = '/w';
$wgArticlePath = '/wiki/$1';
$wgUsePathInfo = true;
$wgResourceBasePath = $wgScriptPath;
$wgForceHTTPS = false; // TLS ends at Vercel and Cloudflare, not here
$wgCookieSecure = str_starts_with( $wgServer, 'https://' );

## Database
$wgDBtype = 'mysql';
$wgDBserver = olwEnv( 'DB_HOST', 'db' );
$wgDBname = olwEnv( 'DB_NAME' );
$wgDBuser = olwEnv( 'DB_USER' );
$wgDBpassword = olwEnv( 'DB_PASSWORD' );
$wgDBprefix = '';
$wgDBTableOptions = 'ENGINE=InnoDB, DEFAULT CHARSET=binary';

## Keys
$wgSecretKey = olwEnv( 'WIKI_SECRET_KEY' );
$wgUpgradeKey = olwEnv( 'WIKI_UPGRADE_KEY' );
$wgAuthenticationTokenVersion = '1';

## Caching. The shared caches live in the database, not in APCu, because the
## sync script and job runner edit pages from separate processes; an APCu
## main cache would keep serving stale pages after those edits. APCu is still
## used automatically as the per-server local cache.
$wgMainCacheType = CACHE_DB;
$wgSessionCacheType = CACHE_DB;
$wgParserCacheType = CACHE_DB;
$wgMessageCacheType = CACHE_DB;
$wgUseFileCache = false;
$wgJobRunRate = 0; // the "jobs" container runs the queue

## Uploads
$wgEnableUploads = true;
$wgUseImageMagick = true;
$wgImageMagickConvertCommand = '/usr/bin/convert';
$wgFileExtensions = [ 'png', 'gif', 'jpg', 'jpeg', 'webp', 'svg', 'pdf' ];
$wgSVGNativeRendering = true;
$wgUseInstantCommons = false;
$wgMaxUploadSize = 10 * 1024 * 1024;

## Email: off until an SMTP relay is configured
$wgEnableEmail = false;
$wgEnableUserEmail = false;
$wgEmergencyContact = '';
$wgPasswordSender = '';

## License (same as Wikipedia)
$wgRightsPage = '';
$wgRightsUrl = 'https://creativecommons.org/licenses/by-sa/4.0/';
$wgRightsText = 'Creative Commons Attribution-ShareAlike 4.0';
$wgRightsIcon = "$wgResourceBasePath/resources/assets/licenses/cc-by-sa.png";

## Look
wfLoadSkin( 'Vector' );
wfLoadSkin( 'MinervaNeue' );
wfLoadSkin( 'Timeless' );
$wgDefaultSkin = 'vector-2022';
$wgVectorResponsive = true; // phones get a mobile layout, not a shrunken desktop page
$wgDefaultUserOptions['skin-responsive'] = 1; // Vector checks this preference too
$wgLogos = [
	'1x' => "$wgResourceBasePath/olw-assets/icon.png",
	'icon' => "$wgResourceBasePath/olw-assets/icon.png",
];
$wgFavicon = "$wgResourceBasePath/olw-assets/favicon.ico";
$wgAllowSiteCSSOnRestrictedPages = true;

## Search engines: canonical URLs point at openlakehouse.io
$wgEnableCanonicalServerLink = true;
$wgDefaultRobotPolicy = 'index,follow';
$wgNamespaceRobotPolicies = [ NS_USER => 'noindex,follow', NS_USER_TALK => 'noindex,follow' ];
$wgNoFollowLinks = true; // external links in pages get rel=nofollow (spam deterrent)

## Extensions
foreach ( [
	'AbuseFilter',
	'CategoryTree',
	'Cite',
	'CiteThisPage',
	'CodeEditor',
	'ConfirmEdit',
	'ConfirmEdit/QuestyCaptcha',
	'DiscussionTools',
	'Echo',
	'Gadgets',
	'ImageMap',
	'InputBox',
	'Interwiki',
	'Linter',
	'MultimediaViewer',
	'Nuke',
	'PageImages',
	'ParserFunctions',
	'PdfHandler',
	'ReplaceText',
	'Scribunto',
	'SecureLinkFixer',
	'SpamBlacklist',
	'SyntaxHighlight_GeSHi',
	'TemplateData',
	'TemplateStyles',
	'TextExtracts',
	'Thanks',
	'TitleBlacklist',
	'VisualEditor',
	'WikiEditor',
] as $ext ) {
	if ( str_contains( $ext, '/' ) ) {
		wfLoadExtension( $ext, "$IP/extensions/$ext/extension.json" );
	} elseif ( file_exists( "$IP/extensions/$ext/extension.json" ) ) {
		wfLoadExtension( $ext );
	}
}

$wgScribuntoDefaultEngine = 'luasandbox';
$wgPFEnableStringFunctions = true;
$wgCiteBookReferencing = true;
$wgDefaultUserOptions['visualeditor-enable'] = 1;
$wgVisualEditorEnableWikitext = true;
$wgVisualEditorAvailableNamespaces = [ NS_MAIN => true, NS_USER => true, NS_PROJECT => true, NS_HELP => true ];

## Who can do what
# Anyone can read and create an account; editing needs an account.
$wgGroupPermissions['*']['read'] = true;
$wgGroupPermissions['*']['createaccount'] = true;
$wgGroupPermissions['*']['edit'] = false;
$wgGroupPermissions['*']['createpage'] = false;
$wgGroupPermissions['user']['edit'] = true;
$wgGroupPermissions['user']['createpage'] = true;
$wgGroupPermissions['user']['upload'] = false;          // uploads only for trusted users
$wgGroupPermissions['autoconfirmed']['upload'] = true;
$wgAutoConfirmAge = 4 * 86400;                           // 4 days
$wgAutoConfirmCount = 10;                                // and 10 edits
$wgGroupPermissions['sysop']['interwiki'] = true;

# AbuseFilter rights for admins
$wgGroupPermissions['sysop']['abusefilter-modify'] = true;
$wgGroupPermissions['sysop']['abusefilter-log-detail'] = true;
$wgGroupPermissions['sysop']['abusefilter-view-private'] = true;
$wgGroupPermissions['sysop']['abusefilter-log-private'] = true;

## Spam protection: a question only a human (and ideally a data person) answers
# The real questions live in .env as WIKI_CAPTCHA_JSON ({"question": "answer", ...})
# so that they are not public in this repo. The fallback is for local testing.
$wgCaptchaQuestions = json_decode( olwEnv( 'WIKI_CAPTCHA_JSON', '' ) ?? '', true )
	?: [ 'Type the word "lakehouse" backwards.' => 'esuohekal' ];
$wgCaptchaTriggers['edit'] = false;
$wgCaptchaTriggers['create'] = false;
$wgCaptchaTriggers['addurl'] = true;          // adding external links
$wgCaptchaTriggers['createaccount'] = true;
$wgCaptchaTriggers['badlogin'] = true;
$wgGroupPermissions['autoconfirmed']['skipcaptcha'] = true;

$wgCaptchaClass = 'QuestyCaptcha';

## Rate limits for new accounts
$wgRateLimits['edit']['newbie'] = [ 8, 60 ];
$wgRateLimits['create']['newbie'] = [ 3, 60 ];
$wgAccountCreationThrottle = [ [ 'count' => 3, 'seconds' => 86400 ] ];

## Real visitor IPs behind Vercel -> Cloudflare tunnel -> Docker.
# The chain is: visitor, Vercel, Cloudflare, Docker gateway. Without this,
# every editor looks like a Vercel IP and blocks hit everyone at once.
# When WIKI_PROXY_KEY is set, only requests carrying that key in the
# X-Wiki-Proxy-Key header get their forwarded IPs trusted. Without the key,
# any request through the tunnel is trusted (temporary, see README).
$wgHooks['IsTrustedProxy'][] = static function ( $ip, &$result ) {
	$key = getenv( 'WIKI_PROXY_KEY' );
	if ( $key !== false && $key !== '' ) {
		$sent = $_SERVER['HTTP_X_WIKI_PROXY_KEY'] ?? '';
		if ( hash_equals( $key, $sent ) ) {
			$result = true;
		}
		return;
	}
	if ( isset( $_SERVER['HTTP_CF_RAY'] ) ) {
		$result = true;
	}
};

## Debugging (set WIKI_DEBUG=1 in .env, never in production)
if ( olwEnv( 'WIKI_DEBUG' ) === '1' ) {
	$wgShowExceptionDetails = true;
	$wgDebugToolbar = false;
}
