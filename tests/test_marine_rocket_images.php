<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/yandex-products.php';
function verify_image(bool $condition, string $message): void {
    if (!$condition) { throw new RuntimeException($message); }
}
foreach (['static.marinerocket.ru', 'images.marinerocket.ru'] as $host) {
    $picture = 'https://' . $host . '/uploads/images/items/max/motor.jpg';
    $fixture = '<yml_catalog date="2026-12-23T12:00:00+03:00"><shop><categories>'
        . '<category id="2238869">Моторы Marine Rocket</category>'
        . '<category id="2238871" parentId="2238869">Двухтактные моторы</category>'
        . '</categories><offers><offer id="664689" available="true">'
        . '<name>Мотор лодочный Marine Rocket MR9.9LHS</name><price>97000.00</price>'
        . '<categoryId>2238871</categoryId><picture>' . $picture . '</picture>'
        . '<param name="picture">' . $picture . '?view=2</param>'
        . '</offer></offers></shop></yml_catalog>';
    $catalog = parse_catalog_feed($fixture);
    verify_image($catalog['total'] === 1, 'Motor retained for ' . $host);
    verify_image($catalog['products'][0]['image'] === $picture, 'Primary picture preserved');
    verify_image(count($catalog['products'][0]['pictures']) === 2, 'Gallery retained');
    $feed = simplexml_load_string(render_yandex_products($catalog));
    verify_image(count($feed->shop->offers->offer) === 5, 'Motor and four boats exported');
}
foreach (['http://images.marinerocket.ru/m.jpg', 'https://images.marinerocket.ru.example.com/m.jpg', 'https://example.com/m.jpg'] as $url) {
    verify_image(safe_image_url($url) === '', 'Unapproved image rejected');
}
echo "OK: supplier image hosts, parser, gallery and Yandex export\n";
