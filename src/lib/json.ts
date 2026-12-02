/**
 * JSON for <script> blocks: "<" is escaped so content like "</script>" can never close the block.
 */
export function scriptJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
