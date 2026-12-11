# Database

- **Fresh install:** run `jenx_schema.sql` in MySQL Workbench.
- **Existing `jenx_courier` database:** run `upgrade_existing.sql` once. It adds the partner verification and document columns, the parcel material and dimension columns, payout columns, and the `feedback` table.
- Hibernate `ddl-auto=update` also adds the same columns on backend start. The scripts make the change explicit and set safe defaults for existing rows.
- Existing partners start as `PENDING` and must be approved by an admin before they can receive deliveries.
- The backend connects to `localhost:3306/jenx_courier` by default. Set `JENX_DB_USERNAME` and `JENX_DB_PASSWORD` before starting Spring Boot.
