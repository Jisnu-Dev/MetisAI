'use client'

import { useState } from 'react'
import { User, X, History, Clock, FileText, BarChart3, Calendar, Brain, TrendingUp, Target, Zap, Activity, CheckCircle, AlertTriangle, Cpu, Mail, Phone, MapPin, Shield, Award, Settings, Edit } from 'lucide-react'
import FileSelectionModal from '../../components/FileSelectionModal'
import DatabaseViewer from '../../components/DatabaseViewer'
import { OpenLCAParser } from '../../utils/openLCAParser'
import { OpenLCAFile, ZolcaDatabase, FileTreeNode } from '../../types/openLCA'

export default function DemoPage() {
  const [isFileSelectionOpen, setIsFileSelectionOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState<OpenLCAFile | null>(null)
  const [database, setDatabase] = useState<Partial<ZolcaDatabase> | null>(null)
  const [fileTree, setFileTree] = useState<FileTreeNode[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const [isModelPerformanceOpen, setIsModelPerformanceOpen] = useState(false)

  const handleFileSelect = async (file: OpenLCAFile) => {
    setLoading(true)
    setError(null)
    setIsFileSelectionOpen(false)

    console.log('File selected:', file.name, 'Size:', file.size)

    try {
      const fileContent = file.content as File
      console.log('Starting to parse file...')
      const parsed = await OpenLCAParser.parseZolcaFile(fileContent)
      
      console.log('Parsing completed:', {
        fileTreeLength: parsed.fileTree.length,
        databaseKeys: Object.keys(parsed.database),
        fileTree: parsed.fileTree
      })
      
      setSelectedFile(file)
      setDatabase(parsed.database)
      setFileTree(parsed.fileTree)
    } catch (err) {
      setError('Failed to parse the database file: ' + (err as Error).message)
      console.error('Error parsing file:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleDatabaseClick = () => {
    setIsFileSelectionOpen(true)
    setIsHistoryOpen(false)
    setIsModelPerformanceOpen(false)
    setIsProfileOpen(false)
  }

  const handleCloseViewer = () => {
    setSelectedFile(null)
    setDatabase(null)
    setFileTree([])
    setError(null)
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Top Navigation Bar */}
      <nav className="fixed top-0 left-0 right-0 bg-white border-b border-gray-200 z-50">
        <div className="w-full px-2">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <a href="/" className="flex items-center pl-2 hover:opacity-80 transition-opacity">
                <h2 className="text-xl font-semibold text-gray-900">Metis AI</h2>
              </a>
              <button 
                onClick={handleDatabaseClick}
                className="ml-6 text-sm text-gray-600 hover:text-gray-900 transition-colors px-3 py-1 rounded hover:bg-gray-100"
              >
                Database
              </button>
              <button 
                onClick={() => {
                  setIsHistoryOpen(true)
                  setIsModelPerformanceOpen(false)
                  setIsProfileOpen(false)
                  setSelectedFile(null)
                  setDatabase(null)
                  setFileTree([])
                }}
                className="ml-4 text-sm text-gray-600 hover:text-gray-900 transition-colors px-3 py-1 rounded hover:bg-gray-100"
              >
                History
              </button>
              <button 
                onClick={() => {
                  setIsModelPerformanceOpen(true)
                  setIsHistoryOpen(false)
                  setIsProfileOpen(false)
                  setSelectedFile(null)
                  setDatabase(null)
                  setFileTree([])
                }}
                className="ml-4 text-sm text-gray-600 hover:text-gray-900 transition-colors px-3 py-1 rounded hover:bg-gray-100"
              >
                Model Performance
              </button>
              <button 
                onClick={() => {
                  // Handle download sample database functionality
                  const link = document.createElement('a');
                  link.href = '/steel.zolca';
                  link.download = 'steel.zolca';
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                }}
                className="ml-4 text-sm text-gray-600 hover:text-gray-900 transition-colors px-3 py-1 rounded hover:bg-gray-100"
              >
                Download sample database
              </button>
            </div>
            
            {/* Profile Icon */}
            <div className="flex items-center pr-2">
              <button
                onClick={() => {
                  setIsProfileOpen(true)
                  setIsHistoryOpen(false)
                  setIsModelPerformanceOpen(false)
                  setSelectedFile(null)
                  setDatabase(null)
                  setFileTree([])
                }}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition-colors"
                title="Profile"
              >
                <User className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <div className="pt-16 h-screen overflow-hidden">
        {selectedFile && database && !isHistoryOpen && !isModelPerformanceOpen && !isProfileOpen ? (
          /* Database Viewer - Inline */
          <DatabaseViewer
            file={selectedFile}
            database={database}
            fileTree={fileTree}
            onClose={handleCloseViewer}
            inline
          />
        ) : isProfileOpen ? (
          /* Profile Page - Full Screen */
          <div className="h-full overflow-y-auto bg-gray-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
              {/* Page Header */}
              <div className="mb-8">
                <div className="flex items-center space-x-3 mb-4">
                  <User className="w-8 h-8 text-blue-600" />
                  <h1 className="text-4xl font-thin text-gray-900 tracking-tight">User Profile</h1>
                </div>
                <p className="text-xl text-gray-600 font-light max-w-3xl leading-relaxed">
                  Manage your account settings, view usage statistics, and customize your LCA analysis preferences.
                </p>
              </div>

              {/* Profile Overview */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
                {/* Profile Card */}
                <div className="lg:col-span-1">
                  <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="p-6 text-center">
                      <div className="w-24 h-24 bg-gradient-to-br from-blue-600 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                        <span className="text-white font-semibold text-3xl">J</span>
                      </div>
                      <h2 className="text-2xl font-semibold text-gray-900 mb-1">Jisnu</h2>
                      <p className="text-gray-600 mb-2">Senior LCA Analyst</p>
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Active
                      </span>
                      <div className="flex justify-center space-x-3 mt-6">
                        <button className="flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm font-medium">
                          <Edit className="w-4 h-4 mr-2" />
                          Edit Profile
                        </button>
                        <button className="flex items-center px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors text-sm font-medium">
                          <Settings className="w-4 h-4 mr-2" />
                          Settings
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quick Stats */}
                <div className="lg:col-span-2">
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                      <div className="flex items-center space-x-4">
                        <div className="p-3 bg-blue-100 rounded-lg">
                          <BarChart3 className="w-6 h-6 text-blue-600" />
                        </div>
                        <div>
                          <div className="text-3xl font-bold text-gray-900">47</div>
                          <div className="text-sm text-gray-600">Projects Completed</div>
                          <div className="text-xs text-blue-600 mt-1">+5 this month</div>
                        </div>
                      </div>
                    </div>
                    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                      <div className="flex items-center space-x-4">
                        <div className="p-3 bg-green-100 rounded-lg">
                          <FileText className="w-6 h-6 text-green-600" />
                        </div>
                        <div>
                          <div className="text-3xl font-bold text-gray-900">89</div>
                          <div className="text-sm text-gray-600">Reports Generated</div>
                          <div className="text-xs text-green-600 mt-1">+12 this month</div>
                        </div>
                      </div>
                    </div>
                    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                      <div className="flex items-center space-x-4">
                        <div className="p-3 bg-purple-100 rounded-lg">
                          <Clock className="w-6 h-6 text-purple-600" />
                        </div>
                        <div>
                          <div className="text-3xl font-bold text-gray-900">156</div>
                          <div className="text-sm text-gray-600">Hours Saved</div>
                          <div className="text-xs text-purple-600 mt-1">vs traditional methods</div>
                        </div>
                      </div>
                    </div>
                    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                      <div className="flex items-center space-x-4">
                        <div className="p-3 bg-orange-100 rounded-lg">
                          <Award className="w-6 h-6 text-orange-600" />
                        </div>
                        <div>
                          <div className="text-3xl font-bold text-gray-900">18</div>
                          <div className="text-sm text-gray-600">Months Experience</div>
                          <div className="text-xs text-orange-600 mt-1">with Metis AI</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Detailed Information */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                {/* Contact & Personal Information */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <div className="flex items-center space-x-3">
                      <User className="w-5 h-5 text-blue-600" />
                      <h2 className="text-xl font-semibold text-gray-900">Personal Information</h2>
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="space-y-4">
                      <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                        <Mail className="w-5 h-5 text-gray-500" />
                        <div>
                          <div className="text-sm text-gray-600">Email</div>
                          <div className="font-medium text-gray-900">jisnu@metis-ai.com</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                        <Phone className="w-5 h-5 text-gray-500" />
                        <div>
                          <div className="text-sm text-gray-600">Phone</div>
                          <div className="font-medium text-gray-900">+91 98765 43210</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                        <MapPin className="w-5 h-5 text-gray-500" />
                        <div>
                          <div className="text-sm text-gray-600">Location</div>
                          <div className="font-medium text-gray-900">Mumbai, India</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                        <Calendar className="w-5 h-5 text-gray-500" />
                        <div>
                          <div className="text-sm text-gray-600">Member Since</div>
                          <div className="font-medium text-gray-900">March 2023</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Professional Information */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <div className="flex items-center space-x-3">
                      <Shield className="w-5 h-5 text-purple-600" />
                      <h2 className="text-xl font-semibold text-gray-900">Professional Details</h2>
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="space-y-4">
                      <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                        <Award className="w-5 h-5 text-gray-500" />
                        <div>
                          <div className="text-sm text-gray-600">Position</div>
                          <div className="font-medium text-gray-900">Senior LCA Analyst</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                        <Target className="w-5 h-5 text-gray-500" />
                        <div>
                          <div className="text-sm text-gray-600">Department</div>
                          <div className="font-medium text-gray-900">Sustainability</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                        <Shield className="w-5 h-5 text-gray-500" />
                        <div>
                          <div className="text-sm text-gray-600">Access Level</div>
                          <div className="font-medium text-gray-900">Premium</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                        <Activity className="w-5 h-5 text-gray-500" />
                        <div>
                          <div className="text-sm text-gray-600">User ID</div>
                          <div className="font-medium text-gray-900">#JIS2024001</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Account & Subscription Details */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-8">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-900">Account & Subscription</h2>
                  <p className="text-gray-600 text-sm mt-1">Your current plan and account status</p>
                </div>
                
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <Shield className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                      <div className="font-semibold text-gray-900">Enterprise Plan</div>
                      <div className="text-sm text-gray-600 mt-1">Full access to all features</div>
                      <div className="text-xs text-blue-600 mt-2">Active until Oct 2026</div>
                    </div>
                    <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
                      <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
                      <div className="font-semibold text-gray-900">Account Status</div>
                      <div className="text-sm text-gray-600 mt-1">Active & Verified</div>
                      <div className="text-xs text-green-600 mt-2">All systems operational</div>
                    </div>
                    <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-200">
                      <Activity className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                      <div className="font-semibold text-gray-900">Last Activity</div>
                      <div className="text-sm text-gray-600 mt-1">Today, 2:30 PM</div>
                      <div className="text-xs text-purple-600 mt-2">Steel Bolt LCA Analysis</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-900">Recent Activity</h2>
                  <p className="text-gray-600 text-sm mt-1">Your latest actions and achievements</p>
                </div>
                
                <div className="divide-y divide-gray-200">
                  <div className="p-6 flex items-center space-x-4">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">Completed Steel Bolt Manufacturing LCA</div>
                      <div className="text-sm text-gray-600">Analyzed 1000 bolts with 92.4% model accuracy</div>
                    </div>
                    <div className="text-sm text-gray-500">Today, 2:30 PM</div>
                  </div>
                  <div className="p-6 flex items-center space-x-4">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <FileText className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">Generated Comprehensive Report</div>
                      <div className="text-sm text-gray-600">PDF report with detailed impact analysis exported</div>
                    </div>
                    <div className="text-sm text-gray-500">Today, 1:45 PM</div>
                  </div>
                  <div className="p-6 flex items-center space-x-4">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <TrendingUp className="w-5 h-5 text-purple-600" />
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">Optimized Process Flow</div>
                      <div className="text-sm text-gray-600">Applied circular economy recommendations for 40% impact reduction</div>
                    </div>
                    <div className="text-sm text-gray-500">Yesterday, 4:20 PM</div>
                  </div>
                  <div className="p-6 flex items-center space-x-4">
                    <div className="p-2 bg-orange-100 rounded-lg">
                      <BarChart3 className="w-5 h-5 text-orange-600" />
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">Reviewed Aluminum Window Frame Analysis</div>
                      <div className="text-sm text-gray-600">Quality check completed, ready for client presentation</div>
                    </div>
                    <div className="text-sm text-gray-500">Yesterday, 11:15 AM</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : isModelPerformanceOpen ? (
          /* Model Performance Page - Full Screen */
          <div className="h-full overflow-y-auto bg-gray-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
              {/* Page Header */}
              <div className="mb-8">
                <div className="flex items-center space-x-3 mb-4">
                  <Brain className="w-8 h-8 text-purple-600" />
                  <h1 className="text-4xl font-thin text-gray-900 tracking-tight">Model Performance Dashboard</h1>
                </div>
                <p className="text-xl text-gray-600 font-light max-w-3xl leading-relaxed">
                  Advanced analytics and performance metrics for our AI-powered Life Cycle Assessment models.
                </p>
              </div>

              {/* Key Performance Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-green-100 rounded-lg">
                      <Target className="w-6 h-6 text-green-600" />
                    </div>
                    <div>
                      <div className="text-3xl font-bold text-gray-900">92.4%</div>
                      <div className="text-sm text-gray-600">Overall Accuracy</div>
                      <div className="text-xs text-green-600 mt-1">↑ 2.1% from last month</div>
                    </div>
                  </div>
                </div>
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-blue-100 rounded-lg">
                      <TrendingUp className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <div className="text-3xl font-bold text-gray-900">87.8%</div>
                      <div className="text-sm text-gray-600">Prediction Precision</div>
                      <div className="text-xs text-blue-600 mt-1">↑ 1.5% from last month</div>
                    </div>
                  </div>
                </div>
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-purple-100 rounded-lg">
                      <Zap className="w-6 h-6 text-purple-600" />
                    </div>
                    <div>
                      <div className="text-3xl font-bold text-gray-900">1.2s</div>
                      <div className="text-sm text-gray-600">Avg Response Time</div>
                      <div className="text-xs text-purple-600 mt-1">↓ 0.3s improvement</div>
                    </div>
                  </div>
                </div>
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-orange-100 rounded-lg">
                      <Activity className="w-6 h-6 text-orange-600" />
                    </div>
                    <div>
                      <div className="text-3xl font-bold text-gray-900">99.7%</div>
                      <div className="text-sm text-gray-600">Model Uptime</div>
                      <div className="text-xs text-orange-600 mt-1">24/7 availability</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Model Details and Training Information */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                {/* Model Architecture */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <div className="flex items-center space-x-3">
                      <Cpu className="w-5 h-5 text-blue-600" />
                      <h2 className="text-xl font-semibold text-gray-900">Model Architecture</h2>
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="space-y-4">
                      <div className="flex justify-between items-center py-2 border-b border-gray-100">
                        <span className="text-gray-600">Model Type</span>
                        <span className="font-medium text-gray-900">Transformer-based Neural Network</span>
                      </div>
                      <div className="flex justify-between items-center py-2 border-b border-gray-100">
                        <span className="text-gray-600">Parameters</span>
                        <span className="font-medium text-gray-900">2.1B parameters</span>
                      </div>
                      <div className="flex justify-between items-center py-2 border-b border-gray-100">
                        <span className="text-gray-600">Training Data</span>
                        <span className="font-medium text-gray-900">450K LCA datasets</span>
                      </div>
                      <div className="flex justify-between items-center py-2 border-b border-gray-100">
                        <span className="text-gray-600">Last Updated</span>
                        <span className="font-medium text-gray-900">September 25, 2025</span>
                      </div>
                      <div className="flex justify-between items-center py-2 border-b border-gray-100">
                        <span className="text-gray-600">Version</span>
                        <span className="font-medium text-gray-900">v3.2.1</span>
                      </div>
                      <div className="flex justify-between items-center py-2">
                        <span className="text-gray-600">Framework</span>
                        <span className="font-medium text-gray-900">PyTorch 2.1</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Training Metrics */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <div className="flex items-center space-x-3">
                      <BarChart3 className="w-5 h-5 text-green-600" />
                      <h2 className="text-xl font-semibold text-gray-900">Training Metrics</h2>
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="space-y-4">
                      <div className="flex justify-between items-center py-2 border-b border-gray-100">
                        <span className="text-gray-600">Training Accuracy</span>
                        <span className="font-medium text-green-600">94.7%</span>
                      </div>
                      <div className="flex justify-between items-center py-2 border-b border-gray-100">
                        <span className="text-gray-600">Validation Accuracy</span>
                        <span className="font-medium text-blue-600">92.4%</span>
                      </div>
                      <div className="flex justify-between items-center py-2 border-b border-gray-100">
                        <span className="text-gray-600">Loss Function</span>
                        <span className="font-medium text-gray-900">0.087 (MSE)</span>
                      </div>
                      <div className="flex justify-between items-center py-2 border-b border-gray-100">
                        <span className="text-gray-600">Training Epochs</span>
                        <span className="font-medium text-gray-900">150 epochs</span>
                      </div>
                      <div className="flex justify-between items-center py-2 border-b border-gray-100">
                        <span className="text-gray-600">Batch Size</span>
                        <span className="font-medium text-gray-900">64</span>
                      </div>
                      <div className="flex justify-between items-center py-2">
                        <span className="text-gray-600">Learning Rate</span>
                        <span className="font-medium text-gray-900">0.0001</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Model Performance by Category */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-8">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-900">Performance by Impact Category</h2>
                  <p className="text-gray-600 text-sm mt-1">Model accuracy across different environmental impact categories</p>
                </div>
                
                <div className="p-6">
                  <div className="space-y-4">
                    {/* Climate Change */}
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                        <div>
                          <h4 className="font-medium text-gray-900">Climate Change (CO₂-eq)</h4>
                          <p className="text-sm text-gray-600">Carbon footprint predictions</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-green-600">95.2%</div>
                        <div className="text-xs text-gray-500">Accuracy</div>
                      </div>
                    </div>

                    {/* Acidification */}
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                        <div>
                          <h4 className="font-medium text-gray-900">Acidification (SO₂-eq)</h4>
                          <p className="text-sm text-gray-600">Acid rain potential assessment</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-green-600">91.8%</div>
                        <div className="text-xs text-gray-500">Accuracy</div>
                      </div>
                    </div>

                    {/* Eutrophication */}
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                        <div>
                          <h4 className="font-medium text-gray-900">Eutrophication (PO₄³⁻-eq)</h4>
                          <p className="text-sm text-gray-600">Nutrient enrichment impact</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-green-600">89.4%</div>
                        <div className="text-xs text-gray-500">Accuracy</div>
                      </div>
                    </div>

                    {/* Human Toxicity */}
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                        <div>
                          <h4 className="font-medium text-gray-900">Human Toxicity (CTUh)</h4>
                          <p className="text-sm text-gray-600">Human health impact assessment</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-blue-600">88.7%</div>
                        <div className="text-xs text-gray-500">Accuracy</div>
                      </div>
                    </div>

                    {/* Resource Depletion */}
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                        <div>
                          <h4 className="font-medium text-gray-900">Fossil Fuel Depletion</h4>
                          <p className="text-sm text-gray-600">Resource scarcity impact</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-green-600">93.1%</div>
                        <div className="text-xs text-gray-500">Accuracy</div>
                      </div>
                    </div>

                    {/* Water Depletion */}
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-3 h-3 bg-cyan-500 rounded-full"></div>
                        <div>
                          <h4 className="font-medium text-gray-900">Water Depletion</h4>
                          <p className="text-sm text-gray-600">Freshwater scarcity impact</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-blue-600">86.9%</div>
                        <div className="text-xs text-gray-500">Accuracy</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Model Status and Health */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Current Status */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <div className="flex items-center space-x-3">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <h2 className="text-xl font-semibold text-gray-900">Model Status</h2>
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="space-y-4">
                      <div className="flex items-center space-x-3">
                        <CheckCircle className="w-5 h-5 text-green-500" />
                        <div>
                          <div className="font-medium text-gray-900">Operational</div>
                          <div className="text-sm text-gray-600">All systems running normally</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <CheckCircle className="w-5 h-5 text-green-500" />
                        <div>
                          <div className="font-medium text-gray-900">Auto-scaling Active</div>
                          <div className="text-sm text-gray-600">Dynamic resource allocation enabled</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <CheckCircle className="w-5 h-5 text-green-500" />
                        <div>
                          <div className="font-medium text-gray-900">Data Pipeline Healthy</div>
                          <div className="text-sm text-gray-600">Real-time data processing active</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <AlertTriangle className="w-5 h-5 text-yellow-500" />
                        <div>
                          <div className="font-medium text-gray-900">Minor Optimization Pending</div>
                          <div className="text-sm text-gray-600">Scheduled maintenance on Oct 1, 2025</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recent Improvements */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <div className="flex items-center space-x-3">
                      <TrendingUp className="w-5 h-5 text-blue-600" />
                      <h2 className="text-xl font-semibold text-gray-900">Recent Improvements</h2>
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="space-y-4">
                      <div className="border-l-4 border-green-500 pl-4">
                        <div className="font-medium text-gray-900">Enhanced Training Dataset</div>
                        <div className="text-sm text-gray-600 mt-1">Added 50K new LCA records from recent studies</div>
                        <div className="text-xs text-green-600 mt-1">+2.1% accuracy improvement</div>
                      </div>
                      <div className="border-l-4 border-blue-500 pl-4">
                        <div className="font-medium text-gray-900">Optimized Neural Architecture</div>
                        <div className="text-sm text-gray-600 mt-1">Improved attention mechanisms for better predictions</div>
                        <div className="text-xs text-blue-600 mt-1">+1.5% precision improvement</div>
                      </div>
                      <div className="border-l-4 border-purple-500 pl-4">
                        <div className="font-medium text-gray-900">Faster Inference Engine</div>
                        <div className="text-sm text-gray-600 mt-1">Upgraded to ONNX Runtime for better performance</div>
                        <div className="text-xs text-purple-600 mt-1">-0.3s response time improvement</div>
                      </div>
                      <div className="border-l-4 border-orange-500 pl-4">
                        <div className="font-medium text-gray-900">Advanced Error Handling</div>
                        <div className="text-sm text-gray-600 mt-1">Better handling of edge cases and data quality issues</div>
                        <div className="text-xs text-orange-600 mt-1">+0.2% uptime improvement</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : isHistoryOpen ? (
          /* History Page - Full Screen */
          <div className="h-full overflow-y-auto bg-gray-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
              {/* Page Header */}
              <div className="mb-8">
                <div className="flex items-center space-x-3 mb-4">
                  <History className="w-8 h-8 text-blue-600" />
                  <h1 className="text-4xl font-thin text-gray-900 tracking-tight">LCA Analysis History</h1>
                </div>
                <p className="text-xl text-gray-600 font-light max-w-3xl leading-relaxed">
                  Complete overview of your Life Cycle Assessment analyses, reports, and environmental impact studies.
                </p>
              </div>

              {/* Summary Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-blue-100 rounded-lg">
                      <BarChart3 className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <div className="text-3xl font-bold text-gray-900">47</div>
                      <div className="text-sm text-gray-600">Total Analyses</div>
                    </div>
                  </div>
                </div>
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-green-100 rounded-lg">
                      <FileText className="w-6 h-6 text-green-600" />
                    </div>
                    <div>
                      <div className="text-3xl font-bold text-gray-900">89</div>
                      <div className="text-sm text-gray-600">Reports Generated</div>
                    </div>
                  </div>
                </div>
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-purple-100 rounded-lg">
                      <Clock className="w-6 h-6 text-purple-600" />
                    </div>
                    <div>
                      <div className="text-3xl font-bold text-gray-900">156</div>
                      <div className="text-sm text-gray-600">Hours Saved</div>
                    </div>
                  </div>
                </div>
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-orange-100 rounded-lg">
                      <Calendar className="w-6 h-6 text-orange-600" />
                    </div>
                    <div>
                      <div className="text-3xl font-bold text-gray-900">18</div>
                      <div className="text-sm text-gray-600">Months Active</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Analyses */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-900">Recent LCA Analyses</h2>
                  <p className="text-gray-600 text-sm mt-1">Your latest environmental impact assessments and studies</p>
                </div>
                
                <div className="divide-y divide-gray-200">
                  {/* Analysis 1 */}
                  <div className="p-6 hover:bg-gray-50 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-3">
                          <h3 className="text-lg font-semibold text-gray-900">Steel Bolt Manufacturing LCA</h3>
                          <span className="px-3 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">Completed</span>
                        </div>
                        <p className="text-gray-600 mb-4 leading-relaxed">
                          Comprehensive cradle-to-gate analysis of M8 x 50mm steel bolt production process. 
                          Functional unit: 1000 bolts. Impact assessment using ReCiPe 2016 methodology with focus on 
                          climate change, acidification, and resource depletion impacts.
                        </p>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div className="flex items-center space-x-2 text-gray-500">
                            <Calendar className="w-4 h-4" />
                            <span>Sep 28, 2025</span>
                          </div>
                          <div className="flex items-center space-x-2 text-gray-500">
                            <Clock className="w-4 h-4" />
                            <span>2.5 hours</span>
                          </div>
                          <div className="flex items-center space-x-2 text-gray-500">
                            <BarChart3 className="w-4 h-4" />
                            <span>12.45 kg CO₂-eq</span>
                          </div>
                          <div className="flex items-center space-x-2 text-blue-600">
                            <FileText className="w-4 h-4" />
                            <span>Report Available</span>
                          </div>
                        </div>
                      </div>
                      <div className="ml-6 flex space-x-2">
                        <button className="px-4 py-2 bg-blue-50 text-blue-700 text-sm font-medium rounded-lg hover:bg-blue-100 transition-colors">
                          View Report
                        </button>
                        <button className="px-4 py-2 bg-gray-50 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-100 transition-colors">
                          Export Data
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Analysis 2 */}
                  <div className="p-6 hover:bg-gray-50 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-3">
                          <h3 className="text-lg font-semibold text-gray-900">Aluminum Window Frame LCA</h3>
                          <span className="px-3 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">In Progress</span>
                        </div>
                        <p className="text-gray-600 mb-4 leading-relaxed">
                          Life cycle assessment of extruded aluminum window frames for residential construction. 
                          Focus on material extraction, extrusion, surface treatment processes, and end-of-life recycling potential.
                        </p>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div className="flex items-center space-x-2 text-gray-500">
                            <Calendar className="w-4 h-4" />
                            <span>Started Sep 26, 2025</span>
                          </div>
                          <div className="flex items-center space-x-2 text-gray-500">
                            <Clock className="w-4 h-4" />
                            <span>4.2 hours</span>
                          </div>
                          <div className="flex items-center space-x-2 text-gray-500">
                            <BarChart3 className="w-4 h-4" />
                            <span>Progress: 75%</span>
                          </div>
                          <div className="flex items-center space-x-2 text-orange-600">
                            <Clock className="w-4 h-4" />
                            <span>Est. 1.5h remaining</span>
                          </div>
                        </div>
                      </div>
                      <div className="ml-6 flex space-x-2">
                        <button className="px-4 py-2 bg-green-50 text-green-700 text-sm font-medium rounded-lg hover:bg-green-100 transition-colors">
                          Continue Analysis
                        </button>
                        <button className="px-4 py-2 bg-gray-50 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-100 transition-colors">
                          Save Draft
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Analysis 3 */}
                  <div className="p-6 hover:bg-gray-50 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-3">
                          <h3 className="text-lg font-semibold text-gray-900">Solar Panel Assembly LCA</h3>
                          <span className="px-3 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">Completed</span>
                        </div>
                        <p className="text-gray-600 mb-4 leading-relaxed">
                          Environmental impact assessment of photovoltaic solar panel manufacturing including 
                          silicon purification, cell production, module assembly processes, and packaging for distribution.
                        </p>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div className="flex items-center space-x-2 text-gray-500">
                            <Calendar className="w-4 h-4" />
                            <span>Sep 24, 2025</span>
                          </div>
                          <div className="flex items-center space-x-2 text-gray-500">
                            <Clock className="w-4 h-4" />
                            <span>6.8 hours</span>
                          </div>
                          <div className="flex items-center space-x-2 text-gray-500">
                            <BarChart3 className="w-4 h-4" />
                            <span>89.3 kg CO₂-eq</span>
                          </div>
                          <div className="flex items-center space-x-2 text-blue-600">
                            <FileText className="w-4 h-4" />
                            <span>Report Available</span>
                          </div>
                        </div>
                      </div>
                      <div className="ml-6 flex space-x-2">
                        <button className="px-4 py-2 bg-blue-50 text-blue-700 text-sm font-medium rounded-lg hover:bg-blue-100 transition-colors">
                          View Report
                        </button>
                        <button className="px-4 py-2 bg-gray-50 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-100 transition-colors">
                          Compare Analysis
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Analysis 4 */}
                  <div className="p-6 hover:bg-gray-50 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-3">
                          <h3 className="text-lg font-semibold text-gray-900">Concrete Block Production LCA</h3>
                          <span className="px-3 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">Completed</span>
                        </div>
                        <p className="text-gray-600 mb-4 leading-relaxed">
                          Cradle-to-gate LCA of standard concrete masonry units (CMU) including cement production, 
                          aggregate extraction, mixing, molding, curing processes, and transportation to construction sites.
                        </p>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div className="flex items-center space-x-2 text-gray-500">
                            <Calendar className="w-4 h-4" />
                            <span>Sep 22, 2025</span>
                          </div>
                          <div className="flex items-center space-x-2 text-gray-500">
                            <Clock className="w-4 h-4" />
                            <span>3.1 hours</span>
                          </div>
                          <div className="flex items-center space-x-2 text-gray-500">
                            <BarChart3 className="w-4 h-4" />
                            <span>245.7 kg CO₂-eq</span>
                          </div>
                          <div className="flex items-center space-x-2 text-blue-600">
                            <FileText className="w-4 h-4" />
                            <span>Report Available</span>
                          </div>
                        </div>
                      </div>
                      <div className="ml-6 flex space-x-2">
                        <button className="px-4 py-2 bg-blue-50 text-blue-700 text-sm font-medium rounded-lg hover:bg-blue-100 transition-colors">
                          View Report
                        </button>
                        <button className="px-4 py-2 bg-gray-50 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-100 transition-colors">
                          Download PDF
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Analysis 5 */}
                  <div className="p-6 hover:bg-gray-50 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-3">
                          <h3 className="text-lg font-semibold text-gray-900">Plastic Bottle Manufacturing LCA</h3>
                          <span className="px-3 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded-full">Under Review</span>
                        </div>
                        <p className="text-gray-600 mb-4 leading-relaxed">
                          Environmental assessment of PET plastic bottle production from resin polymerization 
                          through bottle forming, including cap and label manufacturing processes and packaging materials.
                        </p>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div className="flex items-center space-x-2 text-gray-500">
                            <Calendar className="w-4 h-4" />
                            <span>Sep 20, 2025</span>
                          </div>
                          <div className="flex items-center space-x-2 text-gray-500">
                            <Clock className="w-4 h-4" />
                            <span>1.9 hours</span>
                          </div>
                          <div className="flex items-center space-x-2 text-gray-500">
                            <BarChart3 className="w-4 h-4" />
                            <span>0.165 kg CO₂-eq</span>
                          </div>
                          <div className="flex items-center space-x-2 text-yellow-600">
                            <Clock className="w-4 h-4" />
                            <span>Pending Review</span>
                          </div>
                        </div>
                      </div>
                      <div className="ml-6 flex space-x-2">
                        <button className="px-4 py-2 bg-orange-50 text-orange-700 text-sm font-medium rounded-lg hover:bg-orange-100 transition-colors">
                          Review Analysis
                        </button>
                        <button className="px-4 py-2 bg-gray-50 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-100 transition-colors">
                          Request Changes
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
                  <div className="flex justify-between items-center">
                    <div className="text-sm text-gray-500">
                      Showing 5 of 47 analyses • Last updated: Today at 2:30 PM
                    </div>
                    <div className="flex space-x-3">
                      <button className="px-4 py-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-lg transition-colors text-sm font-medium">
                        Export All Data
                      </button>
                      <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm font-medium">
                        View All Analyses
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Demo Content */
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 h-full overflow-y-auto">
            <div className="text-center">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-thin text-gray-900 mb-6 tracking-tight">
                Demo Page
              </h1>
              <p className="text-xl text-gray-600 font-light max-w-3xl mx-auto leading-relaxed mb-8">
                Click the Database button above to load and explore .zolca files with a VSCode-like interface.
              </p>
              
              {error && (
                <div className="max-w-2xl mx-auto mb-8 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-700">{error}</p>
                </div>
              )}

              {loading && (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  <span className="ml-3 text-gray-600">Loading database...</span>
                </div>
              )}

              <div className="bg-gray-50 rounded-xl p-8 max-w-2xl mx-auto">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Features</h3>
                <ul className="text-left space-y-2 text-gray-700">
                  <li>• Upload .zolca files from your computer</li>
                  <li>• Browse and select files from Downloads folder (if supported)</li>
                  <li>• VSCode-like file explorer with search functionality</li>
                  <li>• JSON content viewer with syntax highlighting</li>
                  <li>• Database overview with statistics</li>
                  <li>• Copy content to clipboard</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* File Selection Modal */}
      <FileSelectionModal
        isOpen={isFileSelectionOpen}
        onClose={() => setIsFileSelectionOpen(false)}
        onFileSelect={handleFileSelect}
      />




    </div>
  )
}
