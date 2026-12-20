<?php
declare(strict_types=1);

/** Server-only endpoint configuration; shared token never reaches the browser. */
function dealer_visit_config(?array $config = null, bool $enquiry = false): ?array
{
    if ($config === null) {
        $path = getenv('BODRY_BUSINESS_INTEGRATION_CONFIG') ?: dirname(__DIR__) . '/integration-config.php';
        $config = is_file($path) ? require $path : null;
    }
    if (!is_array($config)) return null;
    $endpointKey = $enquiry ? 'dealer_lead_endpoint' : 'dealer_visit_endpoint';
    $secretKey = $enquiry ? 'dealer_lead_secret' : 'dealer_visit_secret';
    $endpoint = trim((string) ($config[$endpointKey] ?? ''));
    if ($endpoint === '') {
        $leadEndpoint = trim((string) ($config['endpoint'] ?? ''));
        $endpoint = (string) preg_replace('~/tuning-leads/?$~', $enquiry ? '/dealer-leads' : '/dealer-visits', $leadEndpoint);
        if ($endpoint === $leadEndpoint) return null;
    }
    $secret = trim((string) ($config[$secretKey] ?? ($enquiry ? ($config['dealer_visit_secret'] ?? $config['secret'] ?? '') : ($config['secret'] ?? ''))));
    $parts = parse_url($endpoint);
    if (!$parts || ($parts['scheme'] ?? '') !== 'https' || empty($parts['host']) || isset($parts['query']) || isset($parts['fragment']) || !$secret) return null;
    return ['endpoint' => rtrim($endpoint, '/'), 'secret' => $secret];
}
