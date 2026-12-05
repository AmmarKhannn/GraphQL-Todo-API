import './config.js'
import { ApolloServer } from '@apollo/server'
import { GraphQLError } from 'graphql'
import { startStandaloneServer } from '@apollo/server/standalone'
import { typeDefs } from './typedefs.js'
import { resolvers } from './resolvers.js'
import { pool } from './databases/mariadb.js'
import { verifyToken } from './services/tokenService.js'
import { rateLimiter } from './services/rateLimiterService.js'

const server = new ApolloServer({
    typeDefs,
    resolvers,
})

const { url } = await startStandaloneServer(server, {
    context: async ({ req, res }) => {

        const rateLimit = rateLimiter(req)
        res.setHeader('RateLimit-Limit', rateLimit.limit)
        res.setHeader('RateLimit-Remaining', rateLimit.remaining)
        res.setHeader('RateLimit-Reset', rateLimit.reset + 's')
        if (rateLimit.exceeded) {
            throw new GraphQLError('Too many requests. Please try again later.', {
                extensions: { code: 'TOO_MANY_REQUESTS', http: { status: 429 } }
            })
        }

        const authHeader = req.headers.authorization
        const user = authHeader ? await verifyToken( authHeader ) : null

        return { user, req, res }
    },
    listen: { port: 4000 }
})

console.log(`Server ready at: ${url}`)

//Gracefull shutdown
let shuttingDown = false

const shutdown = async () => {
    if (shuttingDown) return
    shuttingDown = true

    console.log('Shutting down server...')

    try {
        await server.stop()
        await pool.end()

        console.log('Server and database connections closed.')
        process.exit(0)
    } catch (error) {
        console.error('Shutdown error:', error)
        process.exit(1)
    }
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)