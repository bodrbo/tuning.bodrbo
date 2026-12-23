<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/yandex-products.php';
function check(bool $ok, string $message): void {
    if (!$ok) { throw new RuntimeException($message); }
}
$catalog = ['fetched_at' => gmdate('c'), 'products' => [[
    'id' => '123', 'name' => 'Мотор Marine Rocket <Test> & Test', 'slug' => 'test',
    'price' => 100000, 'pictures' => ['https://example.com/image.webp'],
    'specs' => ['Управление' => 'Румпель & ДУ'], 'available' => false,
]]];
$xml = simplexml_load_string(render_yandex_products($catalog));
check($xml !== false, 'XML parses');
check(count($xml->shop->offers->offer) === 5, 'Four actual boats plus motor');
$offers = $xml->shop->offers->offer;
check((string)$offers[0]->price === '190000', 'GX price from page');
check((string)$offers[1]->price === '197000', 'RS price from page');
check((string)$offers[2]->price === '139000', 'X price from page');
check((string)$offers[3]->price === '187000', 'FX price from page');
check(!isset($offers[0]['available']), 'Unknown boat stock omitted');
check((string)$offers[4]['available'] === 'false', 'Unavailable motor preserved');
check((string)$offers[4]->name === $catalog['products'][0]['name'], 'XML escaping roundtrip');
check((string)$offers[4]->url === 'https://bodrbo-tuning.ru/lodochnye-motory-marine-rocket/test/', 'Motor URL');
foreach ($offers as $offer) {
    foreach (['name','url','price','currencyId','categoryId','picture','description'] as $required) {
        check((string)$offer->{$required} !== '', 'Required field ' . $required);
    }
}
$catalog['fetched_at'] = gmdate('c', time() - 11 * 86400);
try { render_yandex_products($catalog); throw new LogicException('Expired cache accepted'); }
catch (RuntimeException $error) { check(!($error instanceof LogicException), 'Expired cache rejected'); }
echo "OK: XML, real boat data, motor mapping, escaping, required fields, expired cache\n";
