<?php
// Скопируйте этот файл на Beget за пределы public_html:
// ~/tuning.bodrbo.ru/integration-config.php
return [
    'endpoint' => 'https://business.bodrbo.ru/api/integrations/tuning-leads',
    'catalog_endpoint' => 'https://business.bodrbo.ru/api/integrations/tuning-boat-catalog',
    // Необязательно: по умолчанию URL выводится из endpoint, секрет используется тот же.
    'dealer_visit_endpoint' => 'https://business.bodrbo.ru/api/integrations/dealer-visits',
    'dealer_lead_endpoint' => 'https://business.bodrbo.ru/api/integrations/dealer-leads',
    // 'dealer_visit_secret' => 'OPTIONAL_SEPARATE_SECRET',
    // 'dealer_lead_secret' => 'OPTIONAL_SEPARATE_SECRET',
    'secret' => 'PASTE_A_LONG_RANDOM_SECRET_HERE',
];
