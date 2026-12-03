import './config.js'
import express from 'express'
import { ApolloServer } from '@apollo/server'
import { expressMiddleware } from '@as-integrations/express5'
import { GraphQLError } from 'graphql'
import { typeDefs } from './typedefs.js'
import { resolvers } from './resolvers.js'
import security from './auth.cjs'

const { createAuth, verify, rateLimit } = security
const username = process.env.TODO_USERNAME
const auth = createAuth({ username, password: process.env.TODO_PASSWORD,
    accessSecret: process.env.JWT_ACCESS_SECRET, refreshSecret: process.env.JWT_REFRESH_SECRET,
    secureCookies: process.env.NODE_ENV === 'production' })
const server = new ApolloServer({ typeDefs, resolvers, introspection: true, csrfPrevention: true })
await server.start()
const app = express()
app.disable('x-powered-by')
app.use('/graphql', rateLimit(120, 60000), express.json({ limit: '16kb' }), expressMiddleware(server, {
    context: async ({ req, res }) => {
        const token = /^Bearer ([^ ]+)$/i.exec(req.headers.authorization || '')?.[1]
        const claims = verify(process.env.JWT_ACCESS_SECRET, token, 'access')
        return {
            user: claims?.sub === username ? username : null,
            runAuth: (action, args) => {
                // Reuse the REST authentication functions without sending a REST response.
                let status = 200
                let result
                const response = {
                    status(code) { status = code; return this },
                    cookie(...values) { res.cookie(...values); return this },
                    clearCookie(...values) { res.clearCookie(...values); return this },
                    set(...values) { res.set(...values); return this },
                    json(value) { result = value; return this },
                    end() { return this }
                }
                auth[action]({ ...req, headers: req.headers, body: args }, response)
                if (status >= 400) throw new GraphQLError(result.error, { extensions: { code: status === 401 ? 'UNAUTHENTICATED' : 'BAD_USER_INPUT' } })
                if (action === 'logout') return true
                return { username, access_token: result.accessToken, token_type: result.tokenType, expires_in: '15m' }
            }
        }
    }
}))
app.get('/', (_, res) => res.redirect('/graphql'))
app.listen(4000, () => console.log('GraphQL: http://localhost:4000/graphql'))
