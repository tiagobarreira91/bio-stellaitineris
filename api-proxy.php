<?php
/**
 * Stella Itineris — Proxy de API com cache server-side + filtro de idioma WPML
 *
 * Uso:  /api-proxy.php?lang=pt-pt
 *       /api-proxy.php?lang=es
 *
 * Para ativar no index.html de cada idioma, altere CFG.api para:
 *   api: '/api-proxy.php'
 * e remova o parâmetro '?per_page=...' do bio.js (o proxy já define isso).
 */

define('WP_API',    'https://stellaitineris.com/wp-json/wp/v2/posts');
define('PER_PAGE',  7);
define('CACHE_DIR', __DIR__ . '/cache');
define('CACHE_TTL', 15 * 60);   /* segundos */
define('TIMEOUT',   8);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=900');
header('Access-Control-Allow-Origin: *');

/* Valida e sanitiza o parâmetro lang */
$rawLang = isset($_GET['lang']) ? $_GET['lang'] : '';
$lang    = preg_replace('/[^a-zA-Z\-]/', '', substr($rawLang, 0, 10));
$lang    = strtolower($lang);

/* Arquivo de cache específico por idioma */
$cacheFile = CACHE_DIR . '/posts' . ($lang ? '_' . $lang : '') . '.json';

/* Servir do cache se válido */
if (file_exists($cacheFile)) {
    $age = time() - filemtime($cacheFile);
    if ($age < CACHE_TTL) {
        $cached = file_get_contents($cacheFile);
        if ($cached !== false && strlen($cached) > 10) {
            echo $cached;
            exit;
        }
    }
}

/* Monta URL com filtro WPML */
$url = WP_API . '?per_page=' . PER_PAGE . '&_embed=1&orderby=date&order=desc';
if ($lang !== '') {
    $url .= '&lang=' . urlencode($lang);
}

$ctx = stream_context_create([
    'http' => [
        'method'        => 'GET',
        'timeout'       => TIMEOUT,
        'ignore_errors' => true,
        'header'        => "User-Agent: StellaItineris-Bio/2.0\r\n",
    ],
    'ssl' => [
        'verify_peer'      => true,
        'verify_peer_name' => true,
    ],
]);

$body = @file_get_contents($url, false, $ctx);

if ($body === false || empty($body)) {
    /* Retorna cache antigo se existir */
    if (file_exists($cacheFile)) {
        $old = file_get_contents($cacheFile);
        if ($old) { echo $old; exit; }
    }
    http_response_code(502);
    echo json_encode(['error' => 'upstream_unavailable', 'lang' => $lang]);
    exit;
}

$data = json_decode($body, true);
if (!is_array($data)) {
    http_response_code(502);
    echo json_encode(['error' => 'invalid_response']);
    exit;
}

/* Salva cache */
if (!is_dir(CACHE_DIR)) {
    mkdir(CACHE_DIR, 0755, true);
}
file_put_contents($cacheFile, $body, LOCK_EX);

echo $body;
