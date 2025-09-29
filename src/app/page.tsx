'use client'

import { useState, useEffect, useRef } from 'react'
import { 
  ChevronRight, 
  Zap, 
  Brain, 
  Target, 
  Clock, 
  DollarSign, 
  Leaf, 
  Users, 
  TrendingUp,
  ArrowRight,
  Star,
  Globe,
  Shield,
  Lightbulb,
  BarChart3,
  Award,
  Factory,
  Recycle,
  Play,
  CheckCircle,
  Quote,
  Sparkles,
  Database,
  Menu,
  X
} from 'lucide-react'

// Intersection Observer Hook
const useIntersectionObserver = (threshold: number = 0.1) => {
  const [isVisible, setIsVisible] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
        }
      },
      { threshold }
    )

    if (ref.current) {
      observer.observe(ref.current)
    }

    return () => {
      if (ref.current) {
        observer.unobserve(ref.current)
      }
    }
  }, [threshold])

  return [ref, isVisible] as const
}

// Counter Animation Hook
const useCounter = (end: number, duration: number = 2000, shouldStart: boolean = true) => {
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!shouldStart) return

    let startTime: number
    let animationFrame: number

    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime
      const progress = Math.min((currentTime - startTime) / duration, 1)
      
      setCount(Math.floor(progress * end))
      
      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate)
      }
    }

    animationFrame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(animationFrame)
  }, [end, duration, shouldStart])

  return count
}

// Animated Counter Component
const AnimatedCounter = ({ value, suffix = '', prefix = '', shouldStart }: { 
  value: number, 
  suffix?: string, 
  prefix?: string, 
  shouldStart: boolean 
}) => {
  const count = useCounter(value, 2000, shouldStart)
  return <span>{prefix}{count.toLocaleString()}{suffix}</span>
}

