/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  async redirects() {
    return [{ source: '/health', destination: '/api/health', permanent: false }]
  }
}

export default nextConfig
