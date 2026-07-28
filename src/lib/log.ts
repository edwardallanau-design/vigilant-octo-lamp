type LogFields = Record<string, unknown>

function write(level: 'info' | 'warn' | 'error', event: string, fields?: LogFields) {
  console.log(JSON.stringify({ level, event, ...fields }))
}

export const log = {
  info: (event: string, fields?: LogFields) => write('info', event, fields),
  warn: (event: string, fields?: LogFields) => write('warn', event, fields),
  error: (event: string, fields?: LogFields) => write('error', event, fields),
}
