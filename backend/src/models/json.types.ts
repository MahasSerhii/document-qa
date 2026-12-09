type JsonPrimitive = string | number | boolean | null
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue }
export type SqlParam = string | number | boolean | null | Date | Array<string | number | null>
export type LogFields = Record<string, string | number | boolean | null>
