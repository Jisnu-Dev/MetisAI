import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Metis AI - AI-Powered Life Cycle Assessment Platform',
  description: 'Transform months of LCA work into minutes with our intelligent multi-agent AI system for metallurgy and mining industries.',
  keywords: 'LCA, Life Cycle Assessment, AI, Metallurgy, Mining, Sustainability, Environmental Impact',
  authors: [{ name: 'Metis AI Team' }],
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  )
}
