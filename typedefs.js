export const typeDefs = `
    "A user from the course example."
    type User { id: ID!, name: String! }
    "JWT access token. The refresh token is sent in an HTTP-only cookie."
    type LoginResponse {
        username: String!
        access_token: String!
        token_type: String!
        expires_in: String!
    }
    "The current progress of a todo."
    enum TodoState { todo doing done }
    "A task in the todo list."
    type Todo {
        id: ID!
        title: String!
        description: String!
        state: TodoState!
        dueDate: String
        createdAt: String!
        updatedAt: String!
    }
    "Dates must use YYYY-MM-DD."
    input NewTodo {
        title: String!
        description: String
        state: TodoState
        dueDate: String
    }
    "Send at least one field. Omitted fields stay unchanged."
    input TodoChanges {
        title: String
        description: String
        state: TodoState
        dueDate: String
    }
    type Query {
        "List all todos, optionally filtered by state. Requires login."
        todos(state: TodoState): [Todo!]!
        "Find a todo by ID. Requires login."
        todo(id: ID!): Todo!
        "Export todos as CSV text, optionally filtered by state. Requires login."
        todosCsv(state: TodoState): String!
        "List users. Requires login."
        getAllUsers: [User!]!
        "Find a user. Requires login."
        getUserById(id: ID!): User
    }
    type Mutation {
        "Log in and receive an access token and refresh cookie."
        login(username: String!, password: String!): LoginResponse!
        "Rotate the refresh cookie and obtain a new access token."
        refresh: LoginResponse!
        "Invalidate the refresh token and clear its cookie."
        logout: Boolean!
        "Create a todo. Requires login."
        addTodo(input: NewTodo!): Todo!
        "Change a todo. Requires login."
        updateTodo(id: ID!, input: TodoChanges!): Todo!
        "Delete a todo. Requires login."
        deleteTodo(id: ID!): Boolean!
        "Add a user to the course example. Requires login."
        addUser(name: String!): User!
    }
`
