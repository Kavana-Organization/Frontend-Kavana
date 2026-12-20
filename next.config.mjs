/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  experimental: {
    optimizePackageImports: ['lucide-react', 'recharts', 'framer-motion'],
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
};

if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
  const api = new URL(process.env.NEXT_PUBLIC_API_BASE_URL);
  if (!['api-demo.kavana.my.id', 'localhost', '127.0.0.1'].includes(api.hostname)) {
    throw new Error('Demo frontend requires the demo API or local test API.');
  }
  nextConfig.redirects = async () => ['login', 'register', 'forgot-password'].map((page) => ({
    source: `/${page}`,
    destination: '/',
    permanent: false,
  }));
}

export default nextConfig;
