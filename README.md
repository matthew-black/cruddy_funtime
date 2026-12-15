# Full-Stack CRUD Starter

##### Tech Stack:

* Client-Side / Front-End:
  * HTML
  * CSS
  * JS
* Server-Side / Back-End:
  * JS
  * Node
  * Express
  * SQLite (Node's built-in `node:sqlite`, needs Node 22.5+)

##### Usage:

1. Click "Use this template" then "Create a new repository".
  * In the "Owner" dropdown that pops up, be sure to choose *your own* GitHub account.
  * Name the repository whatever you'd like. Only rule is *no swears*.
2. Clone the repo you've just generated.
3. `cd` into the repo.
4. Run `npm install` to install this repo's dependencies.
    * This will create the `node_modules/` folder.
5. Modify the `CREATE TABLE` and `INSERT INTO` statements in `database.sql` to reflect what you are going to build.
6. The first time the server starts, it creates `lil_crud.sqlite` and runs `database.sql` to build and seed the table.
  * To reset the database, delete `lil_crud.sqlite` and restart the server.
7. Run `npm start` to start the server with `nodemon`.
  * Or, kick it old-school and use `node server/server.js`.
8. Go to `http://localhost:5001`.
9. Build a CRUD app.
10. Run `npm test` to smoke-test every route against a throwaway database.


## GET Functionality:

Get the data out of SQL and display on DOM!

🐻 = Client-Side
🐻‍❄️ = Server-Side

1. 🐻 Ask the server for the "us" data.
  * Inside a `getAndRender` function.
  * `axios` to make the HTTP GET request.
2. 🐻‍❄️ Ask the database for the "us" data.
  * Inside a GET route.
  * `pool.query` to send a `SELECT * FROM us` SQL query.
3. 🐻‍❄️ When our "us" data comes back (AKA: Inside the `pool.query`'s `.then`.), we send it to the client.
  * `dbResult.rows` will be the actual data we want to mail back to the client.
4. 🐻 Now the data we asked for in Step 1 is here. We need to write code that will render this data on the DOM.
  * Inside the `getAndRender` function.
  * DOM manipulation happens to display the "us" data we just got.


## POST Functionality:

Collect a name from the user, then send it to the server and insert it into the "us" table.

🐻 = Client-Side
🐻‍❄️ = Server-Side

1. 🐻 Create a form in `index.html` with one input to collect a name and a submit button.
2. 🐻 When the submit button gets clicked, send the name to the server.
  * Inside a `createPerson` or `handleSubmit` function.
  * `axios` to make the HTTP POST request.
3. 🐻‍❄️ Ask the database to insert a new row into the "us" table, using the name that got sent.
  * Inside a POST route.
  * `pool.query` to send a `INSERT INTO` SQL query.
  * Gonna need to do the ol' `pool.query(sqlText, sqlValues)` trick. 🙂
  * If the name is blank, send status 400 and insert nothing.
4. 🐻‍❄️ When the `INSERT INTO` SQL query has succeeded, send status 201 to the client.
5. 🐻 Now we know that our POST request was successful, we call our `getAndRender` function to refresh the DOM with our database data.


## PUT Functionality:

Flip a person's `ishungry` value when their "toggle hungry" button gets clicked.

🐻 = Client-Side
🐻‍❄️ = Server-Side

1. 🐻 Render a "toggle hungry" button next to each person.
  * Inside the `getAndRenderDB` function.
  * Each button knows the `id` of the person it belongs to.
2. 🐻 When a toggle button gets clicked, tell the server which person to update.
  * Inside a `toggleHungry` function.
  * `axios` to make the HTTP PUT request to `/us/:id`.
3. 🐻‍❄️ Ask the database to flip that row's `ishungry` value.
  * Inside a PUT route. The id arrives as `req.params.id`.
  * `pool.query(sqlText, sqlValues)` to send an `UPDATE us SET ishungry = NOT ishungry WHERE id = $1` SQL query.
4. 🐻‍❄️ When the `UPDATE` SQL query has succeeded, send status 200 to the client.
  * If no row has that id (`dbResult.rowCount` is 0), send status 404 instead.
5. 🐻 Now we know that our PUT request was successful, we call `getAndRenderDB` to refresh the DOM.


## DELETE Functionality:

Remove a person from the "us" table when their "delete" button gets clicked.

🐻 = Client-Side
🐻‍❄️ = Server-Side

1. 🐻 Render a "delete" button next to each person.
  * Inside the `getAndRenderDB` function.
  * Each button knows the `id` of the person it belongs to.
2. 🐻 When a delete button gets clicked, tell the server which person to delete.
  * Inside a `deletePerson` function.
  * `axios` to make the HTTP DELETE request to `/us/:id`.
3. 🐻‍❄️ Ask the database to delete that row.
  * Inside a DELETE route. The id arrives as `req.params.id`.
  * `pool.query(sqlText, sqlValues)` to send a `DELETE FROM us WHERE id = $1` SQL query.
4. 🐻‍❄️ When the `DELETE` SQL query has succeeded, send status 200 to the client.
  * If no row has that id (`dbResult.rowCount` is 0), send status 404 instead.
5. 🐻 Now we know that our DELETE request was successful, we call `getAndRenderDB` to refresh the DOM.


## EDIT NAME Functionality:

Change a person's name, right there in the list.

🐻 = Client-Side
🐻‍❄️ = Server-Side

1. 🐻 Render an "edit" button next to each person.
  * Inside the `getAndRenderDB` function.
  * Clicking it swaps that person's label for a text input (prefilled with their name), plus "save" and "cancel" buttons.
  * "cancel" (or the Escape key) puts the row back the way it was.
2. 🐻 When "save" gets clicked (or Enter gets pressed), send the new name to the server.
  * Inside a `saveName` function.
  * `axios` to make the HTTP PUT request to `/us/:id/name`, with a data object like `{name: name}`.
  * If the input is blank, don't send anything.
3. 🐻‍❄️ Ask the database to change that row's name.
  * Inside a `PUT /:id/name` route. The id arrives as `req.params.id`, the name as `req.body.name`.
  * Trim the name. If it is missing, not a string, or blank, send status 400 and change nothing.
  * `pool.query(sqlText, sqlValues)` to send an `UPDATE us SET name = $1 WHERE id = $2` SQL query.
4. 🐻‍❄️ When the `UPDATE` SQL query has succeeded, send status 200 to the client.
  * If no row has that id (`dbResult.rowCount` is 0), send status 404 instead.
  * The person's `ishungry` value must not change.
5. 🐻 Now we know that our PUT request was successful, we call `getAndRenderDB` to refresh the DOM.

## When Things Go Wrong:

* 🐻‍❄️ Every route has a `.catch` that logs the error and sends status 500.
* 🐻 Every `axios` call has a `.catch` that logs the error, so a failed request never fails silently.
* 🐻 `getAndRenderDB` empties the list before rendering, so refreshing never shows duplicates.
