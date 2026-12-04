#!/bin/sh
set -e

PORT="${PORT:-10000}"

# Configurar puerto dinámico de Render en Apache
sed -ri "s/Listen [0-9]+/Listen ${PORT}/g" /etc/apache2/ports.conf
sed -ri "s/<VirtualHost \*:[0-9]+>/<VirtualHost *:${PORT}>/g" /etc/apache2/sites-available/000-default.conf

# Fallback de APP_KEY si no fue definida en variables de entorno
if [ -z "$APP_KEY" ]; then
  export APP_KEY="$(php -r "echo 'base64:'.base64_encode(random_bytes(32));")"
fi

# Soporte automático para DATABASE_URL (Render Postgres, Neon, Supabase) o SQLite local
if [ -n "$DATABASE_URL" ] && [ -z "$DB_URL" ]; then
  export DB_URL="$DATABASE_URL"
fi

case "$DB_URL" in
  postgres://*|postgresql://*)
    export DB_CONNECTION=pgsql
    ;;
  mysql://*)
    export DB_CONNECTION=mysql
    ;;
  *)
    if [ -z "$DB_CONNECTION" ] || [ "$DB_CONNECTION" = "sqlite" ]; then
      export DB_CONNECTION=sqlite
      mkdir -p /var/www/html/database
      touch /var/www/html/database/database.sqlite
      chown -R www-data:www-data /var/www/html/database
    fi
    ;;
esac

chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache

php artisan config:clear
php artisan route:cache

# Ejecutar migraciones
php artisan migrate --force

# Poblar datos iniciales automáticamente si la base de datos está vacía
USER_COUNT="$(php -r "require 'vendor/autoload.php'; \$app = require 'bootstrap/app.php'; \$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap(); echo App\Models\User::count();")"
if [ "${USER_COUNT:-0}" = "0" ]; then
  echo "Base de datos vacía detectada: ejecutando DatabaseSeeder..."
  php artisan db:seed --force
fi

exec apache2-foreground
