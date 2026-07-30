import type { NextConfig } from 'next';
import path from 'path';

const nextConfig: NextConfig = {
  // Strict React mode for catching common bugs
  reactStrictMode: true,

  // Output standalone build for Docker
  output: 'standalone',

  // Transpile shared monorepo package
  transpilePackages: ['@beautyhub/shared', 'three', '@react-three/fiber', '@react-three/drei'],

  // Ensure 'three' resolves correctly for sub-dependencies (maath, etc.)
  // In this monorepo, three is hoisted to the root node_modules
  webpack: (config) => {
    config.resolve = config.resolve || {};
    config.resolve.alias = {
      ...config.resolve.alias,
      three: path.resolve(__dirname, '../../node_modules/three'),
    };
    return config;
  },
};

export default nextConfig;
