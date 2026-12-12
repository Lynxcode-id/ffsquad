import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const ffsquad = require('./index.cjs')

export default ffsquad
export const generateFFSquad = ffsquad.generateFFSquad
export const config = ffsquad.config
export const boxes = ffsquad.boxes
