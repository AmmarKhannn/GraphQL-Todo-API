# GraphQL API documentation

Endpoint: POST http://localhost:4000/ (the Apollo standalone server also accepts /graphql). Content-Type: application/json. A request body contains `query` and optionally `variables`. GraphQL returns JSON with `data` and, on errors, `errors`.

## Operations

| Operation | Arguments | Result | Authentication |
|---|---|---|---|
| login | username, password | LoginResponse | No |
| refresh | none | LoginResponse | Refresh cookie |
| logout | none | Boolean | No (uses refresh cookie if present) |
| todos | optional state | Todo list | Bearer |
| todo | id | Todo | Bearer |
| todosCsv | optional state | CSV string | Bearer |
| addTodo | input: NewTodo | Todo | Bearer |
| updateTodo | id, input: TodoChanges | Todo | Bearer |
| deleteTodo | id | Boolean | Bearer |
| getAllUsers | none | User list | Bearer |
| getUserById | id | User or null | Bearer |
| addUser | name | User | Bearer |

## Examples

Log in using your configured credentials:

```graphql
mutation Login($username: String!, $password: String!) {
  login(username: $username, password: $password) { access_token token_type expires_in }
}
```

Set variables to your configured username and password. Save the returned access_token and send `Authorization: Bearer YOUR_TOKEN` for protected operations. Login sets an HTTP-only refreshToken cookie.

```graphql
mutation { addTodo(input: {title: "Homework", dueDate: "2026-12-10"}) { id title state } }
```

```graphql
query { todos(state: todo) { id title description state dueDate createdAt updatedAt } }
```

```graphql
query One($id: ID!) { todo(id: $id) { id title state } }
```

```graphql
mutation Change($id: ID!) { updateTodo(id: $id, input: {state: done}) { id state updatedAt } }
```

```graphql
query { todosCsv(state: done) }
```

```graphql
mutation Remove($id: ID!) { deleteTodo(id: $id) }
```

Supply the returned todo ID as the `id` variable. States are todo, doing and done. Titles cannot be empty. Dates use YYYY-MM-DD. Updates must contain at least one field. Description and dueDate can be null. Title and state cannot be null.

```graphql
mutation { refresh { access_token expires_in } }
```

Send the refresh cookie from login; replace the old cookie with the returned cookie. Use a client with a cookie jar (for example curl or Postman) if the browser sandbox blocks cookies. To logout:

```graphql
mutation { logout }
```

Other course operations:

```graphql
mutation { addUser(name: "Example") { id name } }
query { getAllUsers { id name } }
query UserById($id: ID!) { getUserById(id: $id) { id name } }
```

Run these as separate requests. Errors appear in the GraphQL errors array, including missing login, invalid input and missing todos. Rate limiting returns HTTP 429. CSV is a string in a GraphQL JSON response, not a separate HTTP representation.

## Database

Todo queries read the `todoitems` table in the supplied MariaDB RestAPI database. Mutations insert, update or delete rows. Dates are returned as database date/time strings. The `auth` and `users` tables are used by the original lecture operations. Refresh sessions and rate limits are held in memory.
