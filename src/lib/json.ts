/**
 * JSON für <script>-Blöcke: „<“ wird maskiert, damit Inhalte wie „</script>“ den Block nie beenden können.
 */
export function scriptJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
