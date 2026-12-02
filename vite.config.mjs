import { defineConfig } from 'vite';
import { siteReader } from './server/site-reader.mjs';

export default defineConfig({ plugins: [siteReader()] });
