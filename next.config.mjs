/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  async redirects() {
    return [
      { source: '/health', destination: '/api/health', permanent: false },
      { source: '/reports', destination: '/daily-information', permanent: true }
    ]
  }
}

export default nextConfig
