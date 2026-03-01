import type { FastifyInstance } from 'fastify'

const APP_VERSION = process.env['npm_package_version'] ?? '1.0.0'

export async function healthRoute(app: FastifyInstance): Promise<void> {
  app.get('/health', async (_request, reply) => {
    return reply.code(200).send({
      success: true,
      data: {
        status: 'ok',
        version: APP_VERSION,
      },
    })
  })
}
