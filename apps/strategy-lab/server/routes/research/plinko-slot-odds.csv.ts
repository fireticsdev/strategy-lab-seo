import { renderPlinkoCsv } from '../../../utils/plinko-audit'

export default defineEventHandler((event) => {
  setHeader(event, 'content-type', 'text/csv; charset=utf-8')
  return renderPlinkoCsv()
})
