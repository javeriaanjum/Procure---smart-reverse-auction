# ProCure - Smart Reverse Auction System

Java 21, Spring Boot, Spring JDBC, MySQL 8.4, HTML/CSS/JavaScript.
Sellers quote independently; the customer compares weighted scores and selects a supplier. Sellers never see other offers.

## Run on Windows
1. Install **JDK 21** (Temurin) and **MySQL 8.4 Server**. Keep MySQL running and note the root password.
2. On GitHub open **Actions**, pick the latest successful "Build and test" run, download **procure-app** and unzip it.
3. Copy `.env.example` to `.env` and put your MySQL root password after `DB_PASSWORD=`.
4. Double-click `run.bat`, then open http://localhost:8080

The first start creates the `procure` database, tables and demo data.

### Build it yourself instead
Install Maven 3.9, then in the project folder:

    mvn -DskipTests package
    run.bat

`mvn verify` also runs the tests. They change data, so point them at a spare database:
set `DB_URL` to a JDBC URL for an empty database first (see `application.properties`).

### If you already ran `database\setup_database.bat`
The app keeps that database and only adds the extra categories. This path is not covered by the automated build.

## Demo accounts (password: Procure@123)
| Portal | Email |
|---|---|
| Admin | admin@procure.test |
| Customer | customer@procure.test, customer2@procure.test |
| Seller | seller.a@procure.test to seller.d@procure.test |

Request #1 (office chairs) shows the comparison: scores 90.95, 78.24 and 77.32.
Change these passwords before using the app for anything but a demonstration.

## Layout
    database/        V1 schema (17 tables), V2 views (4), V3 seed, V4 categories
    src/main/java/   REST API under /api/v1
    *.html css/ js/  web pages (packaged into the jar; open them through the server, not Live Server)
    src/test/ tests/ API flow test and browser sign-in check

## Test status
GitHub Actions on Ubuntu with MySQL 8.4: the API flow test and a browser check (sign-in and dashboard load for all three roles,
plus the comparison page) pass. Windows, `run.bat` and most page buttons have not been tested by hand.

## Not included yet
AI assistant, Kannada and Hindi, PDF reports, file and image uploads, charts, pagination,
profile editing and password change.
