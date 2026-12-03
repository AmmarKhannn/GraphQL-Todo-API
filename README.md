# GraphQL Todo API

This is the Moodle GraphQL server adapted to use the todo operations from my earlier REST API. It supports adding, listing, finding, updating and deleting todos, filtering by state and CSV output. Login, refresh and logout are also included.

## Start the server

Use Node.js 20 or newer. Copy `.env.example` to `.env`. Set a password and two different random JWT secrets. Run this command twice to generate the secrets:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Then run:

```sh
npm install
npm start
```

Open http://localhost:4000/graphql to try the queries and view the schema. See [GRAPHQL.md](GRAPHQL.md) for examples and authentication instructions. Use `npm test` to run the tests after installing dependencies.

The todos, example users, refresh sessions and rate limits use memory, so they reset when the server restarts. The login uses one account configured in `.env`, instead of the Moodle MariaDB database. Do not upload `.env` to GitHub. For deployment use HTTPS and `NODE_ENV=production`.
