import type { PipeTransform } from '@nestjs/common'
import type { z } from 'zod'

import { ValidationFailedException } from '../../exceptions'
import type { JsonValue } from '../../models/json.types'

export class ZodValidationPipe<Schema extends z.ZodType> implements PipeTransform<
  JsonValue,
  z.infer<Schema>
> {
  constructor(private readonly schema: Schema) {}

  transform(value: JsonValue): z.infer<Schema> {
    const result = this.schema.safeParse(value)
    if (result.success) return result.data
    throw new ValidationFailedException(
      result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    )
  }
}
