import { getAllUsers, getUserById, addUser } from './databases/usersdb.js'
import { getAllTodos, getTodoById, addTodo, updateTodo, deleteTodo } from './databases/todoitemsdb.js'
import { login, refresh, logout } from './services/authServices.js'
import { validateTodo, toCsv } from './services/todoService.js'

const requireUser = (context) => {
    if (!context.user) throw new Error('Not authenticated')
}

export const resolvers = {
    Query: {
        getAllUsers: (parent, args, context) => {
            requireUser(context)
            return getAllUsers()
        },
        getUserById: (_, args, context) => {
            requireUser(context)
            return getUserById(args.id)
        },
        todos: (_, args, context) => {
            requireUser(context)
            return getAllTodos(args.state)
        },
        todo: async (_, args, context) => {
            requireUser(context)
            const item = await getTodoById(args.id)
            if (!item) throw new Error('Todo not found')
            return item
        },
        todosCsv: async (_, args, context) => {
            requireUser(context)
            return toCsv(await getAllTodos(args.state))
        }
    },
    Mutation: {
        login: (_, { username, password }, context) => login(username, password, context.req, context.res),
        refresh: (_, args, context) => refresh(context.req, context.res),
        logout: (_, args, context) => logout(context.req, context.res),
        addUser: (_, args, context) => {
            requireUser(context)
            return addUser(args)
        },
        addTodo: (_, args, context) => {
            requireUser(context)
            return addTodo(validateTodo(args.input, true))
        },
        updateTodo: async (_, args, context) => {
            requireUser(context)
            const item = await updateTodo(args.id, validateTodo(args.input, false))
            if (!item) throw new Error('Todo not found')
            return item
        },
        deleteTodo: async (_, args, context) => {
            requireUser(context)
            if (!await deleteTodo(args.id)) throw new Error('Todo not found')
            return true
        }
    }
}
