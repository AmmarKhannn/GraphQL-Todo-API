# GraphQL Todo API

This project uses the Apollo Server 5 example from the lesson. I added the todo operations from the REST API to the GraphQL server. The todos are stored in the `todoitems` table in the MariaDB RestAPI database.

## Run the project

Use Node.js 20 or newer. The `.env` file uses the course database configuration. Keep the repository private and give the teachers access, because this file contains credentials. Do not share it publicly.

```sh
npm install
npm test
npm start
```

Open http://localhost:4000/ in a browser to use Apollo Sandbox. Log in using an account from the course `auth` table. Send the returned access token in the `Authorization: Bearer TOKEN` header. See [GRAPHQL.md](GRAPHQL.md) for all operations and examples.

## Files

- `app.js` starts the server and checks tokens and request limits.
- `typedefs.js` defines the GraphQL queries, mutations and types.
- `resolvers.js` connects the GraphQL operations to functions.
- `databases/` contains the MariaDB connection and SQL queries.
- `services/` contains login, token, rate limiting and todo functions.

The tests check input validation and CSV formatting. Testing live database queries requires access to the course database. The shared database should only be tested using your own temporary todo items. Refresh sessions and rate limits reset when the server restarts.
