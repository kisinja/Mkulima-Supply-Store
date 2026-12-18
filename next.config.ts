import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "i.pinimg.com",
      },
      {
        protocol: "https",
        hostname: "example.com",
      },
    ],
  },
  async redirects() {
    return [
      {
        source: "/product/can-fertiliser-50kg",
        destination: "/product/can-50-kg-522390",
        permanent: true, // 308
      },
      {
        source: "/product/urea-fertiliser-50kg",
        destination: "/product/urea-kplus-50-kg-1787082245730",
        permanent: true,
      },
      {
        source: "/product/nyota-beans-936056",
        destination: "/product/nyota-beans-seed-2-kg-1797038729870",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
