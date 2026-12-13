import * as z from 'zod'
import '../../../../src/shared/validation/zod-salvage.ts'

// Require an explicit opened verdict so malformed replies cannot masquerade as declined opens.
export const fileTapOpenedSchema = z.looseObject({ opened: z.boolean() })
