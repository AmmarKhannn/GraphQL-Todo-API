import { GraphQLError } from 'graphql'
import { randomUUID } from 'node:crypto'
import logic from './todoLogic.cjs'

const todos = []
const users = []

function requireUser(context) {
    if (!context.user) throw new GraphQLError('Not authenticated', { extensions: { code: 'UNAUTHENTICATED' } })
}
function findTodo(id) {
    const todo = todos.find(item => item.id === id)
    if (!todo) throw new GraphQLError('Todo not found', { extensions: { code: 'NOT_FOUND' } })
    return todo
}
function checkInput(input, creating) {
    const error = logic.validate(input, creating)
    if (error) throw new GraphQLError(error, { extensions: { code: 'BAD_USER_INPUT' } })
}
export const resolvers = {
    Query: {
        todos: (_, { state }, context) => {
            requireUser(context)
            return logic.filterTodos(todos, state ?? undefined)
        },
        todo: (_, { id }, context) => {
            requireUser(context)
            return findTodo(id)
        },
        todosCsv: (_, { state }, context) => {
            requireUser(context)
            return logic.toCsv(logic.filterTodos(todos, state ?? undefined))
        },
        getAllUsers: (_, args, context) => { requireUser(context); return users },
        getUserById: (_, { id }, context) => { requireUser(context); return users.find(user => user.id === id) || null }
    },
    Mutation: {
        login: (_, args, context) => context.runAuth('login', args),
        refresh: (_, args, context) => context.runAuth('refresh'),
        logout: (_, args, context) => context.runAuth('logout'),
        addTodo: (_, { input }, context) => {
            requireUser(context)
            checkInput(input, true)
            const todo = logic.makeTodo(input)
            todos.push(todo)
            return todo
        },
        updateTodo: (_, { id, input }, context) => {
            requireUser(context)
            checkInput(input, false)
            return logic.updateTodo(findTodo(id), input)
        },
        deleteTodo: (_, { id }, context) => {
            requireUser(context)
            const todo = findTodo(id)
            todos.splice(todos.indexOf(todo), 1)
            return true
        },
        addUser: (_, { name }, context) => {
            requireUser(context)
            const user = { id: randomUUID(), name }
            users.push(user)
            return user
        }
    }
}
