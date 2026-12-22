/** @type {import('next').NextConfig} */
const nextConfig = {
  // The seed guides are read from disk at request time, so ship them with every route.
  outputFileTracingIncludes: { "/**": ["./data/guides/*.json", "./data/verification/*.json", "./data/live-examples/*.json"] },
};
export default nextConfig;
