/** @type {import('next').NextConfig} */
const lanOrigins = (process.env.ALLOWED_DEV_ORIGINS || '192.168.100.168')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean)

const nextConfig = {
  output: 'standalone',
  allowedDevOrigins: lanOrigins,
  images: {
    unoptimized: true,
  },
}

export default nextConfig
