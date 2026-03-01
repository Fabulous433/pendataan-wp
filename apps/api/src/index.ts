import Fastify from 'fastify'
import cookie from '@fastify/cookie'
import multipart from '@fastify/multipart'
import fastifyStatic from '@fastify/static'
import { join } from 'node:path'
import { healthRoute } from '@http/routes/health.route'
import { authPlugin } from '@http/plugins/auth.plugin'
import { authRoute } from '@http/routes/auth.route'
import { adminUsersRoute } from '@http/routes/admin-users.route'
import { wpDaerahRoute } from '@http/routes/wp-daerah.route'
import { objekPajakRoute } from '@http/routes/objek-pajak.route'

const app = Fastify({ logger: true })

// Plugins
app.register(cookie)
app.register(authPlugin)
app.register(multipart)
app.register(fastifyStatic, {
  root: join(process.cwd(), 'uploads'),
  prefix: '/uploads/',
})

// Routes
app.register(healthRoute)
app.register(authRoute)
app.register(adminUsersRoute)
app.register(wpDaerahRoute)
app.register(objekPajakRoute)

// Start
const PORT = Number(process.env['PORT'] ?? 3000)

app.listen({ port: PORT, host: '0.0.0.0' }, (err, address) => {
  if (err) {
    app.log.error(err)
    process.exit(1)
  }
  app.log.info(`Server running at ${address}`)
})

export default app
