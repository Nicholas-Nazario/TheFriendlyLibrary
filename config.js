const {APP_ORIGIN} = process.env
for (const key of ['HARDCOVER_API_TOKEN','HARDCOVER_CLIENT_ID','HARDCOVER_CLIENT_SECRET','SESSION_SECRET','APP_ORIGIN']) {
  if (!process.env[key]?.trim()) throw Error('Missing '+key+' in environment')
}
if (new URL(APP_ORIGIN).origin !== APP_ORIGIN || !/^https?:/.test(APP_ORIGIN))
  throw Error('APP_ORIGIN must be an HTTP or HTTPS origin without a trailing slash')
const libraryName = process.env.LIBRARY_NAME?.trim() || 'The Friendly Library'
const timeZone = process.env.LIBRARY_TIME_ZONE || 'UTC'

function integerSetting(name, fallback, maximum) {
  const value = Number(process.env[name] || fallback)
  if (!Number.isInteger(value) || value < 1 || value > maximum)
    throw Error(name+' must be a whole number from 1 to '+maximum)
  return value
}

const port = integerSetting('PORT', 3000, 65535)
const refreshMinutes = integerSetting('CATALOG_REFRESH_MINUTES', 15, 1440)
const inboxDays = integerSetting('INBOX_RETENTION_DAYS', 90, 3650)
const dbPath = process.env.DB_PATH || 'library.sqlite'

module.exports = {APP_ORIGIN, libraryName, timeZone, port, refreshMinutes, inboxDays, dbPath}
