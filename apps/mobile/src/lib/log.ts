/** Single exit point for errors. Sentry is wired in here once the project has an account. */
export function logError(error: unknown, context: Record<string, unknown> = {}): void {
  console.error('[error]', error, context);
}
