const format = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

/** Formats an API timestamp (ISO-8601, UTC) in the user's own time zone. */
export function formatDateTime(iso: string): string {
  return format.format(new Date(iso))
}
