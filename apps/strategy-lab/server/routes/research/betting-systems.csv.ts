// The systems study as CSV, one line per game and system.
export default defineEventHandler((event) => {
  setHeader(event, 'content-type', 'text/csv; charset=utf-8')

  return renderStudyCsv()
})
