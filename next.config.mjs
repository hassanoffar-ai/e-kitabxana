/** @type {import('next').NextConfig} */
const isVercel = process.env.VERCEL === "1" || Boolean(process.env.VERCEL_ENV);

const nextConfig = {
  reactStrictMode: true,
  ...(isVercel ? {} : { output: "export" }),
  images: {
    unoptimized: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
