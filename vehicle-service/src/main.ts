import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module.js'
import { readEnvironment } from './config/environment.js'

async function bootstrap(): Promise<void> {
  const { port } = readEnvironment(process.env)
  const app = await NestFactory.create(AppModule)
  app.enableShutdownHooks()
  await app.listen(port)
}

bootstrap().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
