# Spendly

A responsive personal expense tracker built with HTML, CSS and vanilla JavaScript.

## Run

Open `index.html` in a modern browser. No installation or build step is required.

For a local web server, run `python -m http.server 8000` from this folder and visit http://localhost:8000.

## Use

Select **Add expense** to enter a title, amount in rupees, category and date. Use **Edit** or **Delete** in the expense history to update records. Search by title or filter by month and category. The summary and chart show all-time data, with a separate current-month total. **Export CSV** downloads all expenses.

Expenses are saved in the browser's localStorage for the current origin. Browser data removal can erase them. Export a CSV to keep a separate copy. Opening the app from another browser or origin may show a separate set of expenses.

## Files

- `index.html` — page structure and expense form
- `style.css` — responsive styling
- `app.js` — expense management, filtering, chart and export

