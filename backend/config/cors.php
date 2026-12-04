<?php

$allowedOriginsEnv = env('CORS_ALLOWED_ORIGINS', '*');
$allowedOrigins = $allowedOriginsEnv === '*'
    ? ['*']
    : array_values(array_filter(array_map('trim', explode(',', $allowedOriginsEnv))));

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => $allowedOrigins,

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => false,
];