export default function LandingPage() {
  const [isVisible, setIsVisible] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [metricsRef, isMetricsVisible] = useIntersectionObserver(0.2)
  const [featuresRef, isFeaturesVisible] = useIntersectionObserver(0.1)
  const [ctaRef, isCtaVisible] = useIntersectionObserver(0.3)

  useEffect(() => {
    setIsVisible(true)
  }, [])

  return (
    <div className="min-h-screen bg-white antialiased">
      {/* Professional Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-xl border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center space-x-3">
              <div className="flex flex-col">
                <span className="text-xl font-semibold text-gray-900 leading-none">Metis AI</span>
                <span className="text-xs text-gray-500 leading-none">LCA Platform</span>
              </div>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-8">
              <a href="#features" className="text-gray-600 hover:text-gray-900 transition-colors text-sm font-medium">
                Features
              </a>
              <a href="#metrics" className="text-gray-600 hover:text-gray-900 transition-colors text-sm font-medium">
                Results
              </a>
              <a href="#testimonials" className="text-gray-600 hover:text-gray-900 transition-colors text-sm font-medium">
                Case Studies
              </a>
              <a href="#pricing" className="text-gray-600 hover:text-gray-900 transition-colors text-sm font-medium">
                Pricing
              </a>
              <a href="/demo" className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-full transition-all duration-200 font-medium text-sm shadow-sm hover:shadow-md">
                Start Free Trial
              </a>
            </div>

            {/* Mobile Menu Button */}
            <div className="md:hidden">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden border-t border-gray-100 bg-white">
              <div className="px-2 pt-2 pb-3 space-y-1">
                <a href="#features" className="block px-3 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors">Features</a>
                <a href="#metrics" className="block px-3 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors">Results</a>
                <a href="#testimonials" className="block px-3 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors">Case Studies</a>
                <a href="#pricing" className="block px-3 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors">Pricing</a>
                <div className="pt-2">
                  <a href="/demo" className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-full transition-all duration-200 font-medium text-sm">
                    Start Free Trial
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Full-Screen Hero Section */}
      <section className="min-h-screen flex items-center justify-center relative">
        {/* Background Elements */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50/30 via-white to-purple-50/30"></div>
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl"></div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center">
            <div className={`transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
              {/* Badge */}
              <div className="inline-flex items-center px-4 py-2 rounded-full bg-blue-50 border border-blue-200 mb-12">
                <Star className="w-4 h-4 text-blue-600 mr-2" />
                <span className="text-blue-700 font-medium text-sm">Trusted by 500+ Industry Leaders</span>
              </div>

              {/* Large Headline */}
              <h1 className="text-5xl sm:text-6xl lg:text-7xl xl:text-8xl font-thin text-gray-900 mb-10 leading-none tracking-tight max-w-5xl mx-auto">
                The future of{' '}
                <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800 bg-clip-text text-transparent font-light block sm:inline">
                  sustainable
                </span>{' '}
                manufacturing
              </h1>
              
              {/* Subtitle */}
              <p className="text-xl sm:text-2xl text-gray-600 mb-14 font-light leading-relaxed max-w-4xl mx-auto">
                Metis AI transforms Life Cycle Assessment with intelligent automation, 
                reducing analysis time from months to weeks while ensuring 92% accuracy.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-8 mb-20">
                <a href="/demo" className="group bg-blue-600 hover:bg-blue-700 text-white px-12 py-5 rounded-full text-xl font-medium transition-all duration-200 flex items-center shadow-lg hover:shadow-xl min-w-[240px] justify-center">
                  Start Free Trial
                  <ArrowRight className="w-6 h-6 ml-4 group-hover:translate-x-1 transition-transform" />
                </a>
                <button className="text-gray-700 hover:text-gray-900 px-12 py-5 text-xl font-medium transition-colors flex items-center min-w-[240px] justify-center border border-gray-300 rounded-full hover:border-gray-400">
                  <Play className="w-6 h-6 mr-4" />
                  Watch Demo
                </button>
              </div>

              {/* Trust Indicators */}
              <div className="flex flex-wrap items-center justify-center gap-12 opacity-60">
                <div className="text-sm text-gray-500 font-medium tracking-wide">TRUSTED BY</div>
                <div className="flex items-center space-x-3">
                  <Factory className="w-6 h-6 text-gray-400" />
                  <span className="text-sm text-gray-500 font-medium">Steel Industry</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Globe className="w-6 h-6 text-gray-400" />
                  <span className="text-sm text-gray-500 font-medium">Mining Operations</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Recycle className="w-6 h-6 text-gray-400" />
                  <span className="text-sm text-gray-500 font-medium">Manufacturing</span>
                </div>
              </div>
            </div>
          </div>
        </div>

      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div ref={featuresRef} className="text-center mb-20">
            <div className={`transition-all duration-1000 ${isFeaturesVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
              <h2 className="text-4xl sm:text-5xl lg:text-6xl font-thin text-gray-900 mb-6 tracking-tight leading-tight">
                Engineered for{' '}
                <span className="text-blue-600">excellence</span>
              </h2>
              <p className="text-xl text-gray-600 font-light max-w-3xl mx-auto leading-relaxed">
                Three AI modules working in perfect harmony to revolutionize your LCA process with unprecedented speed and accuracy.
              </p>
            </div>
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            {/* Feature 1 */}
            <div className={`transition-all duration-700 ${isFeaturesVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
              <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 hover:shadow-lg transition-shadow duration-300 h-full">
                <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl flex items-center justify-center mb-6">
                  <Sparkles className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-2xl font-semibold text-gray-900 mb-4">
                  Intelligent Setup
                </h3>
                <p className="text-gray-600 leading-relaxed mb-6">
                  AI-powered knowledge graphs instantly generate complete process blueprints from simple product descriptions. 
                  What once took weeks now happens in minutes.
                </p>
                <div className="flex items-center text-blue-600 font-medium hover:text-blue-700 transition-colors cursor-pointer">
                  Learn more
                  <ChevronRight className="w-4 h-4 ml-2" />
                </div>
              </div>
            </div>

            {/* Feature 2 */}
            <div className={`transition-all duration-700 delay-100 ${isFeaturesVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
              <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 hover:shadow-lg transition-shadow duration-300 h-full">
                <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center mb-6">
                  <Brain className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-2xl font-semibold text-gray-900 mb-4">
                  Predictive Intelligence
                </h3>
                <p className="text-gray-600 leading-relaxed mb-6">
                  Advanced machine learning models predict missing data with 92% accuracy. 
                  Never let incomplete information stall your analysis again.
                </p>
                <div className="flex items-center text-purple-600 font-medium hover:text-purple-700 transition-colors cursor-pointer">
                  Learn more
                  <ChevronRight className="w-4 h-4 ml-2" />
                </div>
              </div>
            </div>

            {/* Feature 3 */}
            <div className={`transition-all duration-700 delay-200 ${isFeaturesVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
              <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 hover:shadow-lg transition-shadow duration-300 h-full">
                <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center mb-6">
                  <Target className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-2xl font-semibold text-gray-900 mb-4">
                  Impact Optimization
                </h3>
                <p className="text-gray-600 leading-relaxed mb-6">
                  Genetic algorithms discover optimal process flows, reducing environmental impact by up to 40%. 
                  Turn sustainability into competitive advantage.
                </p>
                <div className="flex items-center text-green-600 font-medium hover:text-green-700 transition-colors cursor-pointer">
                  Learn more
                  <ChevronRight className="w-4 h-4 ml-2" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics Section */}
      <section id="metrics" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div ref={metricsRef} className={`text-center mb-16 transition-all duration-1000 ${isMetricsVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-thin text-gray-900 mb-6 tracking-tight">
              Proven results
            </h2>
            <p className="text-xl text-gray-600 font-light max-w-3xl mx-auto">
              Trusted by industry leaders worldwide to deliver exceptional outcomes
            </p>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
            <div className={`text-center transition-all duration-700 ${isMetricsVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
              <div className="text-4xl sm:text-5xl font-thin text-blue-600 mb-3">
                <AnimatedCounter value={85} suffix="%" shouldStart={isMetricsVisible} />
              </div>
              <div className="text-gray-600 font-medium">Time Saved</div>
              <div className="text-sm text-gray-500 mt-1">vs Traditional Methods</div>
            </div>
            
            <div className={`text-center transition-all duration-700 delay-100 ${isMetricsVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
              <div className="text-4xl sm:text-5xl font-thin text-purple-600 mb-3">
                <AnimatedCounter value={92} suffix="%" shouldStart={isMetricsVisible} />
              </div>
              <div className="text-gray-600 font-medium">Data Accuracy</div>
              <div className="text-sm text-gray-500 mt-1">Verified Results</div>
            </div>
            
            <div className={`text-center transition-all duration-700 delay-200 ${isMetricsVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
              <div className="text-4xl sm:text-5xl font-thin text-green-600 mb-3">
                <AnimatedCounter value={40} suffix="%" shouldStart={isMetricsVisible} />
              </div>
              <div className="text-gray-600 font-medium">Impact Reduction</div>
              <div className="text-sm text-gray-500 mt-1">Environmental Benefit</div>
            </div>
            
            <div className={`text-center transition-all duration-700 delay-300 ${isMetricsVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
              <div className="text-4xl sm:text-5xl font-thin text-orange-600 mb-3">
                <AnimatedCounter value={500} suffix="+" shouldStart={isMetricsVisible} />
              </div>
              <div className="text-gray-600 font-medium">Companies</div>
              <div className="text-sm text-gray-500 mt-1">Trust Metis AI</div>
            </div>
          </div>

          {/* Testimonial */}
          <div className={`text-center transition-all duration-1000 delay-500 ${isMetricsVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
            <div className="bg-gray-50 rounded-2xl p-8 sm:p-12 max-w-4xl mx-auto border border-gray-100">
              <Quote className="w-10 h-10 text-blue-600 mx-auto mb-6" />
              <p className="text-xl sm:text-2xl font-light text-gray-900 leading-relaxed mb-6">
                "Metis AI delivers comprehensive Life Cycle Assessment with intelligent automation, 
                reducing analysis time from months to weeks while ensuring 92% accuracy through advanced AI models."
              </p>
              <div className="flex items-center justify-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-purple-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-semibold text-lg">MA</span>
                </div>
                <div className="text-left">
                  <div className="text-gray-900 font-semibold">Metis AI Platform</div>
                  <div className="text-gray-600 text-sm">Advanced LCA Automation Engine</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div ref={ctaRef} className={`text-center transition-all duration-1000 ${isCtaVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-thin text-white mb-8 tracking-tight leading-tight">
              Ready to transform your{' '}
              <span className="text-blue-400">LCA process?</span>
            </h2>
            
            <p className="text-xl text-gray-300 font-light mb-12 max-w-3xl mx-auto leading-relaxed">
              Join 500+ industry professionals who have revolutionized their sustainability analysis. 
              Start your free trial today — no credit card required.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6">
              <a href="/demo" className="group bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-full text-lg font-medium transition-all duration-200 flex items-center shadow-lg hover:shadow-xl min-w-[200px] justify-center">
                Start Free Trial
                <ArrowRight className="w-5 h-5 ml-3 group-hover:translate-x-1 transition-transform" />
              </a>
              <button className="text-blue-400 hover:text-blue-300 px-8 py-4 text-lg font-medium transition-colors min-w-[200px]">
                Schedule Demo
              </button>
            </div>

            {/* Trust badges */}
            <div className="mt-12 flex flex-wrap items-center justify-center gap-8 opacity-60">
              <div className="flex items-center space-x-2">
                <Shield className="w-5 h-5 text-gray-400" />
                <span className="text-sm text-gray-400">Enterprise Security</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-5 h-5 text-gray-400" />
                <span className="text-sm text-gray-400">SOC 2 Compliant</span>
              </div>
              <div className="flex items-center space-x-2">
                <Award className="w-5 h-5 text-gray-400" />
                <span className="text-sm text-gray-400">ISO 14001 Certified</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-16 bg-white border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
            {/* Company Info */}
            <div className="md:col-span-2">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-9 h-9 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                  <Brain className="w-5 h-5 text-white" />
                </div>
                <div className="flex flex-col">
                  <span className="text-xl font-semibold text-gray-900 leading-none">Metis AI</span>
                  <span className="text-xs text-gray-500 leading-none">LCA Platform</span>
                </div>
              </div>
              <p className="text-gray-600 font-light max-w-md leading-relaxed mb-6">
                Transforming industrial sustainability through AI-powered Life Cycle Assessment. 
                Built for the future of sustainable manufacturing.
              </p>
              <div className="flex space-x-4">
                <a href="#" className="text-gray-400 hover:text-gray-600 transition-colors">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path fillRule="evenodd" d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" clipRule="evenodd" />
                  </svg>
                </a>
                <a href="#" className="text-gray-400 hover:text-gray-600 transition-colors">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.072 4.072 0 012.8 9.713v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 012 18.407a11.616 11.616 0 006.29 1.84" />
                  </svg>
                </a>
                <a href="#" className="text-gray-400 hover:text-gray-600 transition-colors">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path fillRule="evenodd" d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.174-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.402.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.357-.629-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24.009 12.017 24.009c6.624 0 11.99-5.367 11.99-11.988C24.007 5.367 18.641.001.012.017z" clipRule="evenodd" />
                  </svg>
                </a>
              </div>
            </div>

            {/* Platform Links */}
            <div>
              <h4 className="text-gray-900 font-semibold mb-4">Platform</h4>
              <ul className="space-y-3 text-gray-600">
                <li><a href="#" className="hover:text-gray-900 transition-colors">Features</a></li>
                <li><a href="#" className="hover:text-gray-900 transition-colors">Pricing</a></li>
                <li><a href="#" className="hover:text-gray-900 transition-colors">API Documentation</a></li>
                <li><a href="#" className="hover:text-gray-900 transition-colors">Integrations</a></li>
                <li><a href="#" className="hover:text-gray-900 transition-colors">Security</a></li>
              </ul>
            </div>

            {/* Company Links */}
            <div>
              <h4 className="text-gray-900 font-semibold mb-4">Company</h4>
              <ul className="space-y-3 text-gray-600">
                <li><a href="#" className="hover:text-gray-900 transition-colors">About Us</a></li>
                <li><a href="#" className="hover:text-gray-900 transition-colors">Careers</a></li>
                <li><a href="#" className="hover:text-gray-900 transition-colors">Contact</a></li>
                <li><a href="#" className="hover:text-gray-900 transition-colors">Press</a></li>
                <li><a href="#" className="hover:text-gray-900 transition-colors">Partners</a></li>
              </ul>
            </div>
          </div>

          {/* Bottom Footer */}
          <div className="pt-8 border-t border-gray-100">
            <div className="flex flex-col md:flex-row justify-between items-center">
              <div className="text-gray-500 text-sm mb-4 md:mb-0">
                © 2024 Metis AI. All rights reserved.
              </div>
              <div className="flex space-x-6 text-sm text-gray-500">
                <a href="#" className="hover:text-gray-700 transition-colors">Privacy Policy</a>
                <a href="#" className="hover:text-gray-700 transition-colors">Terms of Service</a>
                <a href="#" className="hover:text-gray-700 transition-colors">Cookie Policy</a>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}