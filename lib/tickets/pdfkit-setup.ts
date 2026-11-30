import { registerStdFonts } from 'pdfkit'
import Helvetica from 'pdfkit/standard-fonts/Helvetica'
import HelveticaBold from 'pdfkit/standard-fonts/HelveticaBold'

let registered = false

export function ensurePdfKitFonts() {
  if (registered) return
  registerStdFonts(Helvetica, HelveticaBold)
  registered = true
}