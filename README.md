PROCURE – SMART REVERSE AUCTION FRONTEND
==========================================

Project contents
----------------
HTML pages:
- index.html
- customer-login.html
- seller-login.html
- customer-dashboard.html
- seller-dashboard.html
- quotation-comparison.html
- quotation-comparision.html (older/alternate spelling retained from the original folder)

CSS:
- css/ contains the page-specific stylesheets extracted from the original HTML files.
  The stylesheets are kept page-specific to avoid changing the existing layouts.

JavaScript:
- js/ contains the JavaScript extracted from the original HTML files.
  index.html did not contain an inline JavaScript block, so it does not have a matching JS file.

How to run
----------
1. Extract the ZIP.
2. Open the extracted ProCure folder in VS Code.
3. Install/use the Live Server extension if available.
4. Right-click index.html and choose "Open with Live Server".
5. Navigate through the customer and seller login/dashboard pages.

Important project status
------------------------
- This is a frontend prototype, not a connected production application.
- The original pages include demo interactions and browser localStorage usage.
- Java, Spring Boot, database files, and backend APIs are not included in this frontend ZIP.
- The CSS and JavaScript have been separated into external files; the original HTML page content and designs have been retained.
- Keep the whole folder structure intact. Do not move HTML files away from the css/ and js/ folders.
- Use the same Live Server origin/browser when testing localStorage-based demo data.

Quotation comparison files
--------------------------
Both original files have been retained:
- quotation-comparison.html
- quotation-comparision.html

They are not identical. Use quotation-comparison.html as the main linked comparison page because the original navigation in that file points to itself. Keep the misspelled "comparision" file until the team confirms it is no longer needed.
