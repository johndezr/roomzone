-- Crea la base de datos de tests. Se ejecuta solo la primera vez (volumen vacío).
-- La BBDD principal `roomzone_dev` ya la crea Postgres a partir de POSTGRES_DB en docker-compose.
CREATE DATABASE roomzone_test;
GRANT ALL PRIVILEGES ON DATABASE roomzone_test TO roomzone;
