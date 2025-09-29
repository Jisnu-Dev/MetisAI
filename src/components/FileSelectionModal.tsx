'use client'

import React, { useState, useCallback } from 'react'
import { Upload, File, Folder, HardDrive, Download, AlertCircle, CheckCircle } from 'lucide-react'
import { FileAccessUtils, OpenLCAParser } from '../utils/openLCAParser'
import { OpenLCAFile } from '../types/openLCA'

interface FileSelectionModalProps {
  isOpen: boolean
  onClose: () => void
  onFileSelect: (file: OpenLCAFile) => void
}

export default function FileSelectionModal({ isOpen, onClose, onFileSelect }: FileSelectionModalProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedMethod, setSelectedMethod] = useState<'upload' | 'downloads' | null>(null)
  const [availableFiles, setAvailableFiles] = useState<File[]>([])

  const handleDrop = useCallback(async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const files = Array.from(e.dataTransfer.files)
      const zolcaFiles = files.filter(file => OpenLCAParser.isZolcaFile(file))
      
      if (zolcaFiles.length === 0) {
        setError('Please drop a valid .zolca file')
        return
      }

      const file = zolcaFiles[0]
      const openLCAFile: OpenLCAFile = {
        name: file.name,
        content: file,
        size: file.size,
        lastModified: new Date(file.lastModified),
        type: file.type || 'application/zip'
      }

      onFileSelect(openLCAFile)
    } catch (err) {
      setError('Failed to process the dropped file: ' + (err as Error).message)
    } finally {
      setLoading(false)
    }
  }, [onFileSelect])

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
  }, [])

  const handleFileUpload = async () => {
    setLoading(true)
    setError(null)

    try {
      const file = await FileAccessUtils.selectFile()
      if (file && OpenLCAParser.isZolcaFile(file)) {
        const openLCAFile: OpenLCAFile = {
          name: file.name,
          content: file,
          size: file.size,
          lastModified: new Date(file.lastModified),
          type: file.type || 'application/zip'
        }
        onFileSelect(openLCAFile)
      } else if (file) {
        setError('Please select a valid .zolca file')
      }
    } catch (err) {
      setError('Failed to select file: ' + (err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleDownloadsAccess = async () => {
    setLoading(true)
    setError(null)

    try {
      const files = await FileAccessUtils.getDownloadsFiles()
      if (files.length === 0) {
        setError('No .zolca files found in the selected directory, or access was denied')
      } else {
        setAvailableFiles(files)
        setSelectedMethod('downloads')
      }
    } catch (err) {
      setError('Failed to access downloads folder: ' + (err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleFileFromDownloads = async (file: File) => {
    setLoading(true)
    setError(null)

    try {
      const openLCAFile: OpenLCAFile = {
        name: file.name,
        content: file,
        size: file.size,
        lastModified: new Date(file.lastModified),
        type: file.type || 'application/zip'
      }
      onFileSelect(openLCAFile)
    } catch (err) {
      setError('Failed to load file: ' + (err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl mx-4 max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <File className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Select Database File</h2>
                <p className="text-sm text-gray-500">Choose a .zolca file to open</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center transition-colors"
            >
              <span className="text-gray-400 text-xl">×</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {selectedMethod === 'downloads' && availableFiles.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-gray-900">Available Files</h3>
                <button
                  onClick={() => {
                    setSelectedMethod(null)
                    setAvailableFiles([])
                  }}
                  className="text-sm text-blue-600 hover:text-blue-700"
                >
                  Back to selection
                </button>
              </div>
              <div className="max-h-64 overflow-y-auto space-y-2">
                {availableFiles.map((file, index) => (
                  <div
                    key={index}
                    onClick={() => handleFileFromDownloads(file)}
                    className="p-3 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center space-x-3">
                      <File className="w-4 h-4 text-gray-500" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">{file.name}</p>
                        <p className="text-xs text-gray-500">
                          {OpenLCAParser.formatFileSize(file.size)} • {new Date(file.lastModified).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Drag and Drop Area */}
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-blue-400 transition-colors"
              >
                <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Drag and drop your .zolca file here
                </h3>
                <p className="text-gray-500 mb-4">or choose from the options below</p>
              </div>

              {/* Selection Methods */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Upload from Computer */}
                <button
                  onClick={handleFileUpload}
                  disabled={loading}
                  className="p-6 border border-gray-200 rounded-xl hover:border-blue-300 hover:bg-blue-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Upload className="w-8 h-8 text-blue-600 mx-auto mb-3" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Upload File</h3>
                  <p className="text-sm text-gray-500">
                    Browse and select a .zolca file from your computer
                  </p>
                </button>

                {/* Access Downloads Folder */}
                <button
                  onClick={handleDownloadsAccess}
                  disabled={loading}
                  className="p-6 border border-gray-200 rounded-xl hover:border-blue-300 hover:bg-blue-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Download className="w-8 h-8 text-green-600 mx-auto mb-3" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Downloads Folder</h3>
                  <p className="text-sm text-gray-500">
                    Select from .zolca files in your downloads folder
                  </p>
                </button>
              </div>

              {/* File Format Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-1">Supported Format</h4>
                    <p className="text-sm text-gray-600">
                      OpenLCA database files (.zolca) containing life cycle assessment data, 
                      processes, flows, and impact methods.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {loading && (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600">Processing file...</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}