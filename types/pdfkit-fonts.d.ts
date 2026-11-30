declare module 'pdfkit' {
  export function registerStdFonts(...fontData: unknown[]): void
}

declare module 'pdfkit/standard-fonts/Helvetica' {
  const Helvetica: { name: string }
  export default Helvetica
}

declare module 'pdfkit/standard-fonts/HelveticaBold' {
  const HelveticaBold: { name: string }
  export default HelveticaBold
}