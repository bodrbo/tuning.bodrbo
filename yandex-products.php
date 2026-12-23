<?php
declare(strict_types=1);

require_once __DIR__ . '/marine-rocket-catalog.php';

/** Read the same product data that is published on each boat page. */
function yandex_boat_products(): array
{
    $products = [];
    foreach (['gx-maran', 'rs-maran', 'x-maran', 'fx-maran'] as $model) {
        $html = file_get_contents(__DIR__ . '/boat-' . $model . '.html');
        if ($html === false || !preg_match_all('~<script\b[^>]*type="application/ld\+json"[^>]*>(.*?)</script>~s', $html, $matches)) {
            throw new RuntimeException('Boat product data missing: ' . $model);
        }
        $found = false;
        foreach ($matches[1] as $json) {
            $data = json_decode($json, true, 512, JSON_THROW_ON_ERROR);
            foreach ($data['@graph'] ?? [$data] as $node) {
                if (($node['@type'] ?? '') !== 'Product') {
                    continue;
                }
                $products[] = [
                    'id' => 'xmaran-' . $model,
                    'name' => 'Лодка из ПНД XMaran ' . $node['name'],
                    'vendor' => $node['brand']['name'],
                    'url' => $node['url'],
                    'price' => (int) $node['offers']['price'],
                    'category' => '2',
                    'pictures' => (array) $node['image'],
                    'description' => $node['description'] . ' Базовая комплектация. Мотор и дополнительное оборудование подбираются отдельно.',
                    'specs' => array_column($node['additionalProperty'] ?? [], 'value', 'name'),
                ];
                $found = true;
            }
        }
        if (!$found) {
            throw new RuntimeException('Boat Product missing: ' . $model);
        }
    }
    return $products;
}

function render_yandex_products(array $catalog): string
{
    $fetched = strtotime((string) ($catalog['fetched_at'] ?? ''));
    // Never make an expired supplier cache appear freshly updated.
    if (!$fetched || $fetched > time() || $fetched < time() - 9 * 86400 || empty($catalog['products'])) {
        throw new RuntimeException('Motor catalog is missing or expired');
    }
    $products = yandex_boat_products();
    foreach ($catalog['products'] as $motor) {
        $description = $motor['name'] . '.';
        foreach ($motor['specs'] as $name => $value) {
            $description .= ' ' . $name . ': ' . $value . '.';
        }
        $products[] = [
            'id' => 'marine-rocket-' . $motor['id'],
            'name' => $motor['name'],
            'vendor' => 'Marine Rocket',
            'url' => 'https://bodrbo-tuning.ru/lodochnye-motory-marine-rocket/' . $motor['slug'] . '/',
            'price' => (int) $motor['price'],
            'category' => '1',
            'pictures' => $motor['pictures'],
            'description' => $description,
            'specs' => $motor['specs'],
            'available' => (bool) $motor['available'],
        ];
    }
    $xml = new XMLWriter();
    $xml->openMemory();
    $xml->setIndent(true);
    $xml->startDocument('1.0', 'UTF-8');
    $xml->startElement('yml_catalog');
    $xml->writeAttribute('date', (new DateTimeImmutable('@' . $fetched))->setTimezone(new DateTimeZone('Europe/Moscow'))->format(DATE_RFC3339));
    $xml->startElement('shop');
    $xml->writeElement('name', 'Бодрый Боцман');
    $xml->writeElement('company', 'ООО «БОДРЫЙ БОЦМАН»');
    $xml->writeElement('url', 'https://bodrbo-tuning.ru/');
    $xml->startElement('currencies');
    $xml->startElement('currency');
    $xml->writeAttribute('id', 'RUR');
    $xml->writeAttribute('rate', '1');
    $xml->endElement();
    $xml->endElement();
    $xml->startElement('categories');
    foreach (['1' => 'Лодочные моторы Marine Rocket', '2' => 'Лодки из ПНД XMaran'] as $id => $name) {
        $xml->startElement('category');
        $xml->writeAttribute('id', (string) $id);
        $xml->text($name);
        $xml->endElement();
    }
    $xml->endElement();
    $xml->startElement('offers');
    $ids = [];
    foreach ($products as $product) {
        if (isset($ids[$product['id']]) || $product['price'] <= 0 || empty($product['pictures']) || empty($product['name'])) {
            throw new RuntimeException('Invalid or duplicate product');
        }
        $ids[$product['id']] = true;
        $xml->startElement('offer');
        $xml->writeAttribute('id', $product['id']);
        // Unknown stock is omitted; never promise boat availability without data.
        if (array_key_exists('available', $product)) {
            $xml->writeAttribute('available', $product['available'] ? 'true' : 'false');
        }
        $xml->writeElement('name', $product['name']);
        $xml->writeElement('vendor', $product['vendor']);
        $xml->writeElement('url', $product['url']);
        $xml->writeElement('price', (string) $product['price']);
        $xml->writeElement('currencyId', 'RUR');
        $xml->writeElement('categoryId', $product['category']);
        foreach (array_slice($product['pictures'], 0, 10) as $picture) {
            $xml->writeElement('picture', $picture);
        }
        $xml->writeElement('description', mb_substr($product['description'], 0, 3000));
        foreach ($product['specs'] as $name => $value) {
            $xml->startElement('param');
            $xml->writeAttribute('name', (string) $name);
            $xml->text((string) $value);
            $xml->endElement();
        }
        $xml->endElement();
    }
    $xml->endElement();
    $xml->endElement();
    $xml->endElement();
    $xml->endDocument();
    return $xml->outputMemory();
}

function run_yandex_products(): void
{
    header('Content-Type: application/xml; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    if (!in_array($_SERVER['REQUEST_METHOD'] ?? 'GET', ['GET', 'HEAD'], true)) {
        http_response_code(405);
        header('Allow: GET, HEAD');
        return;
    }
    try {
        $xml = render_yandex_products(load_catalog_payload());
        header('Cache-Control: public, max-age=300');
        if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'HEAD') {
            echo $xml;
        }
    } catch (Throwable $error) {
        error_log('Yandex products feed: ' . $error->getMessage());
        http_response_code(503);
        header('Cache-Control: no-store');
        header('Retry-After: 900');
    }
}

if (realpath((string) ($_SERVER['SCRIPT_FILENAME'] ?? '')) === __FILE__) {
    run_yandex_products();
}
