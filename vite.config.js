import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],

    /**
     * Server Configuration
     * Optimized for local development with fallback ports.
     */
    server: {
        port: 5173,
        host: true, // Listen on all network interfaces
        strictPort: false, // Automatically rotate if port is active
        cors: true, // Allow backend communication during dev
    },

    /**
     * Build Configuration
     * Production-ready settings for minimal bundle size and secure assets.
     */
    build: {
        outDir: 'dist',
        assetsDir: 'assets',
        sourcemap: false, // Security: hide source code in production
        minify: 'esbuild', // Performance: ultra-fast minification
        target: 'esnext', // Modern browsers only

        // Chunking strategy to avoid large monolithic bundles
        rollupOptions: {
            output: {
                manualChunks: {
                    react_vendor: ['react', 'react-dom'],
                    animation_vendor: ['framer-motion'],
                    three_vendor: ['three', '@react-three/fiber', '@react-three/drei'],
                    ai_vendor: ['@google/generative-ai'],
                },
            },
        },
    },

    /**
     * Dependency Optimization
     * Pre-bundles common dependencies for faster cold starts.
     */
    optimizeDeps: {
        include: ['react', 'react-dom', 'three'],
    },
})
