/** @type {import('next').NextConfig} */

const { i18n } = require('./next-i18next.config');

// const runtimeCaching = require('next-pwa/cache');
// const withPWA = require('next-pwa')({
//   disable: process.env.NODE_ENV === 'development',
//   dest: 'public',
//   runtimeCaching,
// });

const nextConfig = {
  reactStrictMode: true,
  i18n,
  // Next's default modularizeImports rewrites `date-fns` barrel imports to deep
  // paths like `date-fns/isBefore`. Those exist only as CommonJS directories, so
  // as ESM externals Node fails with ERR_UNSUPPORTED_DIR_IMPORT. Resolve server
  // externals through CommonJS instead.
  experimental: {
    esmExternals: false,
  },
  images: {
    domains: [
      'via.placeholder.com',
      'res.cloudinary.com',
      's3.amazonaws.com',
      '18.141.64.26',
      '127.0.0.1',
      'localhost',
      'picsum.photos',
      'alorii-sail.test',
      'alorii-files.s3.us-east-2.amazonaws.com',
      'localhost:9000',
      '127.0.0.1:9000',
      'lh3.googleusercontent.com',
      '127.0.0.1:8000',
    ],
  },
  ...(process.env.APPLICATION_MODE === 'production' && {
    typescript: {
      ignoreBuildErrors: true,
    },
    eslint: {
      ignoreDuringBuilds: true,
    },
  }),
};

module.exports = nextConfig;
