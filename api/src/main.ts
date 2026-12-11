import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import { ApiExceptionFilter } from './common/api-exception.filter'
import { loadEnvFiles } from './db/load-env'

loadEnvFiles(['.env', '../.env'])

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  app.enableCors({
    origin: [/http:\/\/localhost:\d+$/, /http:\/\/127\.0\.0\.1:\d+$/],
  })
  app.useGlobalFilters(new ApiExceptionFilter())
  const port = Number(process.env.PORT ?? 3000)
  await app.listen(port)
}

void bootstrap()
