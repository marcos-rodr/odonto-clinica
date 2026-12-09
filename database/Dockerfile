# Persistence layer image: MySQL 8.0 with the project's server defaults baked in.
# The schema itself is NOT created here; Flyway (backend) owns it via
# backend/src/main/resources/db/migration.
FROM mysql:8.0

COPY conf.d/odonto.cnf /etc/mysql/conf.d/odonto.cnf

EXPOSE 3306
