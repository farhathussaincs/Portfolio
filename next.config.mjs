/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static export: `npm run build` writes a plain HTML/CSS/JS site to out/, ready for Netlify.
  output: "export",
  // don't generate AGENTS.md in the project
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
