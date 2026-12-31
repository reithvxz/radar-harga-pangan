import type { NextConfig } from "next";

// Fully static: there is no server that could receive what a visitor types in.
const config: NextConfig = { output: "export" };
export default config;
