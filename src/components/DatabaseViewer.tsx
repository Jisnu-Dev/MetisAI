'use client'

import React, { useState, useMemo } from 'react'
import {
  ChevronRight,
  ChevronDown,
  File,
  Folder,
  FolderOpen,
  Search,
  X,
  Copy,
  Database,
  Plus,
  Trash2,
  Edit3,
  MoreVertical,
  FolderPlus,
  FilePlus,
  Save,
  MapPin,
  Loader2,
  ArrowRight,
  Factory,
  Zap,
  Droplets,
  Wind,
  Recycle,
  Brain,
  Sparkles,
  BarChart3,
  PieChart,
  TrendingUp,
  Leaf,
  AlertTriangle,
  CheckCircle,
  Battery,
  Truck,
  Award
} from 'lucide-react'
import ReactFlow, { 
  Node, 
  Edge, 
  Controls, 
  Background, 
  useNodesState, 
  useEdgesState,
  ConnectionMode,
  BackgroundVariant,
  MarkerType,
  Handle,
  Position
} from 'reactflow'
import 'reactflow/dist/style.css'
import { FileTreeNode, ZolcaDatabase, OpenLCAFile } from '../types/openLCA'

interface DatabaseViewerProps {
  file: OpenLCAFile
  database: Partial<ZolcaDatabase>
  fileTree: FileTreeNode[]
  onClose: () => void
  inline?: boolean
}

export default function DatabaseViewer({ file, database, fileTree, onClose, inline = false }: DatabaseViewerProps) {
  const [selectedFile, setSelectedFile] = useState<FileTreeNode | null>(null)
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set([
    'Flows', 'Elementary flows', 'Emission to air', 'high population density'
  ]))
  const [searchTerm, setSearchTerm] = useState('')
  const [activeTab, setActiveTab] = useState<'explorer' | 'overview'>('explorer')
  const [editableFileTree, setEditableFileTree] = useState<FileTreeNode[]>(fileTree)
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, node: FileTreeNode } | null>(null)
  const [editingNode, setEditingNode] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [showAddModal, setShowAddModal] = useState<{ type: 'folder' | 'file', parentPath: string, category?: string } | null>(null)
  const [newItemName, setNewItemName] = useState('')
  const [processForm, setProcessForm] = useState({
    processName: '',
    flowName: '',
    referenceFlowProperty: 'Mass'
  })
  const [processDetails, setProcessDetails] = useState({
    // General Information
    name: '',
    description: '',
    version: '',
    uuid: '',
    lastChange: '',
    // Time
    startDate: '',
    endDate: '',
    timeDescription: '',
    // Geographic
    location: '',
    geoDescription: '',
    // Technology
    technologyDescription: '',
    // Data Quality
    processSchema: '',
    dataQualityEntry: '',
    flowSchema: '',
    socialSchema: ''
  })
  const [isEditingProcess, setIsEditingProcess] = useState(false)
  const [locationSearch, setLocationSearch] = useState('')
  const [locationResults, setLocationResults] = useState<any[]>([])
  const [showLocationDropdown, setShowLocationDropdown] = useState(false)
  const [isLoadingLocations, setIsLoadingLocations] = useState(false)
  const [activeProcessTab, setActiveProcessTab] = useState<'general' | 'inputs-outputs' | 'impact-report' | 'lcia-analysis' | 'report-export' | 'process-flow'>('general')
  const [processInputs, setProcessInputs] = useState<Array<{
    id: string
    name: string
    category: string
    amount: number
    unit: string
    description?: string
  }>>([])
  const [processOutputs, setProcessOutputs] = useState<Array<{
    id: string
    name: string
    category: string
    amount: number
    unit: string
    type: 'product' | 'emission' | 'waste'
    description?: string
  }>>([])

  // Define upstream processes for each manufacturing step
  const upstreamProcesses: Record<string, Array<{
    name: string
    category: string
    amount: number
    unit: string
    stage: string
    description: string
  }>> = {
    'Steel rod': [
      { name: 'Iron ore mining', category: 'Material', amount: 8.5, unit: 'kg', stage: 'Raw Material Extraction', description: 'Iron ore extraction from mines' },
      { name: 'Coal coking', category: 'Energy', amount: 2.1, unit: 'kg', stage: 'Fuel Preparation', description: 'Coal conversion to coke for steel making' },
      { name: 'Steel smelting', category: 'Energy', amount: 45.2, unit: 'kWh', stage: 'Primary Production', description: 'Blast furnace steel production' },
      { name: 'Steel rolling', category: 'Energy', amount: 12.8, unit: 'kWh', stage: 'Secondary Processing', description: 'Hot rolling steel into rods' }
    ],
    'Truck transport': [
      { name: 'Diesel fuel', category: 'Energy', amount: 4.2, unit: 'L', stage: 'Fuel Supply', description: 'Diesel fuel for transportation' },
      { name: 'Truck manufacturing', category: 'Material', amount: 0.02, unit: 'truck-years', stage: 'Vehicle Production', description: 'Truck production and maintenance' },
      { name: 'Road infrastructure', category: 'Material', amount: 0.001, unit: 'km-years', stage: 'Infrastructure', description: 'Road construction and maintenance' }
    ],
    'Natural gas': [
      { name: 'Gas extraction', category: 'Energy', amount: 9.8, unit: 'm³', stage: 'Resource Extraction', description: 'Natural gas extraction from wells' },
      { name: 'Gas processing', category: 'Energy', amount: 2.1, unit: 'kWh', stage: 'Processing', description: 'Natural gas purification and processing' },
      { name: 'Pipeline transport', category: 'Energy', amount: 0.8, unit: 'kWh', stage: 'Transportation', description: 'Gas pipeline transportation' }
    ],
    'Electricity': [
      { name: 'Coal power', category: 'Energy', amount: 8.2, unit: 'kWh', stage: 'Power Generation', description: 'Coal-fired power generation' },
      { name: 'Natural gas power', category: 'Energy', amount: 4.8, unit: 'kWh', stage: 'Power Generation', description: 'Natural gas power generation' },
      { name: 'Renewable energy', category: 'Energy', amount: 2.5, unit: 'kWh', stage: 'Power Generation', description: 'Wind and solar power generation' },
      { name: 'Power transmission', category: 'Energy', amount: 0.3, unit: 'kWh', stage: 'Distribution', description: 'Electrical grid transmission losses' }
    ],
    'Cutting oil': [
      { name: 'Crude oil extraction', category: 'Material', amount: 3.5, unit: 'L', stage: 'Resource Extraction', description: 'Crude oil extraction' },
      { name: 'Oil refining', category: 'Energy', amount: 8.4, unit: 'kWh', stage: 'Processing', description: 'Crude oil refining to base oil' },
      { name: 'Additive manufacturing', category: 'Chemical', amount: 0.3, unit: 'kg', stage: 'Chemical Processing', description: 'Cutting oil additive production' }
    ],
    'Threading tools': [
      { name: 'Tool steel production', category: 'Material', amount: 2.8, unit: 'kg', stage: 'Material Production', description: 'High-speed steel production' },
      { name: 'Tool manufacturing', category: 'Energy', amount: 18.5, unit: 'kWh', stage: 'Manufacturing', description: 'Threading tool machining and heat treatment' },
      { name: 'Tool coating', category: 'Chemical', amount: 0.1, unit: 'kg', stage: 'Surface Treatment', description: 'Carbide coating application' }
    ]
  }

  // Define detailed information for each node
  const nodeInformation: Record<string, Array<{
    type: 'technical' | 'environmental' | 'economic' | 'quality' | 'source' | 'output'
    title: string
    value: string
    description: string
    icon: string
  }>> = {
    'Steel rod': [
      { type: 'technical', title: 'Material Grade', value: 'AISI 1045', description: 'Medium carbon steel with good strength', icon: 'Factory' },
      { type: 'technical', title: 'Tensile Strength', value: '570-700 MPa', description: 'Ultimate tensile strength range', icon: 'Battery' },
      { type: 'environmental', title: 'Carbon Footprint', value: '2.1 kg CO₂/kg', description: 'Embodied carbon per kg of steel', icon: 'Leaf' },
      { type: 'economic', title: 'Unit Cost', value: '$0.85/kg', description: 'Current market price per kilogram', icon: 'TrendingUp' },
      { type: 'source', title: 'Primary Supplier', value: 'ArcelorMittal', description: 'Main steel supplier with ISO certification', icon: 'Truck' },
      { type: 'quality', title: 'Quality Grade', value: 'ISO 9001', description: 'Certified quality management standard', icon: 'Award' }
    ],
    'Truck transport': [
      { type: 'technical', title: 'Vehicle Type', value: 'Class 8 Truck', description: 'Heavy-duty freight transport vehicle', icon: 'Truck' },
      { type: 'technical', title: 'Load Capacity', value: '25 tonnes', description: 'Maximum payload capacity', icon: 'Battery' },
      { type: 'environmental', title: 'Fuel Efficiency', value: '7.5 L/100km', description: 'Average fuel consumption rate', icon: 'Droplets' },
      { type: 'environmental', title: 'Emissions', value: '0.82 kg CO₂/km', description: 'Direct transportation emissions', icon: 'Wind' },
      { type: 'economic', title: 'Transport Cost', value: '$1.25/km', description: 'Total cost per kilometer including fuel', icon: 'TrendingUp' },
      { type: 'source', title: 'Logistics Partner', value: 'DHL Freight', description: 'Primary transportation service provider', icon: 'MapPin' }
    ],
    'Natural gas': [
      { type: 'technical', title: 'Gas Composition', value: '95% Methane', description: 'Primary component for energy generation', icon: 'Wind' },
      { type: 'technical', title: 'Energy Content', value: '38 MJ/m³', description: 'Lower heating value per cubic meter', icon: 'Zap' },
      { type: 'environmental', title: 'Emission Factor', value: '2.0 kg CO₂/m³', description: 'Direct combustion emissions', icon: 'Leaf' },
      { type: 'economic', title: 'Unit Price', value: '$0.45/m³', description: 'Industrial natural gas pricing', icon: 'TrendingUp' },
      { type: 'source', title: 'Gas Supplier', value: 'Shell Energy', description: 'Natural gas utility supplier', icon: 'Factory' },
      { type: 'quality', title: 'Purity Level', value: '99.8%', description: 'Commercial grade natural gas purity', icon: 'CheckCircle' }
    ],
    'Electricity': [
      { type: 'technical', title: 'Voltage Level', value: '400V 3-phase', description: 'Industrial electrical supply specification', icon: 'Zap' },
      { type: 'technical', title: 'Power Rating', value: '50 kW peak', description: 'Maximum electrical power demand', icon: 'Battery' },
      { type: 'environmental', title: 'Grid Mix Factor', value: '0.45 kg CO₂/kWh', description: 'Regional electricity carbon intensity', icon: 'Leaf' },
      { type: 'environmental', title: 'Renewable %', value: '35%', description: 'Percentage from renewable sources', icon: 'Wind' },
      { type: 'economic', title: 'Electricity Rate', value: '$0.12/kWh', description: 'Industrial electricity tariff', icon: 'TrendingUp' },
      { type: 'source', title: 'Utility Provider', value: 'National Grid', description: 'Primary electrical utility company', icon: 'Zap' }
    ],
    'Cutting oil': [
      { type: 'technical', title: 'Oil Type', value: 'Synthetic', description: 'Water-soluble metalworking fluid', icon: 'Droplets' },
      { type: 'technical', title: 'Viscosity', value: '32 cSt @ 40°C', description: 'Kinematic viscosity specification', icon: 'Wind' },
      { type: 'environmental', title: 'Biodegradability', value: '85%', description: 'Percentage biodegradable in 28 days', icon: 'Leaf' },
      { type: 'quality', title: 'Performance', value: 'High-speed cutting', description: 'Optimized for machining operations', icon: 'Sparkles' },
      { type: 'economic', title: 'Unit Cost', value: '$4.50/L', description: 'Premium cutting fluid pricing', icon: 'TrendingUp' },
      { type: 'source', title: 'Supplier', value: 'Castrol Industrial', description: 'Specialized metalworking fluid supplier', icon: 'Factory' }
    ],
    'Threading tools': [
      { type: 'technical', title: 'Tool Material', value: 'HSS-Co8', description: 'High-speed steel with 8% cobalt', icon: 'Factory' },
      { type: 'technical', title: 'Thread Pitch', value: 'M8 x 1.25', description: 'Standard metric thread specification', icon: 'Battery' },
      { type: 'quality', title: 'Tool Life', value: '500 parts', description: 'Expected tool life before replacement', icon: 'Award' },
      { type: 'quality', title: 'Precision', value: '±0.05mm', description: 'Threading accuracy tolerance', icon: 'CheckCircle' },
      { type: 'economic', title: 'Tool Cost', value: '$25/piece', description: 'Individual threading tool price', icon: 'TrendingUp' },
      { type: 'source', title: 'Tool Supplier', value: 'Sandvik Coromant', description: 'Premium cutting tool manufacturer', icon: 'Factory' }
    ]
  }

  // Custom Information Node Component
  const InfoNode = ({ data }: { data: any }) => {
    const getInfoIcon = (icon: string) => {
      switch (icon) {
        case 'Factory': return <Factory className="w-3 h-3" />
        case 'Zap': return <Zap className="w-3 h-3" />
        case 'Truck': return <Truck className="w-3 h-3" />
        case 'Droplets': return <Droplets className="w-3 h-3" />
        case 'Wind': return <Wind className="w-3 h-3" />
        case 'Award': return <Award className="w-3 h-3" />
        case 'Battery': return <Battery className="w-3 h-3" />
        case 'Leaf': return <Leaf className="w-3 h-3" />
        case 'TrendingUp': return <TrendingUp className="w-3 h-3" />
        case 'CheckCircle': return <CheckCircle className="w-3 h-3" />
        case 'MapPin': return <MapPin className="w-3 h-3" />
        case 'Sparkles': return <Sparkles className="w-3 h-3" />
        default: return <Factory className="w-3 h-3" />
      }
    }

    const getTypeColor = (type: string) => {
      switch (type) {
        case 'technical': return { 
          bg: 'from-blue-50 to-blue-100', 
          border: 'border-blue-300', 
          icon: 'text-blue-600',
          badge: 'bg-blue-500'
        }
        case 'environmental': return { 
          bg: 'from-green-50 to-green-100', 
          border: 'border-green-300', 
          icon: 'text-green-600',
          badge: 'bg-green-500'
        }
        case 'economic': return { 
          bg: 'from-yellow-50 to-yellow-100', 
          border: 'border-yellow-300', 
          icon: 'text-yellow-600',
          badge: 'bg-yellow-500'
        }
        case 'quality': return { 
          bg: 'from-purple-50 to-purple-100', 
          border: 'border-purple-300', 
          icon: 'text-purple-600',
          badge: 'bg-purple-500'
        }
        case 'source': return { 
          bg: 'from-indigo-50 to-indigo-100', 
          border: 'border-indigo-300', 
          icon: 'text-indigo-600',
          badge: 'bg-indigo-500'
        }
        case 'output': return { 
          bg: 'from-pink-50 to-pink-100', 
          border: 'border-pink-300', 
          icon: 'text-pink-600',
          badge: 'bg-pink-500'
        }
        default: return { 
          bg: 'from-gray-50 to-gray-100', 
          border: 'border-gray-300', 
          icon: 'text-gray-600',
          badge: 'bg-gray-500'
        }
      }
    }

    const colors = getTypeColor(data.type || 'technical')
    
    return (
      <div className={`
        relative bg-gradient-to-br ${colors.bg} ${colors.border} border rounded-lg 
        shadow-md hover:shadow-lg transition-all duration-200 min-w-[140px] max-w-[180px]
        opacity-90
      `}>
        {/* Input Handle for connections */}
        <Handle
          type="target"
          position={Position.Left}
          id="input"
          className="w-2 h-2 bg-white border border-gray-400"
        />
        
        {/* Type Badge */}
        <div className={`absolute -top-1 -right-1 ${colors.badge} text-white text-xs px-1.5 py-0.5 rounded-full font-medium shadow-sm uppercase`}>
          {data.type}
        </div>

        {/* Node Content */}
        <div className="p-3">
          {/* Icon and Title */}
          <div className="flex items-center space-x-2 mb-2">
            <div className={`${colors.icon} bg-white p-1 rounded shadow-sm`}>
              {getInfoIcon(data.icon)}
            </div>
            <div className="flex-1 min-w-0">
              <h5 className="font-semibold text-gray-900 text-xs truncate">
                {data.title}
              </h5>
            </div>
          </div>

          {/* Value */}
          <div className="text-center mb-2">
            <div className="text-sm font-bold text-gray-800">
              {data.value}
            </div>
          </div>

          {/* Description */}
          <div className="text-xs text-gray-600 bg-white/50 rounded px-2 py-1">
            {data.description}
          </div>
        </div>
      </div>
    )
  }

  // Custom Process Node Component
  const ProcessNode = ({ data, selected }: { data: any, selected: boolean }) => {
    const getNodeIcon = (category: string) => {
      switch (category.toLowerCase()) {
        case 'material': return <Factory className="w-4 h-4" />
        case 'energy': return <Zap className="w-4 h-4" />
        case 'transportation': 
        case 'transport': return <Truck className="w-4 h-4" />
        case 'water': return <Droplets className="w-4 h-4" />
        case 'chemical': return <Wind className="w-4 h-4" />
        case 'product': return <Award className="w-4 h-4" />
        default: return <Factory className="w-4 h-4" />
      }
    }

    const getNodeColor = (category: string) => {
      switch (category.toLowerCase()) {
        case 'material': return { 
          bg: 'from-red-50 to-red-100', 
          border: 'border-red-300', 
          icon: 'text-red-600',
          badge: 'bg-red-500'
        }
        case 'energy': return { 
          bg: 'from-amber-50 to-amber-100', 
          border: 'border-amber-300', 
          icon: 'text-amber-600',
          badge: 'bg-amber-500'
        }
        case 'transportation': 
        case 'transport': return { 
          bg: 'from-violet-50 to-violet-100', 
          border: 'border-violet-300', 
          icon: 'text-violet-600',
          badge: 'bg-violet-500'
        }
        case 'water': return { 
          bg: 'from-cyan-50 to-cyan-100', 
          border: 'border-cyan-300', 
          icon: 'text-cyan-600',
          badge: 'bg-cyan-500'
        }
        case 'chemical': return { 
          bg: 'from-emerald-50 to-emerald-100', 
          border: 'border-emerald-300', 
          icon: 'text-emerald-600',
          badge: 'bg-emerald-500'
        }
        case 'product': return { 
          bg: 'from-green-50 to-green-100', 
          border: 'border-green-400', 
          icon: 'text-green-700',
          badge: 'bg-green-600'
        }
        default: return { 
          bg: 'from-gray-50 to-gray-100', 
          border: 'border-gray-300', 
          icon: 'text-gray-600',
          badge: 'bg-gray-500'
        }
      }
    }

    const colors = getNodeColor(data.category || 'default')
    
    return (
      <div className={`
        relative bg-gradient-to-br ${colors.bg} ${colors.border} border-2 rounded-xl 
        shadow-lg hover:shadow-xl transition-all duration-300 min-w-[160px] max-w-[200px]
        ${selected ? 'ring-2 ring-blue-400 ring-offset-2' : ''}
      `}>
        {/* Input Handle (Left Side) */}
        <Handle
          type="target"
          position={Position.Left}
          id="input"
          className="w-3 h-3 bg-white border-2 border-gray-400"
        />
        
        {/* Output Handle (Right Side) */}
        <Handle
          type="source"
          position={Position.Right}
          id="output"
          className="w-3 h-3 bg-white border-2 border-gray-400"
        />

        {/* Category Badge */}
        <div className={`absolute -top-2 -right-2 ${colors.badge} text-white text-xs px-2 py-1 rounded-full font-medium shadow-sm`}>
          {data.category}
        </div>

        {/* Upstream Available Indicator */}
        {!data.isUpstream && data.label && upstreamProcesses[data.label.split('\n')[0]] && (
          <div className="absolute -top-2 -left-2 bg-blue-500 text-white text-xs px-1.5 py-0.5 rounded-full font-medium shadow-sm flex items-center">
            <ArrowRight className="w-3 h-3 rotate-180" />
          </div>
        )}

        {/* Node Content */}
        <div className="p-4">
          {/* Icon and Name */}
          <div className="flex items-center space-x-2 mb-2">
            <div className={`${colors.icon} bg-white p-1.5 rounded-lg shadow-sm`}>
              {getNodeIcon(data.category)}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-semibold text-gray-900 text-sm truncate">
                {data.label.split('\n')[0]}
              </h4>
            </div>
          </div>

          {/* Amount */}
          <div className="text-center">
            <div className="text-lg font-bold text-gray-800">
              {data.amount} {data.unit}
            </div>
          </div>

          {/* Stage (if available) */}
          {data.stage && (
            <div className="mt-2 text-xs text-gray-600 bg-white/50 rounded px-2 py-1 text-center">
              {data.stage}
            </div>
          )}
        </div>
      </div>
    )
  }

  // Node types definition - memoized to prevent recreation on every render
  const nodeTypes = useMemo(() => ({
    processNode: ProcessNode,
    infoNode: InfoNode,
  }), [])

  // Network graph state - Input-centric network
  const initialNodes: Node[] = useMemo(() => {
    const nodes: Node[] = []
    
    // If no process inputs, create sample nodes based on your example
    const inputsToUse = processInputs.length > 0 ? processInputs : [
      { id: '1', name: 'Steel rod', category: 'Material', amount: 5.2, unit: 'kg', description: 'Steel rod material' },
      { id: '2', name: 'Electricity', category: 'Energy', amount: 15.5, unit: 'kWh', description: 'Electrical energy' },
      { id: '3', name: 'Cutting oil', category: 'Material', amount: 2.8, unit: 'L', description: 'Cutting oil' },
      { id: '4', name: 'Truck transport', category: 'Transportation', amount: 52, unit: 'tkm', description: 'Transportation service' },
      { id: '5', name: 'Threading tools', category: 'Material', amount: 2, unit: 'pieces', description: 'Threading tools' },
      { id: '6', name: 'Natural gas', category: 'Energy', amount: 8.3, unit: 'm³', description: 'Natural gas fuel' }
    ]
    
    // Create linear manufacturing process sequence
    const manufacturingSequence = [
      { name: 'Steel rod', stage: 'Raw Material Supply', description: 'Steel rod arrives at facility' },
      { name: 'Truck transport', stage: 'Material Handling', description: 'Transport to machining area' },
      { name: 'Natural gas', stage: 'Heat Treatment', description: 'Heat treatment for hardening' },
      { name: 'Electricity', stage: 'Machine Setup', description: 'Power up machining equipment' },
      { name: 'Cutting oil', stage: 'Machining Prep', description: 'Apply cutting fluid for machining' },
      { name: 'Threading tools', stage: 'Thread Creation', description: 'Create threads on steel rod' }
    ]
    
    // Create nodes for the linear sequence
    manufacturingSequence.forEach((step, index) => {
      const input = inputsToUse.find(inp => inp.name === step.name)
      if (!input) return
      
      // Linear horizontal layout with increased spacing
      const spacing = 280
      const startX = 120
      const y = 300 // Fixed vertical position
      const x = startX + (index * spacing)
      
      // Color code by category for better visual grouping
      const getNodeColor = (category: string) => {
        switch (category.toLowerCase()) {
          case 'material': return { bg: '#ef4444', border: '#dc2626' } // Red
          case 'energy': return { bg: '#f59e0b', border: '#d97706' } // Orange  
          case 'transportation': return { bg: '#8b5cf6', border: '#7c3aed' } // Purple
          case 'transport': return { bg: '#8b5cf6', border: '#7c3aed' } // Purple
          case 'water': return { bg: '#06b6d4', border: '#0891b2' } // Cyan
          case 'chemical': return { bg: '#10b981', border: '#059669' } // Green
          default: return { bg: '#6b7280', border: '#4b5563' } // Gray
        }
      }
      
      const colors = getNodeColor(input.category)
      
      nodes.push({
        id: `step-${index}`,
        type: 'processNode',
        position: { x: x - 100, y: y - 50 },
        data: { 
          label: `${input.name}\n${input.amount} ${input.unit}`,
          category: input.category,
          amount: input.amount,
          unit: input.unit,
          description: step.description,
          stage: step.stage
        }
      })
    })
    
    // Add final product node - Steel Bolt at the end
    nodes.push({
      id: 'final-product',
      type: 'processNode',
      position: { x: 120 + (manufacturingSequence.length * 280) - 100, y: 250 },
      data: { 
        label: `Steel Bolt\n1 piece`,
        category: 'Product',
        amount: 1,
        unit: 'piece',
        stage: 'Final Product'
      }
    })

    return nodes
  }, [processInputs])

  const initialEdges: Edge[] = useMemo(() => {
    const edges: Edge[] = []
    
    // Use same input data as nodes
    const inputsToUse = processInputs.length > 0 ? processInputs : [
      { id: '1', name: 'Steel rod', category: 'Material', amount: 5.2, unit: 'kg', description: 'Steel rod material' },
      { id: '2', name: 'Electricity', category: 'Energy', amount: 15.5, unit: 'kWh', description: 'Electrical energy' },
      { id: '3', name: 'Cutting oil', category: 'Material', amount: 2.8, unit: 'L', description: 'Cutting oil' },
      { id: '4', name: 'Truck transport', category: 'Transportation', amount: 52, unit: 'tkm', description: 'Transportation service' },
      { id: '5', name: 'Threading tools', category: 'Material', amount: 2, unit: 'pieces', description: 'Threading tools' },
      { id: '6', name: 'Natural gas', category: 'Energy', amount: 8.3, unit: 'm³', description: 'Natural gas fuel' }
    ]
    
    // Create linear step-by-step connections
    const manufacturingSequence = [
      { name: 'Steel rod', nextLabel: 'Transport to facility' },
      { name: 'Truck transport', nextLabel: 'Heat treatment setup' },
      { name: 'Natural gas', nextLabel: 'Machine power up' },
      { name: 'Electricity', nextLabel: 'Apply machining fluid' },
      { name: 'Cutting oil', nextLabel: 'Begin threading process' },
      { name: 'Threading tools', nextLabel: 'Complete manufacturing' }
    ]
    
    // Connect each step to the next step
    manufacturingSequence.forEach((step, index) => {
      if (index < manufacturingSequence.length) {
        const currentStepId = `step-${index}`
        const nextStepId = index < manufacturingSequence.length - 1 ? `step-${index + 1}` : 'final-product'
        
        // Minimalistic edge styling
        let edgeStyle: any = { stroke: '#9ca3af', strokeWidth: 2 }
        
        edges.push({
          id: `step-${index}-to-next`,
          source: currentStepId,
          sourceHandle: 'output',
          target: nextStepId,
          targetHandle: 'input',
          type: 'smoothstep',
          style: { 
            stroke: '#6b7280', 
            strokeWidth: 3,
            strokeDasharray: '0'
          },
          animated: true,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: '#6b7280',
            width: 16,
            height: 16
          }
        })
      }
    })

    return edges
  }, [processInputs])

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)

  // Reset nodes to original positions
  const resetNodePositions = () => {
    setNodes(initialNodes)
    setEdges(initialEdges)
    setExpandedNodes(new Set())
  }

  // Track expanded nodes to avoid duplicates
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set())
  
  // Track editing state and modified values for process flow nodes
  const [editingFlowNode, setEditingFlowNode] = useState<string | null>(null)
  const [modifiedValues, setModifiedValues] = useState<Record<string, { amount: number, unit: string }>>({})
  const [showImpactAnalysis, setShowImpactAnalysis] = useState(false)
  
  // LCIA Analysis state
  const [selectedLCIAMethod, setSelectedLCIAMethod] = useState<string | null>(null)
  const [showLCIAResults, setShowLCIAResults] = useState(false)
  
  // Report & Export state
  const [selectedReportType, setSelectedReportType] = useState<string>('comprehensive')
  const [selectedExportFormat, setSelectedExportFormat] = useState<string>('pdf')
  const [reportPreview, setReportPreview] = useState<boolean>(false)
  const [isGeneratingReport, setIsGeneratingReport] = useState<boolean>(false)

  // Process optimization state
  const [isOptimized, setIsOptimized] = useState<boolean>(false)
  const [showOptimizationSuggestions, setShowOptimizationSuggestions] = useState<boolean>(false)

  // Report generation functions
  const generateReportContent = (reportType: string) => {
    const currentDate = new Date().toLocaleDateString()
    const reportData = {
      title: getReportTitle(reportType),
      date: currentDate,
      functionalUnit: '1000 steel bolts (M8 x 50mm)',
      systemBoundary: 'Cradle-to-gate (Raw material extraction to factory gate)',
      studyPeriod: '12 months (October 2024 - September 2025)',
      geographicalScope: 'Europe (Primary), Global (Secondary data)',
      methodology: 'ISO 14040:2006 and ISO 14044:2006',
      impactMethod: 'ReCiPe 2016 Midpoint (H) v1.1',
      softwareUsed: 'ELYTRA LCA Platform v2.1',
      processInputs,
      processOutputs,
      impacts: {
        climateChange: { value: 12.45, unit: 'kg CO₂-eq', significance: 'High', contribution: 85.2 },
        acidification: { value: 0.087, unit: 'kg SO₂-eq', significance: 'Medium', contribution: 12.3 },
        eutrophication: { value: 0.0234, unit: 'kg PO₄³⁻-eq', significance: 'Low', contribution: 4.1 },
        ozoneDepletion: { value: 0.0000012, unit: 'kg CFC-11-eq', significance: 'Very Low', contribution: 0.8 },
        humanToxicity: { value: 2.34, unit: 'CTUh', significance: 'Medium', contribution: 15.7 },
        terrestrialEcotoxicity: { value: 45.2, unit: 'CTUe', significance: 'Medium', contribution: 18.9 },
        freshwaterEcotoxicity: { value: 8.76, unit: 'CTUe', significance: 'Low', contribution: 6.4 },
        marineEcotoxicity: { value: 12.1, unit: 'CTUe', significance: 'Low', contribution: 7.2 },
        fossilDepletion: { value: 3.87, unit: 'kg oil-eq', significance: 'High', contribution: 78.9 },
        mineralDepletion: { value: 0.91, unit: 'kg Cu-eq', significance: 'Medium', contribution: 23.4 },
        waterDepletion: { value: 0.056, unit: 'm³ water-eq', significance: 'Low', contribution: 5.8 },
        landUse: { value: 0.123, unit: 'm²a crop-eq', significance: 'Very Low', contribution: 2.1 }
      },
      lifeCycleStages: {
        rawMaterialExtraction: { percentage: 68.5, description: 'Iron ore mining, coal extraction, limestone quarrying' },
        manufacturing: { percentage: 24.3, description: 'Steel production, bolt forming, threading, heat treatment' },
        transportation: { percentage: 5.8, description: 'Material transport, intermediate product shipping' },
        packaging: { percentage: 1.4, description: 'Cardboard boxes, plastic wrapping, labels' }
      },
      hotspots: [
        { process: 'Steel Production', impact: 'Climate Change', contribution: 72.3, recommendation: 'Use recycled steel content (minimum 30%)' },
        { process: 'Heat Treatment', impact: 'Fossil Depletion', contribution: 18.7, recommendation: 'Implement renewable energy sources' },
        { process: 'Transportation', impact: 'Acidification', contribution: 23.1, recommendation: 'Optimize logistics and use rail transport' },
        { process: 'Surface Treatment', impact: 'Human Toxicity', contribution: 35.6, recommendation: 'Switch to water-based coatings' }
      ],
      uncertaintyAnalysis: {
        dataQuality: 'Good (85% primary data, 15% secondary data)',
        temporalRepresentativeness: 'Excellent (Data from 2024-2025)',
        geographicalRepresentativeness: 'Good (European focus with global supply chain)',
        technologicalRepresentativeness: 'Excellent (Current industrial practices)',
        overallUncertainty: '±15% (95% confidence interval)'
      },
      recommendations: [
        { priority: 'High', action: 'Increase recycled steel content to 50%', potentialReduction: '35-45% CO₂ reduction', timeline: '6-12 months' },
        { priority: 'High', action: 'Implement renewable energy in manufacturing', potentialReduction: '25-30% fossil depletion reduction', timeline: '12-18 months' },
        { priority: 'Medium', action: 'Optimize transportation routes and modes', potentialReduction: '10-15% overall impact reduction', timeline: '3-6 months' },
        { priority: 'Medium', action: 'Switch to eco-friendly surface treatments', potentialReduction: '40-50% toxicity reduction', timeline: '6-9 months' },
        { priority: 'Low', action: 'Implement water recycling systems', potentialReduction: '20-25% water depletion reduction', timeline: '12-24 months' }
      ],
      complianceChecklist: {
        iso14040: { status: 'Compliant', details: 'Goal and scope definition completed according to standard' },
        iso14044: { status: 'Compliant', details: 'LCI and LCIA conducted following standard requirements' },
        dataQuality: { status: 'Good', details: 'Meets minimum data quality requirements for reliable results' },
        criticalReview: { status: 'Pending', details: 'External critical review scheduled for Q4 2025' },
        publicReporting: { status: 'Prepared', details: 'Report ready for public disclosure requirements' }
      }
    }
    
    return reportData
  }

  const getReportTitle = (reportType: string) => {
    const titles = {
      comprehensive: 'Comprehensive Life Cycle Assessment Report',
      executive: 'Executive Summary - LCA Report',
      technical: 'Technical LCA Report',
      compliance: 'ISO 14040/14044 Compliance Report',
      carbon: 'Carbon Footprint Assessment Report'
    }
    return titles[reportType as keyof typeof titles] || 'LCA Report'
  }

  const generatePDFReport = (reportData: any) => {
    // Create comprehensive HTML content for the report
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${reportData.title}</title>
        <meta charset="UTF-8">
        <style>
          body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            margin: 0; 
            padding: 40px; 
            line-height: 1.6; 
            color: #333; 
            background: #fff;
          }
          .header { 
            text-align: center; 
            margin-bottom: 40px; 
            padding: 30px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border-radius: 10px;
          }
          .header h1 { margin: 0; font-size: 2.5em; font-weight: 300; }
          .header h2 { margin: 10px 0; font-size: 1.5em; font-weight: 400; opacity: 0.9; }
          .study-info { 
            display: grid; 
            grid-template-columns: 1fr 1fr; 
            gap: 20px; 
            margin: 20px 0; 
            background: rgba(255,255,255,0.1); 
            padding: 20px; 
            border-radius: 8px; 
          }
          .section { 
            margin-bottom: 40px; 
            background: #fafafa; 
            padding: 25px; 
            border-radius: 8px; 
            border-left: 4px solid #667eea; 
          }
          .section h3 { 
            color: #2c3e50; 
            margin-top: 0; 
            font-size: 1.4em; 
            border-bottom: 2px solid #ecf0f1; 
            padding-bottom: 10px;
            position: relative;
            padding-left: 20px;
          }
          .section h3:before {
            content: '';
            position: absolute;
            left: 0;
            top: 50%;
            transform: translateY(-50%);
            width: 4px;
            height: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            border-radius: 2px;
          }
          .impact-table { 
            width: 100%; 
            border-collapse: collapse; 
            margin: 20px 0; 
            background: white; 
            border-radius: 8px; 
            overflow: hidden; 
            box-shadow: 0 2px 10px rgba(0,0,0,0.1); 
          }
          .impact-table th { 
            background: #34495e; 
            color: white; 
            padding: 15px; 
            text-align: left; 
            font-weight: 600; 
          }
          .impact-table td { 
            padding: 12px 15px; 
            border-bottom: 1px solid #ecf0f1; 
          }
          .impact-table tr:hover { 
            background-color: #f8f9fa; 
          }
          .significance-high { background-color: #e74c3c; color: white; padding: 4px 8px; border-radius: 4px; font-size: 0.85em; }
          .significance-medium { background-color: #f39c12; color: white; padding: 4px 8px; border-radius: 4px; font-size: 0.85em; }
          .significance-low { background-color: #27ae60; color: white; padding: 4px 8px; border-radius: 4px; font-size: 0.85em; }
          .significance-very-low { background-color: #95a5a6; color: white; padding: 4px 8px; border-radius: 4px; font-size: 0.85em; }
          .highlight { 
            background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%); 
            padding: 20px; 
            border-radius: 8px; 
            border-left: 4px solid #2196f3; 
            margin: 20px 0; 
          }
          .warning { 
            background: linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%); 
            padding: 20px; 
            border-radius: 8px; 
            border-left: 4px solid #ff9800; 
            margin: 20px 0; 
          }
          .lifecycle-chart { 
            display: grid; 
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); 
            gap: 15px; 
            margin: 20px 0; 
          }
          .lifecycle-item { 
            background: white; 
            padding: 20px; 
            border-radius: 8px; 
            text-align: center; 
            box-shadow: 0 2px 10px rgba(0,0,0,0.1); 
          }
          .lifecycle-percentage { 
            font-size: 2em; 
            font-weight: bold; 
            color: #667eea; 
            margin-bottom: 10px; 
          }
          .recommendations { 
            display: grid; 
            gap: 15px; 
            margin: 20px 0; 
          }
          .recommendation { 
            background: white; 
            padding: 20px; 
            border-radius: 8px; 
            border-left: 4px solid #27ae60; 
            box-shadow: 0 2px 5px rgba(0,0,0,0.1); 
          }
          .priority-high { border-left-color: #e74c3c; }
          .priority-medium { border-left-color: #f39c12; }
          .priority-low { border-left-color: #27ae60; }
          .hotspot-item { 
            background: white; 
            padding: 15px; 
            margin: 10px 0; 
            border-radius: 8px; 
            border-left: 4px solid #e74c3c; 
            box-shadow: 0 2px 5px rgba(0,0,0,0.1); 
          }
          .progress-bar { 
            background: #ecf0f1; 
            height: 20px; 
            border-radius: 10px; 
            overflow: hidden; 
            margin: 10px 0; 
          }
          .progress-fill { 
            height: 100%; 
            background: linear-gradient(90deg, #667eea, #764ba2); 
            border-radius: 10px; 
            transition: width 0.3s ease; 
          }
          .footer { 
            text-align: center; 
            margin-top: 50px; 
            padding: 30px; 
            background: #34495e; 
            color: white; 
            border-radius: 8px; 
          }
          .two-column { 
            display: grid; 
            grid-template-columns: 1fr 1fr; 
            gap: 30px; 
            margin: 20px 0; 
          }
          .compliance-item { 
            display: flex; 
            justify-content: space-between; 
            align-items: center; 
            padding: 10px 0; 
            border-bottom: 1px solid #ecf0f1; 
          }
          .status-compliant { color: #27ae60; font-weight: bold; }
          .status-pending { color: #f39c12; font-weight: bold; }
          .status-good { color: #2196f3; font-weight: bold; }
          @media print { body { margin: 20px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${reportData.title}</h1>
          <h2>Steel Bolt Manufacturing Process LCA</h2>
          <div class="study-info">
            <div>
              <strong>Report Date:</strong> ${reportData.date}<br>
              <strong>Study Period:</strong> ${reportData.studyPeriod}<br>
              <strong>Methodology:</strong> ${reportData.methodology}
            </div>
            <div>
              <strong>Functional Unit:</strong> ${reportData.functionalUnit}<br>
              <strong>System Boundary:</strong> ${reportData.systemBoundary}<br>
              <strong>Impact Method:</strong> ${reportData.impactMethod}
            </div>
          </div>
        </div>
        
        <div class="section">
          <h3>Executive Summary</h3>
          <div class="highlight">
            <p><strong>Study Objective:</strong> This comprehensive Life Cycle Assessment evaluates the environmental impacts of manufacturing ${reportData.functionalUnit} following ISO 14040/14044 standards.</p>
            <p><strong>Key Findings:</strong> Steel production dominates the environmental footprint (${reportData.lifeCycleStages.rawMaterialExtraction.percentage}% of impacts), with climate change being the most significant impact category (${reportData.impacts.climateChange.value} ${reportData.impacts.climateChange.unit}).</p>
            <p><strong>Main Recommendation:</strong> Implementing 50% recycled steel content could reduce the carbon footprint by 35-45%, representing the highest impact reduction opportunity.</p>
          </div>
          
          <div class="warning">
            <p><strong>Important Note:</strong> This assessment includes uncertainty of ±${reportData.uncertaintyAnalysis.overallUncertainty.split('±')[1]} with ${reportData.uncertaintyAnalysis.dataQuality} data quality. Results should be interpreted within this confidence interval.</p>
          </div>
        </div>

        <div class="section">
          <h3>Goal and Scope Definition</h3>
          <div class="two-column">
            <div>
              <h4>Study Parameters</h4>
              <ul>
                <li><strong>Functional Unit:</strong> ${reportData.functionalUnit}</li>
                <li><strong>System Boundary:</strong> ${reportData.systemBoundary}</li>
                <li><strong>Geographical Scope:</strong> ${reportData.geographicalScope}</li>
                <li><strong>Time Period:</strong> ${reportData.studyPeriod}</li>
              </ul>
            </div>
            <div>
              <h4>Methodology</h4>
              <ul>
                <li><strong>Standards:</strong> ${reportData.methodology}</li>
                <li><strong>Impact Method:</strong> ${reportData.impactMethod}</li>
                <li><strong>Software:</strong> ${reportData.softwareUsed}</li>
                <li><strong>Data Quality:</strong> ${reportData.uncertaintyAnalysis.dataQuality}</li>
              </ul>
            </div>
          </div>
        </div>

        <div class="section">
          <h3>Life Cycle Stages Contribution</h3>
          <div class="lifecycle-chart">
            ${Object.entries(reportData.lifeCycleStages).map(([stage, data]: [string, any]) => `
              <div class="lifecycle-item">
                <div class="lifecycle-percentage">${data.percentage}%</div>
                <h4>${stage.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}</h4>
                <p>${data.description}</p>
                <div class="progress-bar">
                  <div class="progress-fill" style="width: ${data.percentage}%"></div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="section">
          <h3>Environmental Impact Assessment</h3>
          <table class="impact-table">
            <thead>
              <tr>
                <th>Impact Category</th>
                <th>Value</th>
                <th>Unit</th>
                <th>Contribution</th>
                <th>Significance</th>
              </tr>
            </thead>
            <tbody>
              ${Object.entries(reportData.impacts).map(([category, impact]: [string, any]) => `
                <tr>
                  <td><strong>${category.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}</strong></td>
                  <td>${impact.value}</td>
                  <td>${impact.unit}</td>
                  <td>${impact.contribution}%</td>
                  <td><span class="significance-${impact.significance.toLowerCase().replace(' ', '-')}">${impact.significance}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          
          <div class="highlight">
            <p><strong>Impact Interpretation:</strong> Climate change (${reportData.impacts.climateChange.value} ${reportData.impacts.climateChange.unit}) and fossil depletion (${reportData.impacts.fossilDepletion.value} ${reportData.impacts.fossilDepletion.unit}) are the dominant impact categories, primarily driven by energy-intensive steel production processes.</p>
          </div>
        </div>

        <div class="section">
          <h3>Environmental Hotspots Analysis</h3>
          ${reportData.hotspots.map((hotspot: any) => `
            <div class="hotspot-item">
              <h4>${hotspot.process} → ${hotspot.impact}</h4>
              <p><strong>Contribution:</strong> ${hotspot.contribution}% of total ${hotspot.impact.toLowerCase()} impact</p>
              <p><strong>Recommendation:</strong> ${hotspot.recommendation}</p>
              <div class="progress-bar">
                <div class="progress-fill" style="width: ${hotspot.contribution}%"></div>
              </div>
            </div>
          `).join('')}
        </div>

        <div class="section">
          <h3>Inventory Analysis</h3>
          <div class="two-column">
            <div>
              <h4>Process Inputs</h4>
              <table class="impact-table">
                <thead>
                  <tr>
                    <th>Material/Energy</th>
                    <th>Amount</th>
                    <th>Unit</th>
                    <th>Category</th>
                  </tr>
                </thead>
                <tbody>
                  ${reportData.processInputs.map((input: any) => `
                    <tr>
                      <td>${input.name}</td>
                      <td>${input.amount}</td>
                      <td>${input.unit}</td>
                      <td>${input.category}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
            <div>
              <h4>Environmental Outputs</h4>
              <table class="impact-table">
                <thead>
                  <tr>
                    <th>Output</th>
                    <th>Amount</th>
                    <th>Unit</th>
                    <th>Type</th>
                  </tr>
                </thead>
                <tbody>
                  ${reportData.processOutputs.map((output: any) => `
                    <tr>
                      <td>${output.name}</td>
                      <td>${output.amount}</td>
                      <td>${output.unit}</td>
                      <td>${output.type}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="section">
          <h3>Improvement Recommendations</h3>
          <div class="recommendations">
            ${reportData.recommendations.map((rec: any) => `
              <div class="recommendation priority-${rec.priority.toLowerCase()}">
                <h4>${rec.priority} Priority: ${rec.action}</h4>
                <p><strong>Potential Impact Reduction:</strong> ${rec.potentialReduction}</p>
                <p><strong>Implementation Timeline:</strong> ${rec.timeline}</p>
                <p><strong>Feasibility:</strong> ${rec.priority === 'High' ? 'Readily implementable with existing technology' : rec.priority === 'Medium' ? 'Moderate implementation complexity' : 'Long-term strategic initiative'}</p>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="section">
          <h3>Data Quality & Uncertainty Assessment</h3>
          <div class="two-column">
            <div>
              <h4>Data Quality Parameters</h4>
              <ul>
                <li><strong>Overall Quality:</strong> ${reportData.uncertaintyAnalysis.dataQuality}</li>
                <li><strong>Temporal Representativeness:</strong> ${reportData.uncertaintyAnalysis.temporalRepresentativeness}</li>
                <li><strong>Geographical Representativeness:</strong> ${reportData.uncertaintyAnalysis.geographicalRepresentativeness}</li>
                <li><strong>Technological Representativeness:</strong> ${reportData.uncertaintyAnalysis.technologicalRepresentativeness}</li>
              </ul>
            </div>
            <div>
              <h4>Uncertainty Analysis</h4>
              <div class="highlight">
                <p><strong>Overall Uncertainty:</strong> ${reportData.uncertaintyAnalysis.overallUncertainty}</p>
                <p>This uncertainty range accounts for variability in:</p>
                <ul>
                  <li>Raw material composition variations</li>
                  <li>Energy mix differences across regions</li>
                  <li>Transportation distance assumptions</li>
                  <li>Manufacturing efficiency variations</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div class="section">
          <h3>Compliance Assessment</h3>
          ${Object.entries(reportData.complianceChecklist).map(([standard, info]: [string, any]) => `
            <div class="compliance-item">
              <span><strong>${standard.toUpperCase()}:</strong> ${info.details}</span>
              <span class="status-${info.status.toLowerCase()}">${info.status}</span>
            </div>
          `).join('')}
        </div>

        <div class="section">
          <h3>Conclusions</h3>
          <div class="highlight">
            <p><strong>Key Findings:</strong></p>
            <ul>
              <li>Steel production is the dominant contributor to environmental impacts (${reportData.lifeCycleStages.rawMaterialExtraction.percentage}% of total impacts)</li>
              <li>Climate change impact (${reportData.impacts.climateChange.value} ${reportData.impacts.climateChange.unit}) represents the most significant environmental concern</li>
              <li>Recycled steel content implementation offers the greatest improvement potential (35-45% CO₂ reduction)</li>
              <li>Manufacturing efficiency improvements could reduce energy consumption by 20-25%</li>
            </ul>
          </div>
          
          <div class="warning">
            <p><strong>Limitations:</strong> This study is limited to cradle-to-gate impacts and does not include use phase or end-of-life scenarios. Transportation distances are based on average European supply chain data and may vary for specific installations.</p>
          </div>
        </div>

        <div class="footer">
          <p><strong>Report prepared by:</strong> ELYTRA LCA Platform v2.1</p>
          <p><strong>Generated on:</strong> ${reportData.date}</p>
          <p><strong>Study conducted according to:</strong> ${reportData.methodology}</p>
          <p><em>This report contains ${Object.keys(reportData.impacts).length} impact categories assessed using ${reportData.impactMethod}</em></p>
        </div>
      </body>
      </html>
    `
    
    return htmlContent
  }

  const generateExcelData = (reportData: any) => {
    const excelData = {
      reportInfo: [
        ['Report Title', reportData.title],
        ['Date', reportData.date],
        ['Functional Unit', reportData.functionalUnit],
        ['System Boundary', reportData.systemBoundary],
        ['Study Period', reportData.studyPeriod],
        ['Geographical Scope', reportData.geographicalScope],
        ['Methodology', reportData.methodology],
        ['Impact Method', reportData.impactMethod],
        ['Software Used', reportData.softwareUsed],
        ['Overall Uncertainty', reportData.uncertaintyAnalysis.overallUncertainty]
      ],
      impacts: [
        ['Impact Category', 'Value', 'Unit', 'Contribution %', 'Significance'],
        ...Object.entries(reportData.impacts).map(([category, impact]: [string, any]) => [
          category.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()),
          impact.value,
          impact.unit,
          impact.contribution,
          impact.significance
        ])
      ],
      lifeCycleStages: [
        ['Life Cycle Stage', 'Contribution %', 'Description'],
        ...Object.entries(reportData.lifeCycleStages).map(([stage, data]: [string, any]) => [
          stage.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()),
          data.percentage,
          data.description
        ])
      ],
      hotspots: [
        ['Process', 'Impact Category', 'Contribution %', 'Recommendation'],
        ...reportData.hotspots.map((hotspot: any) => [
          hotspot.process,
          hotspot.impact,
          hotspot.contribution,
          hotspot.recommendation
        ])
      ],
      recommendations: [
        ['Priority', 'Action', 'Potential Reduction', 'Timeline'],
        ...reportData.recommendations.map((rec: any) => [
          rec.priority,
          rec.action,
          rec.potentialReduction,
          rec.timeline
        ])
      ],
      inputs: [
        ['Material/Energy', 'Amount', 'Unit', 'Category'],
        ...reportData.processInputs.map((input: any) => [input.name, input.amount, input.unit, input.category])
      ],
      outputs: [
        ['Output', 'Amount', 'Unit', 'Type'],
        ...reportData.processOutputs.map((output: any) => [output.name, output.amount, output.unit, output.type])
      ],
      dataQuality: [
        ['Parameter', 'Assessment'],
        ['Overall Data Quality', reportData.uncertaintyAnalysis.dataQuality],
        ['Temporal Representativeness', reportData.uncertaintyAnalysis.temporalRepresentativeness],
        ['Geographical Representativeness', reportData.uncertaintyAnalysis.geographicalRepresentativeness],
        ['Technological Representativeness', reportData.uncertaintyAnalysis.technologicalRepresentativeness]
      ],
      compliance: [
        ['Standard/Requirement', 'Status', 'Details'],
        ...Object.entries(reportData.complianceChecklist).map(([standard, info]: [string, any]) => [
          standard.toUpperCase(),
          info.status,
          info.details
        ])
      ]
    }
    
    return excelData
  }

  const generateJSONData = (reportData: any) => {
    return JSON.stringify(reportData, null, 2)
  }

  const downloadFile = (content: string, filename: string, contentType: string) => {
    const blob = new Blob([content], { type: contentType })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  }

  const handleReportGeneration = async () => {
    setIsGeneratingReport(true)
    
    try {
      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      const reportData = generateReportContent(selectedReportType)
      const timestamp = new Date().toISOString().split('T')[0]
      const baseFilename = `LCA_Report_${selectedReportType}_${timestamp}`
      
      switch (selectedExportFormat) {
        case 'pdf':
          const htmlContent = generatePDFReport(reportData)
          downloadFile(htmlContent, `${baseFilename}.html`, 'text/html')
          break
          
        case 'excel':
          const excelData = generateExcelData(reportData)
          const csvContent = [
            '# Report Information',
            ...excelData.reportInfo.map(row => row.join(',')),
            '',
            '# Environmental Impact Assessment',
            ...excelData.impacts.map(row => row.join(',')),
            '',
            '# Life Cycle Stages Contribution',
            ...excelData.lifeCycleStages.map(row => row.join(',')),
            '',
            '# Environmental Hotspots',
            ...excelData.hotspots.map(row => row.join(',')),
            '',
            '# Improvement Recommendations',
            ...excelData.recommendations.map(row => row.join(',')),
            '',
            '# Process Inputs',
            ...excelData.inputs.map(row => row.join(',')),
            '',
            '# Environmental Outputs',
            ...excelData.outputs.map(row => row.join(',')),
            '',
            '# Data Quality Assessment',
            ...excelData.dataQuality.map(row => row.join(',')),
            '',
            '# Compliance Checklist',
            ...excelData.compliance.map(row => row.join(','))
          ].join('\n')
          downloadFile(csvContent, `${baseFilename}.csv`, 'text/csv')
          break
          
        case 'word':
          const wordContent = generatePDFReport(reportData)
          downloadFile(wordContent, `${baseFilename}.html`, 'text/html')
          break
          
        case 'json':
          const jsonContent = generateJSONData(reportData)
          downloadFile(jsonContent, `${baseFilename}.json`, 'application/json')
          break
          
        case 'csv':
          const excelDataCsv = generateExcelData(reportData)
          const simpleCsvContent = [
            '# Complete LCA Dataset',
            '# Generated by ELYTRA LCA Platform',
            `# Report: ${reportData.title}`,
            `# Date: ${reportData.date}`,
            '',
            '# Environmental Impacts Summary',
            ...excelDataCsv.impacts.map(row => row.join(',')),
            '',
            '# Life Cycle Contributions',
            ...excelDataCsv.lifeCycleStages.map(row => row.join(',')),
            '',
            '# Key Recommendations',
            ...excelDataCsv.recommendations.map(row => row.join(','))
          ].join('\n')
          downloadFile(simpleCsvContent, `${baseFilename}.csv`, 'text/csv')
          break
          
        default:
          const defaultContent = generatePDFReport(reportData)
          downloadFile(defaultContent, `${baseFilename}.html`, 'text/html')
      }
      
      // Show success message
      setTimeout(() => {
        alert(`Report generated successfully! Check your downloads folder for: ${baseFilename}.${selectedExportFormat === 'excel' || selectedExportFormat === 'csv' ? 'csv' : selectedExportFormat === 'json' ? 'json' : 'html'}`)
      }, 500)
      
    } catch (error) {
      console.error('Error generating report:', error)
      alert('Error generating report. Please try again.')
    } finally {
      setIsGeneratingReport(false)
    }
  }

  // Process optimization function - Simple recycling-focused flow
  const handleProcessOptimization = () => {
    setIsOptimized(true)
    setShowOptimizationSuggestions(true)
    
    // Create a simple recycling flow that focuses on material recovery
    createRecyclingFlow()
  }

  // Create meaningful recycling flow with proper connections
  const createRecyclingFlow = () => {
    // Proper recycling process steps with logical flow
    const recyclingProcesses = [
      { 
        id: 'steel-scrap-collection', 
        label: 'Steel Scrap Collection\n4.2 kg', 
        category: 'Recycled Material',
        amount: 4.2,
        unit: 'kg',
        stage: 'Waste Collection',
        description: 'Collection of end-of-life steel bolts'
      },
      { 
        id: 'sorting-cleaning', 
        label: 'Sorting & Cleaning\n3.8 kg', 
        category: 'Material',
        amount: 3.8,
        unit: 'kg',
        stage: 'Material Preparation',
        description: 'Sort and clean steel scrap for processing'
      },
      { 
        id: 'melting-refining', 
        label: 'Melting & Refining\n15 kWh', 
        category: 'Energy',
        amount: 15,
        unit: 'kWh',
        stage: 'Recycling Process',
        description: 'Melt and refine recycled steel'
      },
      { 
        id: 'recycled-steel-rod', 
        label: 'Recycled Steel Rod\n3.5 kg', 
        category: 'Material',
        amount: 3.5,
        unit: 'kg',
        stage: 'Recycled Material',
        description: 'High-quality recycled steel rod'
      },
      { 
        id: 'green-manufacturing', 
        label: 'Green Manufacturing\n8 kWh', 
        category: 'Energy',
        amount: 8,
        unit: 'kWh',
        stage: 'Eco Production',
        description: 'Renewable energy powered manufacturing'
      },
      { 
        id: 'eco-steel-bolt', 
        label: 'Eco Steel Bolt\n1000 pieces', 
        category: 'Product',
        amount: 1000,
        unit: 'pieces',
        stage: 'Final Product',
        description: 'Sustainable steel bolts from recycled materials'
      }
    ]
    
    // Create circular node layout for meaningful recycling flow
    const centerX = 400
    const centerY = 300
    const radius = 200
    
    const recyclingNodes = recyclingProcesses.map((process, index) => {
      // Calculate angle for each node (start from top and go clockwise)
      const angle = (index / recyclingProcesses.length) * 2 * Math.PI - Math.PI / 2
      const x = centerX + radius * Math.cos(angle)
      const y = centerY + radius * Math.sin(angle)
      
      return {
        id: process.id,
        type: 'processNode',
        position: { x: x - 100, y: y - 50 },
        data: { 
          label: process.label,
          category: process.category,
          amount: process.amount,
          unit: process.unit,
          description: process.description,
          stage: process.stage
        }
      }
    })
    
    // Create circular flow connections
    const recyclingEdges = []
    
    // Main circular flow - connect each node to the next in sequence
    for (let i = 0; i < recyclingProcesses.length; i++) {
      const current = recyclingProcesses[i]
      const next = recyclingProcesses[(i + 1) % recyclingProcesses.length] // Loop back to first
      
      // Different styling for different types of connections
      let edgeStyle, edgeLabel
      
      if (i === recyclingProcesses.length - 1) {
        // Last connection (back to start) - circular economy loop
        edgeStyle = { 
          stroke: '#8b5cf6', 
          strokeWidth: 3,
          strokeDasharray: '8,4'
        }
        edgeLabel = 'End-of-Life Recovery'
      } else if (current.category === 'Energy' || next.category === 'Energy') {
        // Energy-related connections
        edgeStyle = { 
          stroke: '#f59e0b', 
          strokeWidth: 2,
          strokeDasharray: '4,2'
        }
        edgeLabel = current.category === 'Energy' ? 'Energy Supply' : 'Material Processing'
      } else {
        // Material flow connections
        edgeStyle = { 
          stroke: '#059669', 
          strokeWidth: 3,
          strokeDasharray: '0'
        }
        edgeLabel = 'Material Flow'
      }
      
      recyclingEdges.push({
        id: `circular-flow-${i}`,
        source: current.id,
        sourceHandle: 'output',
        target: next.id,
        targetHandle: 'input',
        type: 'smoothstep',
        animated: true,
        style: edgeStyle,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: edgeStyle.stroke,
          width: 16,
          height: 16
        },
        label: edgeLabel,
        labelStyle: { 
          fontSize: '10px',
          fontWeight: 'bold',
          fill: edgeStyle.stroke,
          background: 'rgba(255,255,255,0.9)',
          padding: '2px 6px',
          borderRadius: '4px',
          border: `1px solid ${edgeStyle.stroke}`
        }
      })
    }
    
    // Add inner cross-connections for energy inputs where they make sense
    const energyConnections = [
      { from: 'melting-refining', to: 'recycled-steel-rod', label: 'Processing Energy' },
      { from: 'green-manufacturing', to: 'eco-steel-bolt', label: 'Production Energy' }
    ]
    
    energyConnections.forEach((conn, index) => {
      recyclingEdges.push({
        id: `energy-input-${index}`,
        source: conn.from,
        sourceHandle: 'output',
        target: conn.to,
        targetHandle: 'input',
        type: 'straight',
        animated: false,
        style: { 
          stroke: '#f59e0b', 
          strokeWidth: 1.5,
          strokeDasharray: '2,3',
          opacity: 0.7
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: '#f59e0b',
          width: 12,
          height: 12
        },
        label: conn.label,
        labelStyle: { 
          fontSize: '9px',
          fontWeight: 'normal',
          fill: '#f59e0b',
          background: 'rgba(255,255,255,0.8)',
          padding: '1px 4px',
          borderRadius: '3px'
        }
      })
    })
    
    setNodes(recyclingNodes)
    setEdges(recyclingEdges)
    setExpandedNodes(new Set()) // Clear any expanded nodes
  }



  // Handle node click to show detailed process information
  const onNodeClick = (event: React.MouseEvent, node: Node) => {
    const nodeId = node.id
    
    // Don't expand if already expanded
    if (expandedNodes.has(nodeId)) return
    
    // Get detailed process information based on node
    const processDetails = getProcessDetails(node.data)
    
    if (processDetails.inputs.length > 0 || processDetails.outputs.length > 0) {
      const newNodes: Node[] = []
      const newEdges: Edge[] = []
      
      // Combine all process details and arrange them uniformly to the left
      const allDetails = [
        ...processDetails.inputs.map(item => ({ ...item, type: 'input' })),
        ...processDetails.outputs.map(item => ({ ...item, type: 'output' }))
      ]
      
      // Position all detail nodes in a clean vertical column to the left
      allDetails.forEach((detail, index) => {
        const detailNodeId = `${nodeId}-detail-${index}`
        const isInput = detail.type === 'input'
        
        // Uniform positioning: vertical column to the left with proper spacing
        const leftOffset = -220 // Fixed distance to the left (increased)
        const verticalSpacing = 80 // Increased space between nodes for independence
        const nodeHeight = 60 // Estimate node height for better positioning
        const totalHeight = (allDetails.length - 1) * verticalSpacing
        const startY = node.position.y - (totalHeight / 2) // Center vertically around main node
        
        newNodes.push({
          id: detailNodeId,
          type: 'default',
          position: { 
            x: node.position.x + leftOffset, 
            y: startY + (index * verticalSpacing)
          },
          data: { 
            label: `${detail.name}\n${detail.amount} ${detail.unit}\n${isInput ? 'Input' : 'Output'}`,
            type: 'process-detail'
          },
          style: {
            background: isInput ? '#fffbeb' : '#f0fdf4',
            color: isInput ? '#78350f' : '#14532d',
            border: `2px solid ${isInput ? '#f59e0b' : '#10b981'}`,
            borderRadius: '10px',
            fontSize: '11px',
            fontWeight: '500',
            padding: '12px 16px',
            minWidth: '130px',
            minHeight: '70px',
            textAlign: 'center',
            whiteSpace: 'pre-line',
            boxShadow: '0 3px 8px rgba(0,0,0,0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }
        })
        
        // Connect detail node to main node with clean styling
        if (isInput) {
          // Input nodes connect TO the main node
          newEdges.push({
            id: `${detailNodeId}-to-${nodeId}`,
            source: detailNodeId,
            target: nodeId,
            type: 'straight',
            style: { 
              stroke: '#f59e0b', 
              strokeWidth: 2, 
              strokeDasharray: '5,5',
              opacity: 0.8
            },
            animated: false,
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: '#f59e0b',
              width: 16,
              height: 16
            }
          })
        } else {
          // Output nodes connect FROM the main node
          newEdges.push({
            id: `${nodeId}-to-${detailNodeId}`,
            source: nodeId,
            target: detailNodeId,
            type: 'straight',
            style: { 
              stroke: '#10b981', 
              strokeWidth: 2, 
              strokeDasharray: '5,5',
              opacity: 0.8
            },
            animated: false,
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: '#10b981',
              width: 16,
              height: 16
            }
          })
        }
      })
      
      // Calculate the area that will be occupied by new detail nodes
      const detailNodesLeftBound = node.position.x - 220 - 130 // leftOffset - nodeWidth
      const detailNodesRightBound = node.position.x - 220 + 130
      const detailNodesTopBound = node.position.y - ((allDetails.length - 1) * 80) / 2
      const detailNodesBottomBound = node.position.y + ((allDetails.length - 1) * 80) / 2 + 70
      
      // Shift existing nodes that would overlap with the new detail nodes
      const baseShiftDistance = 280 // Base distance to shift overlapping nodes
      
      setNodes(prevNodes => {
        // First, identify nodes that need to be shifted
        const nodesToShift: Node[] = []
        const nodesNotToShift: Node[] = []
        
        prevNodes.forEach(existingNode => {
          // Don't move the clicked node or nodes that are already detail nodes
          if (existingNode.id === nodeId || existingNode.data?.type === 'process-detail') {
            nodesNotToShift.push(existingNode)
            return
          }
          
          // Check if existing node overlaps with the detail nodes area
          const nodeLeftBound = existingNode.position.x - 65 // approximate node half-width
          const nodeRightBound = existingNode.position.x + 65
          const nodeTopBound = existingNode.position.y - 35 // approximate node half-height
          const nodeBottomBound = existingNode.position.y + 35
          
          // Check for overlap in both X and Y dimensions
          const xOverlap = nodeRightBound > detailNodesLeftBound && nodeLeftBound < detailNodesRightBound
          const yOverlap = nodeBottomBound > detailNodesTopBound && nodeTopBound < detailNodesBottomBound
          
          // If there's overlap and the node is to the left of or at the clicked node
          if (xOverlap && yOverlap && existingNode.position.x <= node.position.x) {
            nodesToShift.push(existingNode)
          } else {
            nodesNotToShift.push(existingNode)
          }
        })
        
        // Sort nodes to shift by their original X position (leftmost first)
        nodesToShift.sort((a, b) => a.position.x - b.position.x)
        
        // Apply intelligent shifting with collision detection
        const shiftedNodes = nodesToShift.map((nodeToShift, index) => {
          let newX = nodeToShift.position.x - baseShiftDistance
          
          // Check for collisions with other shifted nodes
          let hasCollision = true
          let attempts = 0
          const maxAttempts = 10
          
          while (hasCollision && attempts < maxAttempts) {
            hasCollision = false
            
            // Check collision with already processed shifted nodes
            for (let i = 0; i < index; i++) {
              const otherShiftedNode = nodesToShift[i]
              const otherNewX = otherShiftedNode.position.x - baseShiftDistance - (i * 50) // Additional spacing for multiple nodes
              
              // Check if nodes would overlap horizontally
              const currentNodeLeft = newX - 65
              const currentNodeRight = newX + 65
              const otherNodeLeft = otherNewX - 65
              const otherNodeRight = otherNewX + 65
              
              // Check if they're at similar Y positions (within range)
              const yDifference = Math.abs(nodeToShift.position.y - otherShiftedNode.position.y)
              
              if (yDifference < 100 && // They're vertically close
                  currentNodeRight > otherNodeLeft && currentNodeLeft < otherNodeRight) {
                // Collision detected, move further left
                newX -= 150
                hasCollision = true
                break
              }
            }
            
            // Check collision with non-shifting nodes
            nodesNotToShift.forEach(staticNode => {
              const staticNodeLeft = staticNode.position.x - 65
              const staticNodeRight = staticNode.position.x + 65
              const currentNodeLeft = newX - 65
              const currentNodeRight = newX + 65
              
              const yDifference = Math.abs(nodeToShift.position.y - staticNode.position.y)
              
              if (yDifference < 100 && 
                  currentNodeRight > staticNodeLeft && currentNodeLeft < staticNodeRight) {
                newX -= 150
                hasCollision = true
              }
            })
            
            attempts++
          }
          
          return {
            ...nodeToShift,
            position: {
              ...nodeToShift.position,
              x: newX
            }
          }
        })
        
        // Combine all nodes: non-shifted + shifted + new detail nodes
        return [...nodesNotToShift, ...shiftedNodes, ...newNodes]
      })
      
      setEdges(prevEdges => [...prevEdges, ...newEdges])
      setExpandedNodes(prev => new Set(Array.from(prev).concat(nodeId)))
    }
  }

  // Get detailed process information for each input
  const getProcessDetails = (nodeData: any) => {
    const processInfo: { inputs: any[], outputs: any[] } = { inputs: [], outputs: [] }
    
    switch (nodeData.label?.split('\n')[0]) {
      case 'Steel rod':
        processInfo.inputs = [
          { name: 'Iron ore', amount: 3.2, unit: 'kg' },
          { name: 'Coal', amount: 1.8, unit: 'kg' },
          { name: 'Limestone', amount: 0.8, unit: 'kg' },
          { name: 'Electricity', amount: 12, unit: 'kWh' }
        ]
        processInfo.outputs = [
          { name: 'Steel rod', amount: 5.2, unit: 'kg' },
          { name: 'Slag', amount: 0.7, unit: 'kg' },
          { name: 'CO₂', amount: 2.1, unit: 'kg' }
        ]
        break
      
      case 'Truck transport':
        processInfo.inputs = [
          { name: 'Diesel fuel', amount: 4.2, unit: 'L' },
          { name: 'Vehicle maintenance', amount: 1, unit: 'service' },
          { name: 'Driver labor', amount: 1.5, unit: 'hrs' }
        ]
        processInfo.outputs = [
          { name: 'Transportation', amount: 52, unit: 'tkm' },
          { name: 'CO₂ emissions', amount: 11.2, unit: 'kg' },
          { name: 'NOx emissions', amount: 0.08, unit: 'kg' }
        ]
        break
      
      case 'Natural gas':
        processInfo.inputs = [
          { name: 'Raw natural gas', amount: 10.1, unit: 'm³' },
          { name: 'Processing energy', amount: 2.4, unit: 'kWh' },
          { name: 'Pipeline transport', amount: 15, unit: 'km' }
        ]
        processInfo.outputs = [
          { name: 'Clean natural gas', amount: 8.3, unit: 'm³' },
          { name: 'Methane leakage', amount: 0.12, unit: 'kg' },
          { name: 'Processing waste', amount: 0.3, unit: 'kg' }
        ]
        break
      
      case 'Electricity':
        processInfo.inputs = [
          { name: 'Coal', amount: 7.8, unit: 'kg' },
          { name: 'Water', amount: 45, unit: 'L' },
          { name: 'Transmission', amount: 25, unit: 'km' }
        ]
        processInfo.outputs = [
          { name: 'Electricity', amount: 15.5, unit: 'kWh' },
          { name: 'CO₂ emissions', amount: 7.8, unit: 'kg' },
          { name: 'Heat waste', amount: 28, unit: 'MJ' }
        ]
        break
      
      case 'Cutting oil':
        processInfo.inputs = [
          { name: 'Base oil', amount: 2.4, unit: 'L' },
          { name: 'Additives', amount: 0.4, unit: 'L' },
          { name: 'Processing', amount: 1.2, unit: 'kWh' }
        ]
        processInfo.outputs = [
          { name: 'Cutting oil', amount: 2.8, unit: 'L' },
          { name: 'VOC emissions', amount: 0.02, unit: 'kg' },
          { name: 'Waste heat', amount: 4.3, unit: 'MJ' }
        ]
        break
      
      case 'Threading tools':
        processInfo.inputs = [
          { name: 'Tool steel', amount: 0.8, unit: 'kg' },
          { name: 'Carbide coating', amount: 0.1, unit: 'kg' },
          { name: 'Manufacturing', amount: 5.4, unit: 'kWh' }
        ]
        processInfo.outputs = [
          { name: 'Threading tools', amount: 2, unit: 'pieces' },
          { name: 'Metal shavings', amount: 0.15, unit: 'kg' },
          { name: 'Tool waste', amount: 0.05, unit: 'kg' }
        ]
        break
    }
    
    return processInfo
  }

  // Function to expand upstream processes for a clicked node
  const expandUpstreamProcesses = (clickedNode: Node) => {
    const nodeName = clickedNode.data.label.split('\n')[0]
    const upstream = upstreamProcesses[nodeName]
    
    if (!upstream || expandedNodes.has(clickedNode.id + '-upstream')) return
    
    const newNodes: Node[] = []
    const newEdges: Edge[] = []
    
    // Create vertical column layout to the left of the clicked node
    const verticalSpacing = 120 // Vertical spacing between upstream nodes
    const horizontalOffset = 350 // Distance to the left of the clicked node
    const upstreamCount = upstream.length
    
    // Calculate starting Y position to center the upstream nodes relative to clicked node
    const totalHeight = (upstreamCount - 1) * verticalSpacing
    const startY = clickedNode.position.y - totalHeight / 2 // Center vertically
    const nodeX = clickedNode.position.x - horizontalOffset // Position to the left
    
    upstream.forEach((process, index) => {
      const upstreamNodeId = `${clickedNode.id}-upstream-${index}`
      
      // Position nodes vertically in a column to the left of the clicked node
      const x = nodeX
      const y = startY + (index * verticalSpacing)
      
      newNodes.push({
        id: upstreamNodeId,
        type: 'processNode',
        position: { x, y },
        data: {
          label: `${process.name}\n${process.amount} ${process.unit}`,
          category: process.category,
          amount: process.amount,
          unit: process.unit,
          description: process.description,
          stage: process.stage,
          isUpstream: true
        }
      })
      
      // Create edge from each upstream process to the clicked node
      newEdges.push({
        id: `${upstreamNodeId}-to-${clickedNode.id}`,
        source: upstreamNodeId,
        sourceHandle: 'output',
        target: clickedNode.id,
        targetHandle: 'input',
        type: 'smoothstep',
        style: { 
          stroke: '#059669', 
          strokeWidth: 2.5,
          strokeDasharray: '6,3'
        },
        animated: true,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: '#059669',
          width: 16,
          height: 16
        },
        zIndex: 2
      })
    })
    
    // Optional: Add subtle connecting edges between upstream nodes to show sequence
    // These are lighter to emphasize the main connections to the clicked node
    for (let i = 0; i < upstream.length - 1; i++) {
      const currentUpstreamId = `${clickedNode.id}-upstream-${i}`
      const nextUpstreamId = `${clickedNode.id}-upstream-${i + 1}`
      
      newEdges.push({
        id: `${currentUpstreamId}-to-${nextUpstreamId}`,
        source: currentUpstreamId,
        sourceHandle: 'output',
        target: nextUpstreamId,
        targetHandle: 'input',
        type: 'straight',
        style: { 
          stroke: '#94a3b8', 
          strokeWidth: 1,
          opacity: 0.4,
          strokeDasharray: '2,4'
        },
        animated: false,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: '#94a3b8',
          width: 10,
          height: 10
        },
        zIndex: 0
      })
    }
    
    // Add new nodes and edges to the graph
    setNodes(prevNodes => [...prevNodes, ...newNodes])
    setEdges(prevEdges => [...prevEdges, ...newEdges])
    
    // Mark this node as expanded for upstream
    setExpandedNodes(prev => new Set([...Array.from(prev), clickedNode.id + '-upstream']))
  }

  // Function to expand information nodes around a clicked node
  const expandInformationNodes = (clickedNode: Node) => {
    const nodeName = clickedNode.data.label.split('\n')[0]
    const nodeInfo = nodeInformation[nodeName]
    
    if (!nodeInfo || expandedNodes.has(clickedNode.id + '-info')) return
    
    const newNodes: Node[] = []
    const newEdges: Edge[] = []
    
    // Position information nodes in a circular pattern around the clicked node
    const radius = 200
    const centerX = clickedNode.position.x + 100 // Account for node width
    const centerY = clickedNode.position.y + 50  // Account for node height
    
    nodeInfo.forEach((info, index) => {
      const angle = (index / nodeInfo.length) * 2 * Math.PI - Math.PI / 2 // Start from top
      const x = centerX + radius * Math.cos(angle)
      const y = centerY + radius * Math.sin(angle)
      
      const infoNodeId = `${clickedNode.id}-info-${index}`
      
      newNodes.push({
        id: infoNodeId,
        type: 'infoNode',
        position: { x: x - 90, y: y - 40 },
        data: {
          title: info.title,
          value: info.value,
          description: info.description,
          type: info.type,
          icon: info.icon,
          isInfo: true
        }
      })
      
      // Create edge from clicked node to information node
      newEdges.push({
        id: `${clickedNode.id}-to-${infoNodeId}`,
        source: clickedNode.id,
        sourceHandle: 'output',
        target: infoNodeId,
        targetHandle: 'input',
        type: 'smoothstep',
        style: { 
          stroke: '#6b7280', 
          strokeWidth: 1,
          strokeDasharray: '3,3',
          opacity: 0.7
        },
        animated: false,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: '#6b7280',
          width: 10,
          height: 10
        }
      })
    })
    
    // Add new nodes and edges to the graph
    setNodes(prevNodes => [...prevNodes, ...newNodes])
    setEdges(prevEdges => [...prevEdges, ...newEdges])
    
    // Mark this node as expanded for information
    setExpandedNodes(prev => new Set([...Array.from(prev), clickedNode.id + '-info']))
  }

  // Handle click on node to show details AND allow editing
  const onNodeClickForEdit = (event: React.MouseEvent, node: Node) => {
    const nodeId = node.id
    
    // If it's a detail node, don't do anything
    if (node.data?.type === 'process-detail') return
    
    // Check if Ctrl/Cmd key is pressed for editing
    if (event.ctrlKey || event.metaKey) {
      setEditingFlowNode(node.id)
      return
    }
    
    // Check if Shift key is pressed for detailed information
    if (event.shiftKey) {
      expandInformationNodes(node)
      return
    }
    
    // For optimized circular layout, show simple mock details
    if (isOptimized && node.data?.efficiency) {
      alert(`${node.data.label.replace('\n', ' ')}\nEfficiency: ${node.data.efficiency}\nEnvironmental Impact: ${node.data.impact}`)
      return
    }
    
    // Default behavior: show upstream processes that led to this node
    expandUpstreamProcesses(node)
  }

  // Legacy function kept for reference but not used in current implementation
  const showLegacyDetails = (node: Node) => {
    const nodeId = node.id
    // Don't expand if already expanded
    if (expandedNodes.has(nodeId)) return
    
    // Get detailed process information based on node
    const processDetails = getProcessDetails(node.data)
    
    if (processDetails.inputs.length > 0 || processDetails.outputs.length > 0) {
      const newNodes: Node[] = []
      const newEdges: Edge[] = []
      
      // Combine all process details and arrange them uniformly to the left
      const allDetails = [
        ...processDetails.inputs.map(item => ({ ...item, type: 'input' })),
        ...processDetails.outputs.map(item => ({ ...item, type: 'output' }))
      ]
      
      // Position all detail nodes in a clean vertical column to the left
      allDetails.forEach((detail, index) => {
        const detailNodeId = `${nodeId}-detail-${index}`
        const isInput = detail.type === 'input'
        
        // Uniform positioning: vertical column to the left with proper spacing
        const leftOffset = -220 // Fixed distance to the left (increased)
        const verticalSpacing = 80 // Increased space between nodes for independence
        const nodeHeight = 60 // Estimate node height for better positioning
        const totalHeight = (allDetails.length - 1) * verticalSpacing
        const startY = node.position.y - (totalHeight / 2) // Center vertically around main node
        
        newNodes.push({
          id: detailNodeId,
          type: 'default',
          position: { 
            x: node.position.x + leftOffset, 
            y: startY + (index * verticalSpacing)
          },
          data: { 
            label: `${detail.name}\n${detail.amount} ${detail.unit}\n${isInput ? 'Input' : 'Output'}`,
            type: 'process-detail'
          },
          style: {
            background: isInput ? '#fffbeb' : '#f0fdf4',
            color: isInput ? '#78350f' : '#14532d',
            border: `2px solid ${isInput ? '#f59e0b' : '#10b981'}`,
            borderRadius: '10px',
            fontSize: '11px',
            fontWeight: '500',
            padding: '12px 16px',
            minWidth: '130px',
            maxWidth: '180px',
            textAlign: 'center' as const,
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
          },
          draggable: true,
        })

        // Create edge from main node to detail node
        newEdges.push({
          id: `${nodeId}-to-${detailNodeId}`,
          source: nodeId,
          target: detailNodeId,
          type: 'smoothstep',
          style: { 
            stroke: isInput ? '#f59e0b' : '#10b981',
            strokeWidth: 2,
            strokeDasharray: '5,5'
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: isInput ? '#f59e0b' : '#10b981',
          },
        })
      })

      // Add the new nodes and edges with collision handling
      setNodes(prevNodes => {
        // Check if any existing nodes need to be shifted to avoid overlap
        const nodesToShift = prevNodes.filter(existingNode => {
          // Skip the clicked node and detail nodes
          if (existingNode.id === nodeId || existingNode.data?.type === 'process-detail') {
            return false
          }

          // Check if any new detail node would overlap with existing node
          return newNodes.some(newNode => {
            const xDiff = Math.abs(existingNode.position.x - newNode.position.x)
            const yDiff = Math.abs(existingNode.position.y - newNode.position.y)
            return xDiff < 160 && yDiff < 80 // Overlap threshold
          })
        })

        const nodesNotToShift = prevNodes.filter(node => !nodesToShift.includes(node))
        const baseShiftDistance = 280

        // Sort nodes by X position for consistent shifting
        nodesToShift.sort((a, b) => a.position.x - b.position.x)
        
        // Apply intelligent shifting with collision detection
        const shiftedNodes = nodesToShift.map((nodeToShift, index) => {
          let newX = nodeToShift.position.x - baseShiftDistance
          
          // Check for collisions with other shifted nodes
          let hasCollision = true
          let attempts = 0
          const maxAttempts = 10
          
          while (hasCollision && attempts < maxAttempts) {
            hasCollision = false
            
            // Check collision with already processed shifted nodes
            for (let i = 0; i < index; i++) {
              const otherShiftedNode = nodesToShift[i]
              const otherNewX = otherShiftedNode.position.x - baseShiftDistance - (i * 50)
              
              const currentNodeLeft = newX - 65
              const currentNodeRight = newX + 65
              const otherNodeLeft = otherNewX - 65
              const otherNodeRight = otherNewX + 65
              
              const yDifference = Math.abs(nodeToShift.position.y - otherShiftedNode.position.y)
              
              if (yDifference < 100 && 
                  currentNodeRight > otherNodeLeft && currentNodeLeft < otherNodeRight) {
                newX -= 150
                hasCollision = true
                break
              }
            }
            
            // Check collision with non-shifting nodes
            nodesNotToShift.forEach(staticNode => {
              const staticNodeLeft = staticNode.position.x - 65
              const staticNodeRight = staticNode.position.x + 65
              const currentNodeLeft = newX - 65
              const currentNodeRight = newX + 65
              
              const yDifference = Math.abs(nodeToShift.position.y - staticNode.position.y)
              
              if (yDifference < 100 && 
                  currentNodeRight > staticNodeLeft && currentNodeLeft < staticNodeRight) {
                newX -= 150
                hasCollision = true
              }
            })
            
            attempts++
          }
          
          return {
            ...nodeToShift,
            position: {
              ...nodeToShift.position,
              x: newX
            }
          }
        })

        // Combine all nodes: non-shifted + shifted + new detail nodes
        return [...nodesNotToShift, ...shiftedNodes, ...newNodes]
      })
      
      setEdges(prevEdges => [...prevEdges, ...newEdges])
      
      // Mark this node as expanded (fix Set spread issue)
      setExpandedNodes(prev => new Set(Array.from(prev).concat(nodeId)))
    }
  }

  // Calculate impact of value changes throughout the cycle
  const calculateImpact = (nodeId: string, newAmount: number) => {
    const impacts: { nodeId: string, nodeName: string, oldAmount: number, newAmount: number, change: number, changePercent: number }[] = []
    
    // Find the original node data
    const originalNode = initialNodes.find(n => n.id === nodeId)
    if (!originalNode) return impacts
    
    const originalData = getOriginalNodeData(originalNode.data?.label?.split('\n')[0] || '')
    if (!originalData) return impacts
    
    const changeRatio = newAmount / originalData.amount
    const changeDelta = newAmount - originalData.amount
    
    // Add the primary change
    impacts.push({
      nodeId: nodeId,
      nodeName: originalData.name,
      oldAmount: originalData.amount,
      newAmount: newAmount,
      change: changeDelta,
      changePercent: ((changeRatio - 1) * 100)
    })
    
    // Calculate downstream impacts based on relationships
    const downstreamImpacts = getDownstreamImpacts(originalData.name, changeRatio, changeDelta)
    impacts.push(...downstreamImpacts)
    
    return impacts
  }

  // Get original node data for calculations
  const getOriginalNodeData = (nodeName: string) => {
    const nodeMap: Record<string, { name: string, amount: number, unit: string }> = {
      'Steel rod': { name: 'Steel rod', amount: 5.2, unit: 'kg' },
      'Truck transport': { name: 'Truck transport', amount: 52, unit: 'tkm' },
      'Natural gas': { name: 'Natural gas', amount: 8.3, unit: 'm³' },
      'Electricity': { name: 'Electricity', amount: 15.5, unit: 'kWh' },
      'Cutting oil': { name: 'Cutting oil', amount: 2.8, unit: 'L' },
      'Threading tools': { name: 'Threading tools', amount: 2, unit: 'pieces' }
    }
    return nodeMap[nodeName]
  }

  // Calculate how changes affect downstream processes
  const getDownstreamImpacts = (changedNodeName: string, changeRatio: number, changeDelta: number) => {
    const impacts: { nodeId: string, nodeName: string, oldAmount: number, newAmount: number, change: number, changePercent: number }[] = []
    
    // Define process relationships and impact factors
    const relationships: Record<string, { affects: string, factor: number, oldAmount: number, unit: string }[]> = {
      'Steel rod': [
        { affects: 'CO₂ emissions', factor: 0.4, oldAmount: 2.1, unit: 'kg CO₂' },
        { affects: 'Energy consumption', factor: 0.6, oldAmount: 12, unit: 'kWh' },
        { affects: 'Cutting oil usage', factor: 0.2, oldAmount: 2.8, unit: 'L' }
      ],
      'Electricity': [
        { affects: 'CO₂ emissions', factor: 0.5, oldAmount: 7.8, unit: 'kg CO₂' },
        { affects: 'Manufacturing efficiency', factor: 0.3, oldAmount: 85, unit: '%' }
      ],
      'Natural gas': [
        { affects: 'Heat treatment quality', factor: 0.4, oldAmount: 95, unit: '%' },
        { affects: 'Methane emissions', factor: 0.15, oldAmount: 0.12, unit: 'kg CH₄' }
      ],
      'Truck transport': [
        { affects: 'Logistics CO₂', factor: 0.22, oldAmount: 11.2, unit: 'kg CO₂' },
        { affects: 'Delivery time', factor: -0.1, oldAmount: 24, unit: 'hours' }
      ],
      'Cutting oil': [
        { affects: 'Tool life', factor: 0.3, oldAmount: 500, unit: 'bolts/tool' },
        { affects: 'VOC emissions', factor: 0.5, oldAmount: 0.02, unit: 'kg VOC' }
      ],
      'Threading tools': [
        { affects: 'Production rate', factor: 0.25, oldAmount: 50, unit: 'bolts/hour' },
        { affects: 'Quality score', factor: 0.15, oldAmount: 98, unit: '%' }
      ]
    }
    
    const nodeRelationships = relationships[changedNodeName] || []
    
    nodeRelationships.forEach((rel, index) => {
      const impactChange = changeDelta * rel.factor
      const newAmount = rel.oldAmount + impactChange
      
      impacts.push({
        nodeId: `impact-${changedNodeName}-${index}`,
        nodeName: rel.affects,
        oldAmount: rel.oldAmount,
        newAmount: newAmount,
        change: impactChange,
        changePercent: (impactChange / rel.oldAmount) * 100
      })
    })
    
    return impacts
  }

  // Save modified values and show impact analysis
  const saveNodeValue = (nodeId: string, newAmount: number, unit: string) => {
    setModifiedValues(prev => ({
      ...prev,
      [nodeId]: { amount: newAmount, unit }
    }))
    
    // Update the node's display
    setNodes(prevNodes => prevNodes.map(node => {
      if (node.id === nodeId) {
        const nodeName = node.data?.label?.split('\n')[0] || ''
        return {
          ...node,
          data: {
            ...node.data,
            label: `${nodeName}\n${newAmount} ${unit}`,
          },
          style: {
            ...node.style,
            border: '3px solid #ef4444', // Red border to indicate modified
            background: '#fef2f2' // Light red background
          }
        }
      }
      return node
    }))
    
    setEditingFlowNode(null)
    setShowImpactAnalysis(true)
  }

  const [newInput, setNewInput] = useState({
    name: '',
    category: 'Material',
    amount: 0,
    unit: 'kg',
    description: ''
  })
  const [isAIFilling, setIsAIFilling] = useState(false)
  const [aiProgress, setAiProgress] = useState(0)

  // Emission factors database (simplified for demo)
  const emissionFactors: Record<string, Array<{
    output: string
    factor: number
    unit: string
    type: 'product' | 'emission' | 'waste'
    description: string
  }>> = {
    'Electricity': [
      { output: 'Carbon dioxide', factor: 0.5, unit: 'kg CO₂/kWh', type: 'emission', description: 'CO₂ emissions from electricity generation' },
      { output: 'Sulfur dioxide', factor: 0.002, unit: 'kg SO₂/kWh', type: 'emission', description: 'SO₂ emissions from fossil fuel combustion' },
      { output: 'Nitrogen oxides', factor: 0.001, unit: 'kg NOₓ/kWh', type: 'emission', description: 'NOₓ emissions from combustion processes' }
    ],
    'Natural gas': [
      { output: 'Carbon dioxide', factor: 2.0, unit: 'kg CO₂/m³', type: 'emission', description: 'Direct CO₂ emissions from natural gas combustion' },
      { output: 'Methane', factor: 0.01, unit: 'kg CH₄/m³', type: 'emission', description: 'Methane leakage during extraction and transport' },
      { output: 'Heat energy', factor: 35.3, unit: 'MJ/m³', type: 'product', description: 'Thermal energy from gas combustion' }
    ],
    'Steel': [
      { output: 'Carbon dioxide', factor: 2.3, unit: 'kg CO₂/kg steel', type: 'emission', description: 'CO₂ from steel production process' },
      { output: 'Slag', factor: 0.15, unit: 'kg slag/kg steel', type: 'waste', description: 'Steel production slag waste' },
      { output: 'Finished steel product', factor: 0.95, unit: 'kg product/kg input', type: 'product', description: 'Finished steel output' }
    ],
    'Cement': [
      { output: 'Carbon dioxide', factor: 0.9, unit: 'kg CO₂/kg cement', type: 'emission', description: 'CO₂ from calcination and fuel combustion' },
      { output: 'Particulate matter', factor: 0.02, unit: 'kg PM/kg cement', type: 'emission', description: 'Dust emissions from cement production' },
      { output: 'Finished cement', factor: 1.0, unit: 'kg cement/kg input', type: 'product', description: 'Final cement product' }
    ],
    'Plastic resin': [
      { output: 'Carbon dioxide', factor: 1.8, unit: 'kg CO₂/kg plastic', type: 'emission', description: 'CO₂ from plastic polymerization' },
      { output: 'Volatile organic compounds', factor: 0.05, unit: 'kg VOC/kg plastic', type: 'emission', description: 'VOC emissions during processing' },
      { output: 'Plastic product', factor: 0.98, unit: 'kg product/kg input', type: 'product', description: 'Finished plastic product' }
    ],
    'Steel rod': [
      { output: 'Carbon dioxide', factor: 1.2, unit: 'kg CO₂/kg rod', type: 'emission', description: 'CO₂ from steel rod manufacturing' },
      { output: 'Metal shavings', factor: 0.15, unit: 'kg waste/kg rod', type: 'waste', description: 'Metal waste from machining steel rod' },
      { output: 'Machined steel rod', factor: 0.85, unit: 'kg product/kg rod', type: 'product', description: 'Steel rod ready for bolt production' }
    ],
    'Cutting oil': [
      { output: 'Volatile organic compounds', factor: 0.1, unit: 'g VOC/L oil', type: 'emission', description: 'VOC emissions from cutting oil evaporation' },
      { output: 'Used cutting oil', factor: 0.8, unit: 'L waste/L oil', type: 'waste', description: 'Contaminated cutting oil requiring disposal' },
      { output: 'Heat removal capacity', factor: 2.5, unit: 'MJ cooling/L oil', type: 'product', description: 'Heat removal during machining operations' }
    ],
    'Threading tools': [
      { output: 'Tool wear particles', factor: 0.001, unit: 'kg particles/tool', type: 'waste', description: 'Metal particles from tool wear' },
      { output: 'Carbide dust', factor: 0.0005, unit: 'kg dust/tool', type: 'waste', description: 'Carbide particles from tool degradation' },
      { output: 'Threading capacity', factor: 500, unit: 'bolts/tool', type: 'product', description: 'Number of bolts that can be threaded per tool' }
    ],
    'Truck transport': [
      { output: 'Carbon dioxide', factor: 0.12, unit: 'kg CO₂/tkm', type: 'emission', description: 'CO₂ emissions from diesel truck transport' },
      { output: 'Nitrogen oxides', factor: 0.002, unit: 'kg NOₓ/tkm', type: 'emission', description: 'NOₓ emissions from diesel combustion' },
      { output: 'Particulate matter', factor: 0.0001, unit: 'kg PM/tkm', type: 'emission', description: 'PM emissions from truck exhaust' },
      { output: 'Material delivery', factor: 1.0, unit: 'tkm service/tkm', type: 'product', description: 'Transportation service provided' }
    ],
    'Rail transport': [
      { output: 'Carbon dioxide', factor: 0.04, unit: 'kg CO₂/tkm', type: 'emission', description: 'CO₂ emissions from rail transport (electric/diesel)' },
      { output: 'Sulfur dioxide', factor: 0.0003, unit: 'kg SO₂/tkm', type: 'emission', description: 'SO₂ emissions from rail transport' },
      { output: 'Noise pollution', factor: 0.1, unit: 'dB·km/tkm', type: 'emission', description: 'Noise impact from rail operations' },
      { output: 'Bulk material delivery', factor: 1.0, unit: 'tkm service/tkm', type: 'product', description: 'Efficient bulk transportation service' }
    ],
    'Sea transport': [
      { output: 'Carbon dioxide', factor: 0.015, unit: 'kg CO₂/tkm', type: 'emission', description: 'CO₂ emissions from marine fuel combustion' },
      { output: 'Sulfur dioxide', factor: 0.0005, unit: 'kg SO₂/tkm', type: 'emission', description: 'SO₂ emissions from marine heavy fuel oil' },
      { output: 'Marine pollutants', factor: 0.00001, unit: 'kg pollutants/tkm', type: 'emission', description: 'Ballast water and oil discharge impacts' },
      { output: 'International shipping', factor: 1.0, unit: 'tkm service/tkm', type: 'product', description: 'Long-distance maritime transport service' }
    ]
  }

  // AI suggested inputs for steel bolt manufacturing
  const aiSuggestedInputs = [
    { name: 'Steel rod', amount: 5.2, unit: 'kg', description: 'AI suggests 5.2kg for 1000 M8 bolts production' },
    { name: 'Electricity', amount: 15.5, unit: 'kWh', description: 'AI estimates 15.5kWh for machining operations' },
    { name: 'Cutting oil', amount: 2.8, unit: 'L', description: 'AI calculates 2.8L for threading and cutting' },
    { name: 'Truck transport', amount: 52, unit: 'tkm', description: 'AI estimates 52 tkm for steel rod delivery (500km)' },
    { name: 'Threading tools', amount: 2, unit: 'pieces', description: 'AI suggests 2 tools for production run' },
    { name: 'Natural gas', amount: 8.3, unit: 'm³', description: 'AI estimates 8.3m³ for heating processes' }
  ]

  // AI auto-fill function with simulation (preserves existing inputs)
  const handleAIAutoFill = async () => {
    setIsAIFilling(true)
    setAiProgress(0)
    
    // Get existing input names to avoid duplicates
    const existingInputNames = processInputs.map(input => input.name)
    
    // Filter AI suggestions to only include inputs not already added
    const newSuggestions = aiSuggestedInputs.filter(suggestion => 
      !existingInputNames.includes(suggestion.name)
    )
    
    if (newSuggestions.length === 0) {
      // All suggestions already exist
      setIsAIFilling(false)
      setAiProgress(0)
      return
    }
    
    // Simulate AI processing with progress for new inputs only
    for (let i = 0; i < newSuggestions.length; i++) {
      await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 400)) // Random delay 800-1200ms
      
      const suggestion = newSuggestions[i]
      const input = {
        id: Date.now().toString() + i,
        name: suggestion.name,
        category: suggestion.name.includes('transport') ? 'Transportation' : 
                 suggestion.name.includes('Electricity') || suggestion.name.includes('Natural gas') ? 'Energy' : 'Material',
        amount: suggestion.amount,
        unit: suggestion.unit,
        description: suggestion.description
      }
      
      // Add input progressively while keeping existing inputs
      setProcessInputs(prev => {
        const updated = [...prev, input]
        // Calculate outputs for all inputs so far
        const calculatedOutputs = calculateOutputs(updated)
        setProcessOutputs(calculatedOutputs)
        return updated
      })
      
      // Update progress
      setAiProgress(((i + 1) / newSuggestions.length) * 100)
    }
    
    // Finish AI processing
    setTimeout(() => {
      setIsAIFilling(false)
      setAiProgress(0)
    }, 500)
  }

  // Function to calculate outputs based on inputs
  const calculateOutputs = (inputs: typeof processInputs) => {
    const calculatedOutputs: typeof processOutputs = []
    
    inputs.forEach(input => {
      const factors = emissionFactors[input.name] || []
      factors.forEach(factor => {
        const outputAmount = input.amount * factor.factor
        if (outputAmount > 0) {
          calculatedOutputs.push({
            id: `${input.id}-${factor.output.replace(/\s+/g, '-').toLowerCase()}`,
            name: factor.output,
            category: factor.type === 'emission' ? 'Environmental emission' : 
                     factor.type === 'product' ? 'Product' : 'Waste',
            amount: parseFloat(outputAmount.toFixed(4)),
            unit: factor.unit.split('/')[0], // Extract unit before '/'
            type: factor.type,
            description: factor.description
          })
        }
      })
    })
    
    // Calculate final steel bolt production based on steel rod input
    const steelRodInput = inputs.find(input => input.name === 'Steel rod')
    if (steelRodInput) {
      // Assume 1 kg of steel rod produces approximately 200 M8 bolts (5g each)
      const boltCount = Math.floor((steelRodInput.amount * 1000) / 5) // Convert kg to grams, divide by 5g per bolt
      calculatedOutputs.push({
        id: `final-product-steel-bolt`,
        name: 'Steel Bolt (M8)',
        category: 'Final Product',
        amount: boltCount,
        unit: 'pieces',
        type: 'product',
        description: `Final steel bolts produced from ${steelRodInput.amount}kg steel rod`
      })
    }
    
    return calculatedOutputs
  }

  // Add input function
  const addInput = () => {
    if (newInput.name && newInput.amount > 0) {
      const input = {
        id: Date.now().toString(),
        ...newInput
      }
      const updatedInputs = [...processInputs, input]
      setProcessInputs(updatedInputs)
      
      // Automatically calculate and update outputs
      const calculatedOutputs = calculateOutputs(updatedInputs)
      setProcessOutputs(calculatedOutputs)
      
      // Reset form
      setNewInput({
        name: '',
        category: 'Material',
        amount: 0,
        unit: 'kg',
        description: ''
      })
    }
  }

  // Remove input function
  const removeInput = (inputId: string) => {
    const updatedInputs = processInputs.filter(input => input.id !== inputId)
    setProcessInputs(updatedInputs)
    
    // Recalculate outputs
    const calculatedOutputs = calculateOutputs(updatedInputs)
    setProcessOutputs(calculatedOutputs)
  }

  const filteredTree = useMemo(() => {
    if (!searchTerm) return editableFileTree
    
    const filterNode = (node: FileTreeNode): FileTreeNode | null => {
      const matchesSearch = node.name.toLowerCase().includes(searchTerm.toLowerCase())
      
      if (node.type === 'file') {
        return matchesSearch ? node : null
      }
      
      const filteredChildren = node.children?.map(filterNode).filter(Boolean) as FileTreeNode[] || []
      
      if (matchesSearch || filteredChildren.length > 0) {
        return {
          ...node,
          children: filteredChildren
        }
      }
      
      return null
    }
    
    return editableFileTree.map(filterNode).filter(Boolean) as FileTreeNode[]
  }, [editableFileTree, searchTerm])

  // Debounced location search
  React.useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (locationSearch) {
        searchLocations(locationSearch)
      }
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [locationSearch])

  // Click outside handler for location dropdown
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element
      if (!target.closest('.location-search-container')) {
        setShowLocationDropdown(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const toggleFolder = (path: string) => {
    const newExpanded = new Set(expandedFolders)
    if (newExpanded.has(path)) {
      newExpanded.delete(path)
    } else {
      newExpanded.add(path)
    }
    setExpandedFolders(newExpanded)
  }

  const formatJson = (obj: any): string => {
    try {
      return JSON.stringify(obj, null, 2)
    } catch {
      return String(obj)
    }
  }

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  // Location search function
  const searchLocations = async (query: string) => {
    if (query.length < 2) {
      setLocationResults([])
      return
    }

    setIsLoadingLocations(true)
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5&addressdetails=1`
      )
      const data = await response.json()
      setLocationResults(data)
      setShowLocationDropdown(true)
    } catch (error) {
      console.error('Error searching locations:', error)
      setLocationResults([])
    }
    setIsLoadingLocations(false)
  }

  const selectLocation = (location: any) => {
    const locationString = location.display_name
    setProcessDetails(prev => ({ 
      ...prev, 
      location: locationString,
      geoDescription: `Coordinates: ${location.lat}, ${location.lon}\nType: ${location.type || 'Unknown'}\nCountry: ${location.address?.country || 'Unknown'}`
    }))
    setLocationSearch(locationString)
    setShowLocationDropdown(false)
    setLocationResults([])
  }

  // Editing functions
  const findNodeByPath = (tree: FileTreeNode[], path: string): FileTreeNode | null => {
    for (const node of tree) {
      if (node.path === path) return node
      if (node.children) {
        const found = findNodeByPath(node.children, path)
        if (found) return found
      }
    }
    return null
  }

  const updateNodeInTree = (tree: FileTreeNode[], path: string, updater: (node: FileTreeNode) => FileTreeNode): FileTreeNode[] => {
    return tree.map(node => {
      if (node.path === path) {
        return updater(node)
      }
      if (node.children) {
        return {
          ...node,
          children: updateNodeInTree(node.children, path, updater)
        }
      }
      return node
    })
  }

  const deleteNodeFromTree = (tree: FileTreeNode[], path: string): FileTreeNode[] => {
    return tree.filter(node => {
      if (node.path === path) return false
      if (node.children) {
        node.children = deleteNodeFromTree(node.children, path)
      }
      return true
    })
  }

  const addNodeToTree = (tree: FileTreeNode[], parentPath: string, newNode: FileTreeNode): FileTreeNode[] => {
    if (parentPath === '') {
      return [...tree, newNode]
    }
    
    return tree.map(node => {
      if (node.path === parentPath && node.children) {
        return {
          ...node,
          children: [...node.children, newNode]
        }
      }
      if (node.children) {
        return {
          ...node,
          children: addNodeToTree(node.children, parentPath, newNode)
        }
      }
      return node
    })
  }

  const handleRightClick = (event: React.MouseEvent, node: FileTreeNode) => {
    event.preventDefault()
    event.stopPropagation()
    setContextMenu({
      x: event.clientX,
      y: event.clientY,
      node
    })
  }

  const handleAddFolder = (parentPath: string) => {
    setShowAddModal({ type: 'folder', parentPath })
    setContextMenu(null)
  }

  const handleAddFile = (parentPath: string) => {
    // Determine category based on parent path
    const category = parentPath.toLowerCase().includes('process') ? 'process' : 'general'
    setShowAddModal({ type: 'file', parentPath, category })
    setContextMenu(null)
  }

  const handleDelete = (path: string) => {
    setEditableFileTree(prev => deleteNodeFromTree(prev, path))
    setContextMenu(null)
    if (selectedFile?.path === path) {
      setSelectedFile(null)
    }
  }

  const handleRename = (node: FileTreeNode) => {
    setEditingNode(node.path)
    setEditingName(node.name)
    setContextMenu(null)
  }

  const confirmRename = (path: string) => {
    if (editingName.trim()) {
      setEditableFileTree(prev => updateNodeInTree(prev, path, node => ({
        ...node,
        name: editingName.trim()
      })))
    }
    setEditingNode(null)
    setEditingName('')
  }

  const generateUUID = () => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0
      const v = c == 'x' ? r : (r & 0x3 | 0x8)
      return v.toString(16)
    })
  }

  const confirmAdd = () => {
    if (!showAddModal) return

    let itemName = ''
    let content: any = {}

    if (showAddModal.category === 'process' && showAddModal.type === 'file') {
      // Process creation
      if (!processForm.processName.trim() || !processForm.flowName.trim()) return
      
      itemName = processForm.processName.trim()
      const processUUID = generateUUID()
      const currentTime = new Date().toISOString()
      
      content = {
        '@type': 'Process',
        name: processForm.processName.trim(),
        description: `Process created in database viewer`,
        version: '1.0.0',
        uuid: processUUID,
        lastChange: currentTime,
        category: showAddModal.parentPath || 'Processes',
        processType: 'UNIT_PROCESS',
        exchanges: [
          {
            '@type': 'Exchange',
            flow: {
              '@type': 'Flow',
              name: processForm.flowName.trim(),
              flowType: 'PRODUCT_FLOW'
            },
            flowProperty: processForm.referenceFlowProperty,
            amount: 1.0,
            isQuantitativeReference: true
          }
        ],
        referenceFlowProperty: processForm.referenceFlowProperty,
        // Initialize empty fields for editing
        time: {
          startDate: '',
          endDate: '',
          description: ''
        },
        geography: {
          location: '',
          description: ''
        },
        technology: {
          description: ''
        },
        dataQuality: {
          processSchema: '',
          dataQualityEntry: '',
          flowSchema: '',
          socialSchema: ''
        },
        createdInViewer: true
      }
    } else {
      // Regular file/folder creation
      if (!newItemName.trim()) return
      
      itemName = newItemName.trim()
      content = showAddModal.type === 'folder' 
        ? undefined 
        : {
            '@type': showAddModal.type === 'file' ? 'Flow' : undefined,
            name: newItemName.trim(),
            description: `New ${showAddModal.type} created in database viewer`,
            category: showAddModal.parentPath || 'Root'
          }
    }

    const newPath = showAddModal.parentPath 
      ? `${showAddModal.parentPath}/${itemName}` 
      : itemName
    
    const newNode: FileTreeNode = {
      name: itemName,
      type: showAddModal.type,
      path: newPath,
      ...(showAddModal.type === 'folder' 
        ? { children: [] } 
        : { content }
      )
    }

    setEditableFileTree(prev => addNodeToTree(prev, showAddModal.parentPath, newNode))
    
    // Auto-expand parent folder
    if (showAddModal.parentPath) {
      setExpandedFolders(prev => {
        const newSet = new Set(prev)
        newSet.add(showAddModal.parentPath)
        return newSet
      })
    }

    // Reset forms
    setShowAddModal(null)
    setNewItemName('')
    setProcessForm({
      processName: '',
      flowName: '',
      referenceFlowProperty: 'Mass'
    })
  }

  const handleProcessSelect = (node: FileTreeNode) => {
    setSelectedFile(node)
    
    if (node.content && node.content['@type'] === 'Process') {
      // Initialize process details form with existing data
      const locationValue = node.content.geography?.location || ''
      setProcessDetails({
        name: node.content.name || '',
        description: node.content.description || '',
        version: node.content.version || '',
        uuid: node.content.uuid || '',
        lastChange: node.content.lastChange || '',
        startDate: node.content.time?.startDate || '',
        endDate: node.content.time?.endDate || '',
        timeDescription: node.content.time?.description || '',
        location: locationValue,
        geoDescription: node.content.geography?.description || '',
        technologyDescription: node.content.technology?.description || '',
        processSchema: node.content.dataQuality?.processSchema || '',
        dataQualityEntry: node.content.dataQuality?.dataQualityEntry || '',
        flowSchema: node.content.dataQuality?.flowSchema || '',
        socialSchema: node.content.dataQuality?.socialSchema || ''
      })
      setLocationSearch(locationValue)
      setIsEditingProcess(false)
    }
  }

  const saveProcessDetails = () => {
    if (!selectedFile) return

    const updatedContent = {
      ...selectedFile.content,
      name: processDetails.name,
      description: processDetails.description,
      version: processDetails.version,
      uuid: processDetails.uuid,
      lastChange: new Date().toISOString(),
      time: {
        startDate: processDetails.startDate,
        endDate: processDetails.endDate,
        description: processDetails.timeDescription
      },
      geography: {
        location: processDetails.location,
        description: processDetails.geoDescription
      },
      technology: {
        description: processDetails.technologyDescription
      },
      dataQuality: {
        processSchema: processDetails.processSchema,
        dataQualityEntry: processDetails.dataQualityEntry,
        flowSchema: processDetails.flowSchema,
        socialSchema: processDetails.socialSchema
      }
    }

    // Update the file tree
    setEditableFileTree(prev => updateNodeInTree(prev, selectedFile.path, node => ({
      ...node,
      name: processDetails.name || node.name,
      content: updatedContent
    })))

    // Update selected file
    setSelectedFile(prev => prev ? { ...prev, content: updatedContent, name: processDetails.name || prev.name } : null)
    setIsEditingProcess(false)
  }

  const getIconForFolder = (folderName: string, isExpanded: boolean) => {
    const IconComponent = isExpanded ? FolderOpen : Folder
    
    switch (folderName) {
      case 'Projects':
        return <IconComponent className="w-4 h-4 mr-2 text-purple-600" />
      case 'Product systems':
        return <IconComponent className="w-4 h-4 mr-2 text-green-600" />
      case 'Processes':
        return <IconComponent className="w-4 h-4 mr-2 text-orange-600" />
      case 'Flows':
        return <IconComponent className="w-4 h-4 mr-2 text-blue-600" />
      case 'Elementary flows':
        return <IconComponent className="w-4 h-4 mr-2 text-cyan-500" />
      case 'EPDs':
        return <IconComponent className="w-4 h-4 mr-2 text-teal-600" />
      case 'Results':
        return <IconComponent className="w-4 h-4 mr-2 text-yellow-600" />
      case 'Indicators and parameters':
        return <IconComponent className="w-4 h-4 mr-2 text-indigo-600" />
      case 'Background data':
        return <IconComponent className="w-4 h-4 mr-2 text-gray-600" />
      case 'air':
        return <IconComponent className="w-4 h-4 mr-2 text-sky-500" />
      case 'indoor':
        return <IconComponent className="w-4 h-4 mr-2 text-gray-500" />
      case 'Emissions to air':
        return <IconComponent className="w-4 h-4 mr-2 text-blue-500" />
      case 'Emissions to water':
        return <IconComponent className="w-4 h-4 mr-2 text-cyan-500" />
      case 'Emissions to soil':
        return <IconComponent className="w-4 h-4 mr-2 text-amber-600" />
      case 'high population density':
        return <IconComponent className="w-4 h-4 mr-2 text-red-500" />
      case 'Flow properties':
        return <IconComponent className="w-4 h-4 mr-2 text-blue-400" />
      case 'Unit groups':
        return <IconComponent className="w-4 h-4 mr-2 text-green-400" />
      case 'Locations':
        return <IconComponent className="w-4 h-4 mr-2 text-red-400" />
      case 'Actors':
        return <IconComponent className="w-4 h-4 mr-2 text-purple-400" />
      case 'Sources':
        return <IconComponent className="w-4 h-4 mr-2 text-orange-400" />
      case 'Impact assessment methods':
        return <IconComponent className="w-4 h-4 mr-2 text-pink-500" />
      case 'Parameters':
        return <IconComponent className="w-4 h-4 mr-2 text-indigo-400" />
      default:
        return <IconComponent className="w-4 h-4 mr-2 text-gray-500" />
    }
  }

  const getFileIcon = (node: FileTreeNode) => {
    // Handle Derby database files
    if (node.content && node.content.binaryFile) {
      return <Database className="w-4 h-4 mr-2 text-blue-600 flex-shrink-0" />
    }
    
    if (node.content && node.content['@type']) {
      switch (node.content['@type']) {
        case 'Flow':
          return <div className="w-2 h-2 rounded-full bg-blue-500 mr-4 ml-2 flex-shrink-0"></div>
        case 'Process':
          return <div className="w-2 h-2 rounded-full bg-orange-500 mr-4 ml-2 flex-shrink-0"></div>
        case 'Project':
          return <div className="w-2 h-2 rounded-full bg-purple-500 mr-4 ml-2 flex-shrink-0"></div>
        case 'ProductSystem':
          return <div className="w-2 h-2 rounded-full bg-green-500 mr-4 ml-2 flex-shrink-0"></div>
        default:
          return <div className="w-2 h-2 rounded-full bg-gray-400 mr-4 ml-2 flex-shrink-0"></div>
      }
    }
    
    // Check for Derby file extensions
    if (node.name.includes('.dat') || node.name.includes('seg0')) {
      return <Database className="w-4 h-4 mr-2 text-green-600 flex-shrink-0" />
    } else if (node.name.includes('.log')) {
      return <File className="w-4 h-4 mr-2 text-orange-600 flex-shrink-0" />
    } else if (node.name.includes('.properties')) {
      return <File className="w-4 h-4 mr-2 text-purple-600 flex-shrink-0" />
    }
    
    return <File className="w-4 h-4 mr-2 text-gray-500 flex-shrink-0" />
  }

  const renderTreeNode = (node: FileTreeNode, level: number = 0) => {
    const isExpanded = expandedFolders.has(node.path)
    const paddingLeft = level * 16
    const isEditing = editingNode === node.path

    return (
      <div key={node.path}>
        <div
          className={`flex items-center py-1 px-2 hover:bg-gray-100 cursor-pointer text-sm select-none relative group ${
            selectedFile?.path === node.path ? 'bg-blue-100 text-blue-800' : 'text-gray-700'
          }`}
          style={{ paddingLeft: paddingLeft + 8 }}
          onClick={() => {
            if (isEditing) return
            if (node.type === 'folder') {
              toggleFolder(node.path)
            } else {
              if (node.content && node.content['@type'] === 'Process') {
                handleProcessSelect(node)
              } else {
                setSelectedFile(node)
              }
            }
          }}
          onContextMenu={(e) => handleRightClick(e, node)}
        >
          {node.type === 'folder' ? (
            <>
              <div className="flex-shrink-0">
                {isExpanded ? (
                  <ChevronDown className="w-3 h-3 mr-1 text-gray-500" />
                ) : (
                  <ChevronRight className="w-3 h-3 mr-1 text-gray-500" />
                )}
              </div>
              {getIconForFolder(node.name, isExpanded)}
            </>
          ) : (
            <>
              <div className="w-4 h-4 mr-1 flex-shrink-0" />
              {getFileIcon(node)}
            </>
          )}
          
          {isEditing ? (
            <input
              value={editingName}
              onChange={(e) => setEditingName(e.target.value)}
              onBlur={() => confirmRename(node.path)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') confirmRename(node.path)
                if (e.key === 'Escape') {
                  setEditingNode(null)
                  setEditingName('')
                }
              }}
              className="flex-1 min-w-0 bg-white border border-blue-500 rounded px-1 py-0.5 text-xs text-gray-900"
              autoFocus
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <span className="truncate flex-1 min-w-0">{node.name}</span>
          )}
          
          {!isEditing && (
            <>
              {node.type === 'folder' && node.children && node.children.length > 0 && (
                <span className="text-xs text-gray-400 ml-2 flex-shrink-0">
                  ({node.children.length})
                </span>
              )}
              
              {/* Action buttons - shown on hover */}
              <div className="opacity-0 group-hover:opacity-100 flex items-center ml-2 flex-shrink-0">
                {node.type === 'folder' && (
                  <>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleAddFolder(node.path)
                      }}
                      className="p-1 hover:bg-gray-200 rounded text-gray-500 hover:text-gray-700"
                      title="Add folder"
                    >
                      <FolderPlus className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleAddFile(node.path)
                      }}
                      className="p-1 hover:bg-gray-200 rounded text-gray-500 hover:text-gray-700"
                      title="Add file"
                    >
                      <FilePlus className="w-3 h-3" />
                    </button>
                  </>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleRename(node)
                  }}
                  className="p-1 hover:bg-gray-200 rounded text-gray-500 hover:text-gray-700"
                  title="Rename"
                >
                  <Edit3 className="w-3 h-3" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleDelete(node.path)
                  }}
                  className="p-1 hover:bg-red-200 rounded text-gray-500 hover:text-red-700"
                  title="Delete"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </>
          )}
        </div>
        
        {node.type === 'folder' && isExpanded && node.children && node.children.length > 0 && (
          <div>
            {node.children
              .sort((a, b) => {
                if (a.type !== b.type) {
                  return a.type === 'folder' ? -1 : 1
                }
                return a.name.localeCompare(b.name)
              })
              .map(child => renderTreeNode(child, level + 1))}
          </div>
        )}
      </div>
    )
  }

  const containerClasses = inline 
    ? "bg-white flex flex-col h-screen" 
    : "fixed inset-0 bg-white z-50 flex flex-col"

  return (
    <div 
      className={containerClasses}
      onClick={() => setContextMenu(null)}
    >
      {/* Header - Only show in non-inline mode */}
      {!inline && (
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center space-x-4">
            <Database className="w-6 h-6 text-blue-600" />
            <div>
              <h1 className="text-lg font-semibold text-gray-900">{file.name.replace('.zolca', '')}</h1>
              <p className="text-sm text-gray-500">OpenLCA Database</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={() => copyToClipboard(formatJson(selectedFile?.content || database))}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              title="Copy to clipboard"
            >
              <Copy className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <div className="w-80 border-r border-gray-200 flex flex-col bg-gray-50">
          {/* Search */}
          <div className="p-4 border-b border-gray-200 bg-white">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search database..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Database Name */}
          <div className="p-3 bg-white border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Database className="w-4 h-4 mr-2 text-blue-600" />
                <span className="text-sm font-medium text-gray-900 truncate">
                  {file.name.replace('.zolca', '')}
                </span>
              </div>
              {inline && (
                <button
                  onClick={() => copyToClipboard(formatJson(selectedFile?.content || database))}
                  className="p-1 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded transition-colors"
                  title="Copy to clipboard"
                >
                  <Copy className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* Toolbar */}
          <div className="p-2 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
            <span className="text-xs text-gray-600 font-medium">EXPLORER</span>
            <div className="flex space-x-1">
              <button
                onClick={() => handleAddFolder('')}
                className="p-1 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded transition-colors"
                title="New Folder"
              >
                <FolderPlus className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleAddFile('')}
                className="p-1 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded transition-colors"
                title="New File"
              >
                <FilePlus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Tree */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-2">
              {/* OpenLCA Database Info */}
              <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded text-xs">
                <div className="font-medium text-green-800 mb-1">OpenLCA Database (.zolca)</div>
                <div className="text-green-700">Categories: {fileTree.length}</div>
                <div className="text-green-700">Visible Items: {filteredTree.length}</div>
                <div className="text-green-700">Total Elements: {filteredTree.reduce((count, node) => count + (node.children ? node.children.length : 0), 0)}</div>
                <div className="text-green-600 text-xs mt-1">Structure matches OpenLCA software</div>
              </div>
              
              {filteredTree.length > 0 ? (
                filteredTree.map(node => renderTreeNode(node))
              ) : (
                <div className="text-center text-gray-500 py-8">
                  <Database className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                  <p className="text-sm">No items found</p>
                  <p className="text-xs mt-2">This is a Derby database archive</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {selectedFile ? (
            <>
              {selectedFile.content && selectedFile.content['@type'] === 'Process' ? (
                /* Process Tabs Header */
                <div className="border-b border-gray-200 bg-white">
                  <div className="px-6 py-3">
                    <div className="flex items-center space-x-2 mb-4">
                      {getFileIcon(selectedFile)}
                      <span className="text-lg font-semibold text-gray-900">{selectedFile.name}</span>
                      <span className="text-sm text-gray-500 bg-orange-100 px-2 py-1 rounded-full">
                        Process
                      </span>
                    </div>
                    <div className="flex space-x-1 overflow-x-auto">
                      <button
                        onClick={() => setActiveProcessTab('general')}
                        className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-all duration-200 ${
                          activeProcessTab === 'general'
                            ? 'bg-blue-600 text-white shadow-md'
                            : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                        }`}
                      >
                        General Information
                      </button>
                      <button
                        onClick={() => setActiveProcessTab('inputs-outputs')}
                        className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-all duration-200 ${
                          activeProcessTab === 'inputs-outputs'
                            ? 'bg-blue-600 text-white shadow-md'
                            : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                        }`}
                      >
                        Inputs/Outputs
                      </button>
                      <button
                        onClick={() => setActiveProcessTab('impact-report')}
                        className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-all duration-200 ${
                          activeProcessTab === 'impact-report'
                            ? 'bg-blue-600 text-white shadow-md'
                            : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                        }`}
                      >
                        Impact Report
                      </button>
                      <button
                        onClick={() => setActiveProcessTab('lcia-analysis')}
                        className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-all duration-200 ${
                          activeProcessTab === 'lcia-analysis'
                            ? 'bg-blue-600 text-white shadow-md'
                            : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                        }`}
                      >
                        LCIA Analysis
                      </button>
                      <button
                        onClick={() => setActiveProcessTab('report-export')}
                        className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-all duration-200 ${
                          activeProcessTab === 'report-export'
                            ? 'bg-blue-600 text-white shadow-md'
                            : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                        }`}
                      >
                        Report & Export
                      </button>
                      <button
                        onClick={() => setActiveProcessTab('process-flow')}
                        className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-all duration-200 ${
                          activeProcessTab === 'process-flow'
                            ? 'bg-blue-600 text-white shadow-md'
                            : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                        }`}
                      >
                        Process Flow
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* Regular File Header */
                <div className="px-6 py-3 border-b border-gray-200 bg-white">
                  <div className="flex items-center space-x-2">
                    {getFileIcon(selectedFile)}
                    <span className="text-sm font-medium text-gray-900">{selectedFile.name}</span>
                    <span className="text-xs text-gray-500">
                      {selectedFile.content?.['@type'] && `(${selectedFile.content['@type']})`}
                    </span>
                  </div>
                </div>
              )}
              
              <div className="flex-1 overflow-hidden">
                {selectedFile.content && selectedFile.content['@type'] === 'Process' ? (
                  /* Process Edit Form */
                  <div className="h-full overflow-auto bg-gradient-to-br from-gray-50 to-blue-50">
                    <div className="w-full space-y-8 p-6 pb-20">
                      {activeProcessTab === 'general' && (
                        <>
                          {/* Header with Edit/Save buttons */}
                      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 mb-2">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center space-x-4">
                            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center shadow-lg">
                              <Database className="w-6 h-6 text-white" />
                            </div>
                            <div>
                              <h2 className="text-2xl font-bold text-gray-900">Process Details</h2>
                              <p className="text-sm text-gray-600">Comprehensive process information and metadata</p>
                            </div>
                          </div>
                          <div className="space-x-3">
                          {isEditingProcess ? (
                            <>
                              <button
                                onClick={() => setIsEditingProcess(false)}
                                className="px-6 py-3 text-gray-600 hover:text-gray-800 transition-all duration-200 hover:bg-gray-100 rounded-xl font-medium"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={saveProcessDetails}
                                className="px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl hover:from-green-700 hover:to-green-800 transition-all duration-200 shadow-lg hover:shadow-xl font-medium flex items-center"
                              >
                                <Save className="w-4 h-4 mr-2" />
                                Save Changes
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => setIsEditingProcess(true)}
                              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-200 shadow-lg hover:shadow-xl font-medium flex items-center"
                            >
                              <Edit3 className="w-4 h-4 mr-2" />
                              Edit Process
                            </button>
                          )}
                          </div>
                        </div>
                      </div>

                      {/* General Information */}
                      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 hover:shadow-xl transition-shadow duration-300">
                        <div className="flex items-center mb-6">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center mr-4">
                            <Database className="w-5 h-5 text-white" />
                          </div>
                          <h3 className="text-xl font-semibold text-gray-900">General Information</h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div>
                            <label className="flex items-center text-sm font-semibold text-gray-800 mb-2">
                              <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
                              Name
                            </label>
                            {isEditingProcess ? (
                              <input
                                type="text"
                                value={processDetails.name}
                                onChange={(e) => setProcessDetails(prev => ({ ...prev, name: e.target.value }))}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
                              />
                            ) : (
                              <div className="bg-gray-50 rounded-lg px-4 py-3 border border-gray-200">
                                <p className="text-gray-900 font-medium">{processDetails.name || 'Not specified'}</p>
                              </div>
                            )}
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Version</label>
                            {isEditingProcess ? (
                              <input
                                type="text"
                                value={processDetails.version}
                                onChange={(e) => setProcessDetails(prev => ({ ...prev, version: e.target.value }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                              />
                            ) : (
                              <p className="text-gray-900 py-2">{processDetails.version || 'Not specified'}</p>
                            )}
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                            {isEditingProcess ? (
                              <textarea
                                value={processDetails.description}
                                onChange={(e) => setProcessDetails(prev => ({ ...prev, description: e.target.value }))}
                                rows={3}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                              />
                            ) : (
                              <p className="text-gray-900 py-2">{processDetails.description || 'Not specified'}</p>
                            )}
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">UUID</label>
                            <p className="text-gray-600 py-2 font-mono text-xs">{processDetails.uuid || 'Auto-generated'}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Last Change</label>
                            <p className="text-gray-600 py-2 text-sm">{processDetails.lastChange ? new Date(processDetails.lastChange).toLocaleString() : 'Not specified'}</p>
                          </div>
                        </div>
                      </div>

                      {/* Time */}
                      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 hover:shadow-xl transition-shadow duration-300">
                        <div className="flex items-center mb-6">
                          <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center mr-4">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </div>
                          <h3 className="text-xl font-semibold text-gray-900">Time</h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                            {isEditingProcess ? (
                              <input
                                type="date"
                                value={processDetails.startDate}
                                onChange={(e) => setProcessDetails(prev => ({ ...prev, startDate: e.target.value }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                              />
                            ) : (
                              <p className="text-gray-900 py-2">{processDetails.startDate || 'Not specified'}</p>
                            )}
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                            {isEditingProcess ? (
                              <input
                                type="date"
                                value={processDetails.endDate}
                                onChange={(e) => setProcessDetails(prev => ({ ...prev, endDate: e.target.value }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                              />
                            ) : (
                              <p className="text-gray-900 py-2">{processDetails.endDate || 'Not specified'}</p>
                            )}
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Time Description</label>
                            {isEditingProcess ? (
                              <textarea
                                value={processDetails.timeDescription}
                                onChange={(e) => setProcessDetails(prev => ({ ...prev, timeDescription: e.target.value }))}
                                rows={2}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                              />
                            ) : (
                              <p className="text-gray-900 py-2">{processDetails.timeDescription || 'Not specified'}</p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Geographic */}
                      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 hover:shadow-xl transition-shadow duration-300">
                        <div className="flex items-center mb-6">
                          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center mr-4">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                          </div>
                          <h3 className="text-xl font-semibold text-gray-900">Geographic</h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="relative">
                            <label className="flex items-center text-sm font-semibold text-gray-800 mb-2">
                              <span className="w-2 h-2 bg-purple-500 rounded-full mr-2"></span>
                              Location
                            </label>
                            {isEditingProcess ? (
                              <div className="relative location-search-container">
                                <div className="relative">
                                  <MapPin className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                                  <input
                                    type="text"
                                    value={locationSearch}
                                    onChange={(e) => {
                                      setLocationSearch(e.target.value)
                                      if (e.target.value.length === 0) {
                                        setShowLocationDropdown(false)
                                      }
                                    }}
                                    placeholder="Search for a location (city, country, region)..."
                                    className="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
                                    onFocus={() => {
                                      if (locationResults.length > 0) {
                                        setShowLocationDropdown(true)
                                      }
                                    }}
                                  />
                                  {isLoadingLocations && (
                                    <Loader2 className="absolute right-3 top-3 w-4 h-4 text-gray-400 animate-spin" />
                                  )}
                                </div>
                                
                                {/* Location Dropdown */}
                                {showLocationDropdown && locationResults.length > 0 && (
                                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl z-50 max-h-60 overflow-y-auto">
                                    {locationResults.map((location, index) => (
                                      <button
                                        key={index}
                                        onClick={() => selectLocation(location)}
                                        className="w-full px-4 py-3 text-left hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-colors"
                                      >
                                        <div className="flex items-start">
                                          <MapPin className="w-4 h-4 text-purple-500 mt-0.5 mr-3 flex-shrink-0" />
                                          <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-900 truncate">
                                              {location.display_name.split(',')[0]}
                                            </p>
                                            <p className="text-xs text-gray-600 truncate">
                                              {location.display_name}
                                            </p>
                                            <div className="flex items-center mt-1 text-xs text-gray-500">
                                              <span className="bg-gray-100 px-2 py-0.5 rounded">
                                                {location.type || 'Unknown'}
                                              </span>
                                              {location.address?.country && (
                                                <span className="ml-2">
                                                  📍 {location.address.country}
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                        </div>
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="bg-gray-50 rounded-lg px-4 py-3 border border-gray-200">
                                <div className="flex items-center">
                                  <MapPin className="w-4 h-4 text-purple-500 mr-2" />
                                  <p className="text-gray-900 font-medium">{processDetails.location || 'Not specified'}</p>
                                </div>
                              </div>
                            )}
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Geographic Description</label>
                            {isEditingProcess ? (
                              <textarea
                                value={processDetails.geoDescription}
                                onChange={(e) => setProcessDetails(prev => ({ ...prev, geoDescription: e.target.value }))}
                                rows={2}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                              />
                            ) : (
                              <p className="text-gray-900 py-2">{processDetails.geoDescription || 'Not specified'}</p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Technology */}
                      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 hover:shadow-xl transition-shadow duration-300">
                        <div className="flex items-center mb-6">
                          <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg flex items-center justify-center mr-4">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                          </div>
                          <h3 className="text-xl font-semibold text-gray-900">Technology Used</h3>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Technology Description</label>
                          {isEditingProcess ? (
                            <textarea
                              value={processDetails.technologyDescription}
                              onChange={(e) => setProcessDetails(prev => ({ ...prev, technologyDescription: e.target.value }))}
                              rows={3}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                            />
                          ) : (
                            <p className="text-gray-900 py-2">{processDetails.technologyDescription || 'Not specified'}</p>
                          )}
                        </div>
                      </div>

                      {/* Data Quality */}
                      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 hover:shadow-xl transition-shadow duration-300">
                        <div className="flex items-center mb-6">
                          <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-cyan-600 rounded-lg flex items-center justify-center mr-4">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </div>
                          <h3 className="text-xl font-semibold text-gray-900">Data Quality</h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Process Schema</label>
                            {isEditingProcess ? (
                              <input
                                type="text"
                                value={processDetails.processSchema}
                                onChange={(e) => setProcessDetails(prev => ({ ...prev, processSchema: e.target.value }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                              />
                            ) : (
                              <p className="text-gray-900 py-2">{processDetails.processSchema || 'Not specified'}</p>
                            )}
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Data Quality Entry</label>
                            {isEditingProcess ? (
                              <input
                                type="text"
                                value={processDetails.dataQualityEntry}
                                onChange={(e) => setProcessDetails(prev => ({ ...prev, dataQualityEntry: e.target.value }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                              />
                            ) : (
                              <p className="text-gray-900 py-2">{processDetails.dataQualityEntry || 'Not specified'}</p>
                            )}
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Flow Schema</label>
                            {isEditingProcess ? (
                              <input
                                type="text"
                                value={processDetails.flowSchema}
                                onChange={(e) => setProcessDetails(prev => ({ ...prev, flowSchema: e.target.value }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                              />
                            ) : (
                              <p className="text-gray-900 py-2">{processDetails.flowSchema || 'Not specified'}</p>
                            )}
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Social Schema</label>
                            {isEditingProcess ? (
                              <input
                                type="text"
                                value={processDetails.socialSchema}
                                onChange={(e) => setProcessDetails(prev => ({ ...prev, socialSchema: e.target.value }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                              />
                            ) : (
                              <p className="text-gray-900 py-2">{processDetails.socialSchema || 'Not specified'}</p>
                            )}
                          </div>
                        </div>
                      </div>
                        </>
                      )}

                      {activeProcessTab === 'inputs-outputs' && (
                        <div className="space-y-6">
                          {/* Add Input Form */}
                          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                            <div className="flex items-center mb-4">
                              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center mr-3">
                                <Plus className="w-4 h-4 text-white" />
                              </div>
                              <h3 className="text-lg font-semibold text-gray-900">Add Process Input</h3>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                              <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Input Material/Energy</label>
                                <select
                                  value={newInput.name}
                                  onChange={(e) => setNewInput(prev => ({ ...prev, name: e.target.value }))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                                >
                                  <option value="">Select input...</option>
                                  <optgroup label="Materials">
                                    <option value="Steel rod">Steel rod</option>
                                    <option value="Cutting oil">Cutting oil</option>
                                    <option value="Threading tools">Threading tools</option>
                                    <option value="Steel">Steel</option>
                                    <option value="Cement">Cement</option>
                                    <option value="Plastic resin">Plastic resin</option>
                                  </optgroup>
                                  <optgroup label="Energy">
                                    <option value="Electricity">Electricity</option>
                                    <option value="Natural gas">Natural gas</option>
                                  </optgroup>
                                  <optgroup label="Transportation">
                                    <option value="Truck transport">Truck transport (tkm)</option>
                                    <option value="Rail transport">Rail transport (tkm)</option>
                                    <option value="Sea transport">Sea transport (tkm)</option>
                                  </optgroup>
                                </select>
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                                <input
                                  type="number"
                                  value={newInput.amount}
                                  onChange={(e) => setNewInput(prev => ({ ...prev, amount: parseFloat(e.target.value) || 0 }))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                                  min="0"
                                  step="0.01"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
                                <select
                                  value={newInput.unit}
                                  onChange={(e) => setNewInput(prev => ({ ...prev, unit: e.target.value }))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                                >
                                  <option value="kg">kg</option>
                                  <option value="kWh">kWh</option>
                                  <option value="m³">m³</option>
                                  <option value="L">L</option>
                                  <option value="MJ">MJ</option>
                                  <option value="tkm">tkm (tonne-km)</option>
                                  <option value="pieces">pieces</option>
                                </select>
                              </div>
                              <div className="flex items-end">
                                <button
                                  onClick={addInput}
                                  disabled={!newInput.name || newInput.amount <= 0}
                                  className="w-full px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                                >
                                  <Plus className="w-4 h-4 mr-2" />
                                  Add Input
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* AI Auto-Fill Section */}
                          <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl border-2 border-dashed border-purple-200 p-6">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-4">
                                <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                                  {isAIFilling ? (
                                    <Loader2 className="w-6 h-6 text-white animate-spin" />
                                  ) : (
                                    <Brain className="w-6 h-6 text-white" />
                                  )}
                                </div>
                                <div>
                                  <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                                    <Sparkles className="w-5 h-5 text-purple-600 mr-2" />
                                    AI-Powered Input Assistant
                                  </h3>
                                  <p className="text-sm text-gray-600">
                                    {isAIFilling 
                                      ? `Analyzing steel bolt manufacturing process... ${Math.round(aiProgress)}% complete`
                                      : processInputs.length > 0 
                                        ? 'AI will add missing inputs while preserving your existing entries'
                                        : 'Let AI automatically fill inputs for steel bolt manufacturing based on industry standards'
                                    }
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center space-x-3">
                                {isAIFilling && (
                                  <div className="w-32 bg-gray-200 rounded-full h-2">
                                    <div 
                                      className="bg-gradient-to-r from-purple-600 to-indigo-600 h-2 rounded-full transition-all duration-300"
                                      style={{ width: `${aiProgress}%` }}
                                    ></div>
                                  </div>
                                )}
                                <button
                                  onClick={handleAIAutoFill}
                                  disabled={isAIFilling || (processInputs.length > 0 && aiSuggestedInputs.filter(suggestion => !processInputs.map(input => input.name).includes(suggestion.name)).length === 0)}
                                  className="px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl hover:from-purple-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center font-medium"
                                >
                                  {isAIFilling ? (
                                    <>
                                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                      AI Processing...
                                    </>
                                  ) : processInputs.length > 0 && aiSuggestedInputs.filter(suggestion => !processInputs.map(input => input.name).includes(suggestion.name)).length === 0 ? (
                                    <>
                                      <CheckCircle className="w-4 h-4 mr-2" />
                                      All AI suggestions added
                                    </>
                                  ) : processInputs.length > 0 ? (
                                    <>
                                      <Brain className="w-4 h-4 mr-2" />
                                      Add missing AI inputs
                                    </>
                                  ) : (
                                    <>
                                      <Brain className="w-4 h-4 mr-2" />
                                      Use AI for filling input?
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                            
                            {isAIFilling && (
                              <div className="mt-4 bg-white rounded-lg p-4 border border-purple-100">
                                <div className="flex items-center text-sm text-gray-600">
                                  <div className="w-2 h-2 bg-purple-600 rounded-full mr-2 animate-pulse"></div>
                                  {processInputs.length > 0 
                                    ? 'AI is adding complementary inputs while preserving your existing data...'
                                    : 'AI is analyzing material requirements, energy consumption, and transportation needs...'
                                  }
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Inputs and Outputs Display */}
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Inputs Section */}
                            <div className="bg-white rounded-xl shadow-lg border border-gray-200">
                              <div className="p-6 border-b border-gray-200">
                                <div className="flex items-center">
                                  <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center mr-3">
                                    <Factory className="w-4 h-4 text-white" />
                                  </div>
                                  <h3 className="text-lg font-semibold text-gray-900">Process Inputs</h3>
                                  <span className="ml-2 bg-blue-100 text-blue-800 text-xs font-medium px-2 py-1 rounded-full">
                                    {processInputs.length}
                                  </span>
                                </div>
                              </div>
                              
                              <div className="p-6">
                                {processInputs.length === 0 ? (
                                  <div className="text-center py-8 text-gray-500">
                                    <Factory className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                                    <p>No inputs added yet.</p>
                                    <p className="text-sm text-gray-400 mt-1">Add inputs above to see them here.</p>
                                  </div>
                                ) : (
                                  <div className="space-y-3">
                                    {processInputs.map((input) => (
                                      <div key={input.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:shadow-md transition-shadow">
                                        <div className="flex justify-between items-start">
                                          <div className="flex-1">
                                            <div className="flex items-center mb-2">
                                              <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
                                              <h4 className="font-medium text-gray-900">{input.name}</h4>
                                            </div>
                                            <p className="text-sm text-gray-600 mb-1">
                                              <span className="font-medium">{input.amount}</span> {input.unit}
                                            </p>
                                            <p className="text-xs text-gray-500">{input.category}</p>
                                          </div>
                                          <button
                                            onClick={() => removeInput(input.id)}
                                            className="text-red-500 hover:text-red-700 p-1"
                                          >
                                            <X className="w-4 h-4" />
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Outputs Section */}
                            <div className="bg-white rounded-xl shadow-lg border border-gray-200">
                              <div className="p-6 border-b border-gray-200">
                                <div className="flex items-center">
                                  <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center mr-3">
                                    <ArrowRight className="w-4 h-4 text-white" />
                                  </div>
                                  <h3 className="text-lg font-semibold text-gray-900">Process Outputs</h3>
                                  <span className="ml-2 bg-green-100 text-green-800 text-xs font-medium px-2 py-1 rounded-full">
                                    {processOutputs.length}
                                  </span>
                                </div>
                              </div>
                              
                              <div className="p-6">
                                {processOutputs.length === 0 ? (
                                  <div className="text-center py-8 text-gray-500">
                                    <ArrowRight className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                                    <p>No outputs calculated yet.</p>
                                    <p className="text-sm text-gray-400 mt-1">Outputs will appear automatically when you add inputs.</p>
                                  </div>
                                ) : (
                                  <div className="space-y-3">
                                    {processOutputs.map((output) => (
                                      <div key={output.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:shadow-md transition-shadow">
                                        <div className="flex items-start">
                                          <div className="flex-shrink-0 mr-3 mt-1">
                                            {output.type === 'emission' && <Wind className="w-4 h-4 text-red-500" />}
                                            {output.type === 'product' && <Factory className="w-4 h-4 text-green-500" />}
                                            {output.type === 'waste' && <Recycle className="w-4 h-4 text-orange-500" />}
                                          </div>
                                          <div className="flex-1">
                                            <div className="flex items-center mb-2">
                                              <h4 className="font-medium text-gray-900">{output.name}</h4>
                                              <span className={`ml-2 text-xs font-medium px-2 py-1 rounded-full ${
                                                output.type === 'emission' ? 'bg-red-100 text-red-800' :
                                                output.type === 'product' ? 'bg-green-100 text-green-800' :
                                                'bg-orange-100 text-orange-800'
                                              }`}>
                                                {output.type}
                                              </span>
                                            </div>
                                            <p className="text-sm text-gray-600 mb-1">
                                              <span className="font-medium">{output.amount}</span> {output.unit}
                                            </p>
                                            <p className="text-xs text-gray-500">{output.description}</p>
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                        </div>
                      )}

                      {activeProcessTab === 'impact-report' && (
                        <div className="space-y-6">
                          {processInputs.length === 0 ? (
                            /* No Data State */
                            <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-12 text-center">
                              <BarChart3 className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                              <h3 className="text-xl font-semibold text-gray-900 mb-2">No Impact Data Available</h3>
                              <p className="text-gray-600 mb-4">Add inputs in the Inputs/Outputs tab to generate an environmental impact report.</p>
                              <button
                                onClick={() => setActiveProcessTab('inputs-outputs')}
                                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-md hover:shadow-lg"
                              >
                                Go to Inputs/Outputs
                              </button>
                            </div>
                          ) : (
                            <>
                              {/* Impact Summary Cards */}
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-xl border border-red-200 p-6">
                                  <div className="flex items-center mb-4">
                                    <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-orange-500 rounded-lg flex items-center justify-center mr-3">
                                      <Wind className="w-5 h-5 text-white" />
                                    </div>
                                    <h3 className="text-lg font-semibold text-gray-900">Emissions</h3>
                                  </div>
                                  <div className="space-y-2">
                                    {processOutputs.filter(output => output.type === 'emission').map((emission, index) => (
                                      <div key={index} className="flex justify-between items-center">
                                        <span className="text-sm text-gray-700">{emission.name}</span>
                                        <span className="text-sm font-medium text-red-700">{emission.amount} {emission.unit}</span>
                                      </div>
                                    ))}
                                  </div>
                                  <div className="mt-4 pt-4 border-t border-red-200">
                                    <div className="flex items-center">
                                      <AlertTriangle className="w-4 h-4 text-red-500 mr-2" />
                                      <span className="text-sm font-medium text-red-700">
                                        {processOutputs.filter(output => output.type === 'emission').length} emission types
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl border border-green-200 p-6">
                                  <div className="flex items-center mb-4">
                                    <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg flex items-center justify-center mr-3">
                                      <Factory className="w-5 h-5 text-white" />
                                    </div>
                                    <h3 className="text-lg font-semibold text-gray-900">Products</h3>
                                  </div>
                                  <div className="space-y-3">
                                    {/* Highlight Steel Bolt Production */}
                                    {processOutputs.filter(output => output.category === 'Final Product').map((product, index) => (
                                      <div key={index} className="bg-green-100 rounded-lg p-3 border-2 border-green-300">
                                        <div className="flex justify-between items-center mb-1">
                                          <span className="text-sm font-bold text-green-800 flex items-center">
                                            🔩 {product.name}
                                          </span>
                                          <span className="text-lg font-bold text-green-800">{product.amount.toLocaleString()} {product.unit}</span>
                                        </div>
                                        <p className="text-xs text-green-700">{product.description}</p>
                                      </div>
                                    ))}
                                    
                                    {/* Other intermediate products */}
                                    {processOutputs.filter(output => output.type === 'product' && output.category !== 'Final Product').map((product, index) => (
                                      <div key={index} className="flex justify-between items-center">
                                        <span className="text-sm text-gray-700">{product.name}</span>
                                        <span className="text-sm font-medium text-green-700">{product.amount} {product.unit}</span>
                                      </div>
                                    ))}
                                  </div>
                                  <div className="mt-4 pt-4 border-t border-green-200">
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center">
                                        <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                                        <span className="text-sm font-medium text-green-700">
                                          {processOutputs.filter(output => output.type === 'product').length} product types
                                        </span>
                                      </div>
                                      {processOutputs.filter(output => output.category === 'Final Product').length > 0 && (
                                        <span className="text-xs bg-green-200 text-green-800 px-2 py-1 rounded-full font-medium">
                                          Production Ready
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="bg-gradient-to-br from-orange-50 to-yellow-50 rounded-xl border border-orange-200 p-6">
                                  <div className="flex items-center mb-4">
                                    <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-yellow-500 rounded-lg flex items-center justify-center mr-3">
                                      <Recycle className="w-5 h-5 text-white" />
                                    </div>
                                    <h3 className="text-lg font-semibold text-gray-900">Waste</h3>
                                  </div>
                                  <div className="space-y-2">
                                    {processOutputs.filter(output => output.type === 'waste').map((waste, index) => (
                                      <div key={index} className="flex justify-between items-center">
                                        <span className="text-sm text-gray-700">{waste.name}</span>
                                        <span className="text-sm font-medium text-orange-700">{waste.amount} {waste.unit}</span>
                                      </div>
                                    ))}
                                  </div>
                                  <div className="mt-4 pt-4 border-t border-orange-200">
                                    <div className="flex items-center">
                                      <AlertTriangle className="w-4 h-4 text-orange-500 mr-2" />
                                      <span className="text-sm font-medium text-orange-700">
                                        {processOutputs.filter(output => output.type === 'waste').length} waste streams
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Resource Consumption Analysis */}
                              <div className="space-y-6">
                                <div className="text-center mb-8">
                                  <div className="flex items-center justify-center mb-4">
                                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg mr-4">
                                      <BarChart3 className="w-6 h-6 text-white" />
                                    </div>
                                    <h3 className="text-2xl font-bold text-gray-900">Resource Consumption Analysis</h3>
                                  </div>
                                  <p className="text-gray-600">Detailed breakdown of material, energy, and transportation resources</p>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                  {/* Material Resources Card */}
                                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-200 p-6 hover:shadow-xl transition-shadow duration-300">
                                    <div className="flex items-center mb-6">
                                      <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center mr-3 shadow-md">
                                        <Factory className="w-5 h-5 text-white" />
                                      </div>
                                      <div>
                                        <h4 className="text-lg font-semibold text-gray-900">Material Resources</h4>
                                        <p className="text-xs text-gray-600">{processInputs.filter(input => input.category === 'Material').length} materials</p>
                                      </div>
                                    </div>
                                    <div className="space-y-4">
                                      {processInputs.filter(input => input.category === 'Material').map((input, index) => {
                                        const materialInputs = processInputs.filter(i => i.category === 'Material')
                                        const totalMaterial = materialInputs.reduce((sum, i) => sum + i.amount, 0)
                                        const percentage = totalMaterial > 0 ? (input.amount / totalMaterial) * 100 : 0
                                        return (
                                          <div key={index} className="bg-white rounded-lg p-4 shadow-sm border border-blue-100">
                                            <div className="flex justify-between items-center mb-2">
                                              <div className="flex items-center">
                                                <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
                                                <span className="text-sm font-medium text-gray-800">{input.name}</span>
                                              </div>
                                              <span className="text-sm font-bold text-blue-700">{input.amount} {input.unit}</span>
                                            </div>
                                            <div className="flex justify-between items-center mb-2">
                                              <span className="text-xs text-gray-500">{percentage.toFixed(1)}% of materials</span>
                                              <div className="w-16 bg-gray-200 rounded-full h-1.5">
                                                <div 
                                                  className="bg-gradient-to-r from-blue-500 to-indigo-600 h-1.5 rounded-full transition-all duration-700"
                                                  style={{ width: `${percentage}%` }}
                                                ></div>
                                              </div>
                                            </div>
                                            {input.description && (
                                              <p className="text-xs text-gray-600 mt-1">{input.description}</p>
                                            )}
                                          </div>
                                        )
                                      })}
                                    </div>
                                  </div>

                                  {/* Energy Resources Card */}
                                  <div className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-xl border border-yellow-200 p-6 hover:shadow-xl transition-shadow duration-300">
                                    <div className="flex items-center mb-6">
                                      <div className="w-10 h-10 bg-gradient-to-br from-yellow-500 to-orange-600 rounded-lg flex items-center justify-center mr-3 shadow-md">
                                        <Zap className="w-5 h-5 text-white" />
                                      </div>
                                      <div>
                                        <h4 className="text-lg font-semibold text-gray-900">Energy Resources</h4>
                                        <p className="text-xs text-gray-600">{processInputs.filter(input => input.category === 'Energy').length} energy sources</p>
                                      </div>
                                    </div>
                                    <div className="space-y-4">
                                      {processInputs.filter(input => input.category === 'Energy').map((input, index) => {
                                        const energyInputs = processInputs.filter(i => i.category === 'Energy')
                                        const totalEnergy = energyInputs.reduce((sum, i) => sum + i.amount, 0)
                                        const percentage = totalEnergy > 0 ? (input.amount / totalEnergy) * 100 : 0
                                        return (
                                          <div key={index} className="bg-white rounded-lg p-4 shadow-sm border border-yellow-100">
                                            <div className="flex justify-between items-center mb-2">
                                              <div className="flex items-center">
                                                <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
                                                <span className="text-sm font-medium text-gray-800">{input.name}</span>
                                              </div>
                                              <span className="text-sm font-bold text-orange-700">{input.amount} {input.unit}</span>
                                            </div>
                                            <div className="flex justify-between items-center mb-2">
                                              <span className="text-xs text-gray-500">{percentage.toFixed(1)}% of energy</span>
                                              <div className="w-16 bg-gray-200 rounded-full h-1.5">
                                                <div 
                                                  className="bg-gradient-to-r from-yellow-500 to-orange-600 h-1.5 rounded-full transition-all duration-700"
                                                  style={{ width: `${percentage}%` }}
                                                ></div>
                                              </div>
                                            </div>
                                            {input.description && (
                                              <p className="text-xs text-gray-600 mt-1">{input.description}</p>
                                            )}
                                          </div>
                                        )
                                      })}
                                    </div>
                                  </div>

                                  {/* Transportation Card */}
                                  <div className="bg-gradient-to-br from-green-50 to-teal-50 rounded-xl border border-green-200 p-6 hover:shadow-xl transition-shadow duration-300">
                                    <div className="flex items-center mb-6">
                                      <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-teal-600 rounded-lg flex items-center justify-center mr-3 shadow-md">
                                        <ArrowRight className="w-5 h-5 text-white" />
                                      </div>
                                      <div>
                                        <h4 className="text-lg font-semibold text-gray-900">Transportation</h4>
                                        <p className="text-xs text-gray-600">{processInputs.filter(input => input.category === 'Transportation').length} transport modes</p>
                                      </div>
                                    </div>
                                    <div className="space-y-4">
                                      {processInputs.filter(input => input.category === 'Transportation').map((input, index) => {
                                        const transportInputs = processInputs.filter(i => i.category === 'Transportation')
                                        const totalTransport = transportInputs.reduce((sum, i) => sum + i.amount, 0)
                                        const percentage = totalTransport > 0 ? (input.amount / totalTransport) * 100 : 0
                                        return (
                                          <div key={index} className="bg-white rounded-lg p-4 shadow-sm border border-green-100">
                                            <div className="flex justify-between items-center mb-2">
                                              <div className="flex items-center">
                                                <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                                                <span className="text-sm font-medium text-gray-800">{input.name}</span>
                                              </div>
                                              <span className="text-sm font-bold text-teal-700">{input.amount} {input.unit}</span>
                                            </div>
                                            <div className="flex justify-between items-center mb-2">
                                              <span className="text-xs text-gray-500">{percentage.toFixed(1)}% of transport</span>
                                              <div className="w-16 bg-gray-200 rounded-full h-1.5">
                                                <div 
                                                  className="bg-gradient-to-r from-green-500 to-teal-600 h-1.5 rounded-full transition-all duration-700"
                                                  style={{ width: `${percentage}%` }}
                                                ></div>
                                              </div>
                                            </div>
                                            {input.description && (
                                              <p className="text-xs text-gray-600 mt-1">{input.description}</p>
                                            )}
                                          </div>
                                        )
                                      })}
                                    </div>
                                  </div>
                                </div>

                                {/* Resource Summary Statistics */}
                                <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div className="text-center">
                                      <div className="w-16 h-16 mx-auto mb-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center shadow-lg">
                                        <span className="text-xl font-bold text-white">
                                          {processInputs.filter(i => i.category === 'Material').reduce((sum, i) => sum + i.amount, 0).toFixed(1)}
                                        </span>
                                      </div>
                                      <h4 className="font-semibold text-gray-900">Total Materials</h4>
                                      <p className="text-sm text-gray-600">kg consumed</p>
                                    </div>
                                    
                                    <div className="text-center">
                                      <div className="w-16 h-16 mx-auto mb-3 bg-gradient-to-br from-yellow-500 to-orange-600 rounded-full flex items-center justify-center shadow-lg">
                                        <span className="text-xl font-bold text-white">
                                          {processInputs.filter(i => i.category === 'Energy').reduce((sum, i) => sum + i.amount, 0).toFixed(1)}
                                        </span>
                                      </div>
                                      <h4 className="font-semibold text-gray-900">Total Energy</h4>
                                      <p className="text-sm text-gray-600">kWh/m³ consumed</p>
                                    </div>
                                    
                                    <div className="text-center">
                                      <div className="w-16 h-16 mx-auto bg-gradient-to-br from-green-500 to-teal-600 rounded-full flex items-center justify-center shadow-lg">
                                        <span className="text-xl font-bold text-white">
                                          {processInputs.filter(i => i.category === 'Transportation').reduce((sum, i) => sum + i.amount, 0).toFixed(0)}
                                        </span>
                                      </div>
                                      <h4 className="font-semibold text-gray-900">Transport Load</h4>
                                      <p className="text-sm text-gray-600">tkm delivered</p>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Sustainability Assessment */}
                              <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl border border-green-200 p-8 shadow-lg">
                                <div className="text-center mb-8">
                                  <div className="flex items-center justify-center mb-4">
                                    <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg mr-4">
                                      <Leaf className="w-6 h-6 text-white" />
                                    </div>
                                    <h3 className="text-2xl font-bold text-gray-900">Sustainability Assessment</h3>
                                  </div>
                                  <p className="text-gray-600">Comprehensive environmental performance analysis for steel bolt manufacturing</p>
                                </div>
                                
                                {/* Key Performance Indicators */}
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                                  <div className="bg-white rounded-xl p-6 shadow-md border border-green-100 hover:shadow-lg transition-shadow">
                                    <div className="text-center">
                                      <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center shadow-lg">
                                        <span className="text-lg font-bold text-white">
                                          {processOutputs.find(o => o.category === 'Final Product')?.amount.toLocaleString() || '0'}
                                        </span>
                                      </div>
                                      <h4 className="font-semibold text-gray-900 mb-1">Production Output</h4>
                                      <p className="text-sm text-gray-600 mb-2">Steel bolts produced</p>
                                      <div className="bg-blue-50 rounded-lg px-3 py-1">
                                        <span className="text-xs font-medium text-blue-700">
                                          {processInputs.find(i => i.name === 'Steel rod') ? 
                                            `From ${processInputs.find(i => i.name === 'Steel rod')?.amount}kg steel` : 
                                            'Based on material input'
                                          }
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  
                                  <div className="bg-white rounded-xl p-6 shadow-md border border-green-100 hover:shadow-lg transition-shadow">
                                    <div className="text-center">
                                      <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-red-500 to-pink-600 rounded-full flex items-center justify-center shadow-lg">
                                        <span className="text-lg font-bold text-white">
                                          {(() => {
                                            const co2Emissions = processOutputs.filter(o => o.name.includes('Carbon dioxide')).reduce((sum, o) => sum + o.amount, 0);
                                            const bolts = processOutputs.find(o => o.category === 'Final Product')?.amount || 1;
                                            return (co2Emissions / bolts * 1000).toFixed(0);
                                          })()}
                                        </span>
                                      </div>
                                      <h4 className="font-semibold text-gray-900 mb-1">Carbon Footprint</h4>
                                      <p className="text-sm text-gray-600 mb-2">g CO₂ per bolt</p>
                                      <div className={`rounded-lg px-3 py-1 ${
                                        parseFloat(((() => {
                                          const co2Emissions = processOutputs.filter(o => o.name.includes('Carbon dioxide')).reduce((sum, o) => sum + o.amount, 0);
                                          const bolts = processOutputs.find(o => o.category === 'Final Product')?.amount || 1;
                                          return (co2Emissions / bolts * 1000).toFixed(0);
                                        })())) < 20 ? 'bg-green-50' : parseFloat(((() => {
                                          const co2Emissions = processOutputs.filter(o => o.name.includes('Carbon dioxide')).reduce((sum, o) => sum + o.amount, 0);
                                          const bolts = processOutputs.find(o => o.category === 'Final Product')?.amount || 1;
                                          return (co2Emissions / bolts * 1000).toFixed(0);
                                        })())) < 35 ? 'bg-yellow-50' : 'bg-red-50'
                                      }`}>
                                        <span className={`text-xs font-medium ${
                                          parseFloat(((() => {
                                            const co2Emissions = processOutputs.filter(o => o.name.includes('Carbon dioxide')).reduce((sum, o) => sum + o.amount, 0);
                                            const bolts = processOutputs.find(o => o.category === 'Final Product')?.amount || 1;
                                            return (co2Emissions / bolts * 1000).toFixed(0);
                                          })())) < 20 ? 'text-green-700' : parseFloat(((() => {
                                            const co2Emissions = processOutputs.filter(o => o.name.includes('Carbon dioxide')).reduce((sum, o) => sum + o.amount, 0);
                                            const bolts = processOutputs.find(o => o.category === 'Final Product')?.amount || 1;
                                            return (co2Emissions / bolts * 1000).toFixed(0);
                                          })())) < 35 ? 'text-yellow-700' : 'text-red-700'
                                        }`}>
                                          {parseFloat(((() => {
                                            const co2Emissions = processOutputs.filter(o => o.name.includes('Carbon dioxide')).reduce((sum, o) => sum + o.amount, 0);
                                            const bolts = processOutputs.find(o => o.category === 'Final Product')?.amount || 1;
                                            return (co2Emissions / bolts * 1000).toFixed(0);
                                          })())) < 20 ? 'Excellent' : parseFloat(((() => {
                                            const co2Emissions = processOutputs.filter(o => o.name.includes('Carbon dioxide')).reduce((sum, o) => sum + o.amount, 0);
                                            const bolts = processOutputs.find(o => o.category === 'Final Product')?.amount || 1;
                                            return (co2Emissions / bolts * 1000).toFixed(0);
                                          })())) < 35 ? 'Moderate' : 'High Impact'}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  
                                  <div className="bg-white rounded-xl p-6 shadow-md border border-green-100 hover:shadow-lg transition-shadow">
                                    <div className="text-center">
                                      <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-orange-500 to-amber-600 rounded-full flex items-center justify-center shadow-lg">
                                        <span className="text-lg font-bold text-white">
                                          {(() => {
                                            const totalInput = processInputs.reduce((sum, i) => sum + i.amount, 0);
                                            const steelInput = processInputs.find(i => i.name === 'Steel rod')?.amount || 0;
                                            return totalInput > 0 ? ((steelInput / totalInput) * 100).toFixed(0) : '0';
                                          })()}%
                                        </span>
                                      </div>
                                      <h4 className="font-semibold text-gray-900 mb-1">Material Efficiency</h4>
                                      <p className="text-sm text-gray-600 mb-2">Steel utilization rate</p>
                                      <div className="bg-orange-50 rounded-lg px-3 py-1">
                                        <span className="text-xs font-medium text-orange-700">
                                          {processOutputs.filter(o => o.type === 'waste').length > 0 ? 
                                            `${processOutputs.filter(o => o.type === 'waste').length} waste streams` : 
                                            'Minimal waste'
                                          }
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  
                                  <div className="bg-white rounded-xl p-6 shadow-md border border-green-100 hover:shadow-lg transition-shadow">
                                    <div className="text-center">
                                      <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-full flex items-center justify-center shadow-lg">
                                        <span className="text-lg font-bold text-white">
                                          {(() => {
                                            const transportInputs = processInputs.filter(i => i.category === 'Transportation');
                                            const totalTransport = transportInputs.reduce((sum, i) => sum + i.amount, 0);
                                            const steelRod = processInputs.find(i => i.name === 'Steel rod')?.amount || 1;
                                            return (totalTransport / steelRod).toFixed(0);
                                          })()}
                                        </span>
                                      </div>
                                      <h4 className="font-semibold text-gray-900 mb-1">Transport Impact</h4>
                                      <p className="text-sm text-gray-600 mb-2">tkm per kg material</p>
                                      <div className="bg-purple-50 rounded-lg px-3 py-1">
                                        <span className="text-xs font-medium text-purple-700">
                                          {processInputs.filter(i => i.category === 'Transportation').length} transport modes
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Sustainability Score and Recommendations */}
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                  {/* Overall Sustainability Score */}
                                  <div className="bg-white rounded-xl p-6 shadow-md border border-green-100">
                                    <div className="text-center mb-6">
                                      <h4 className="text-lg font-semibold text-gray-900 mb-2">Overall Sustainability Score</h4>
                                      <div className="relative w-32 h-32 mx-auto">
                                        <div className="w-32 h-32 rounded-full border-8 border-gray-200 flex items-center justify-center">
                                          <div className={`w-24 h-24 rounded-full flex items-center justify-center text-2xl font-bold ${
                                            (() => {
                                              const co2PerBolt = parseFloat(((() => {
                                                const co2Emissions = processOutputs.filter(o => o.name.includes('Carbon dioxide')).reduce((sum, o) => sum + o.amount, 0);
                                                const bolts = processOutputs.find(o => o.category === 'Final Product')?.amount || 1;
                                                return (co2Emissions / bolts * 1000).toFixed(0);
                                              })()));
                                              const wasteRatio = processOutputs.filter(o => o.type === 'waste').length;
                                              const score = co2PerBolt < 20 && wasteRatio < 3 ? 'A' : 
                                                           co2PerBolt < 35 && wasteRatio < 4 ? 'B' : 'C';
                                              return score === 'A' ? 'bg-green-100 text-green-800' :
                                                     score === 'B' ? 'bg-yellow-100 text-yellow-800' :
                                                     'bg-red-100 text-red-800';
                                            })()
                                          }`}>
                                            {(() => {
                                              const co2PerBolt = parseFloat(((() => {
                                                const co2Emissions = processOutputs.filter(o => o.name.includes('Carbon dioxide')).reduce((sum, o) => sum + o.amount, 0);
                                                const bolts = processOutputs.find(o => o.category === 'Final Product')?.amount || 1;
                                                return (co2Emissions / bolts * 1000).toFixed(0);
                                              })()));
                                              const wasteRatio = processOutputs.filter(o => o.type === 'waste').length;
                                              return co2PerBolt < 20 && wasteRatio < 3 ? 'A' : 
                                                     co2PerBolt < 35 && wasteRatio < 4 ? 'B' : 'C';
                                            })()}
                                          </div>
                                        </div>
                                      </div>
                                      <p className="text-sm text-gray-600 mt-4">
                                        Based on carbon footprint, material efficiency, and waste generation
                                      </p>
                                    </div>
                                  </div>

                                  {/* Improvement Recommendations */}
                                  <div className="bg-white rounded-xl p-6 shadow-md border border-green-100">
                                    <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                                      <TrendingUp className="w-5 h-5 mr-2 text-green-600" />
                                      Improvement Opportunities
                                    </h4>
                                    <div className="space-y-4">
                                      {(() => {
                                        const recommendations = [];
                                        const co2PerBolt = parseFloat(((() => {
                                          const co2Emissions = processOutputs.filter(o => o.name.includes('Carbon dioxide')).reduce((sum, o) => sum + o.amount, 0);
                                          const bolts = processOutputs.find(o => o.category === 'Final Product')?.amount || 1;
                                          return (co2Emissions / bolts * 1000).toFixed(0);
                                        })()));
                                        
                                        if (co2PerBolt > 30) {
                                          recommendations.push({
                                            icon: <Battery className="w-5 h-5 text-yellow-600" />,
                                            title: 'Reduce Energy Consumption',
                                            desc: 'Consider renewable energy sources or more efficient machinery'
                                          });
                                        }
                                        
                                        if (processOutputs.filter(o => o.type === 'waste').length > 3) {
                                          recommendations.push({
                                            icon: <Recycle className="w-5 h-5 text-green-600" />,
                                            title: 'Waste Reduction',
                                            desc: 'Implement recycling programs for metal shavings and cutting oil'
                                          });
                                        }
                                        
                                        const transportRatio = processInputs.filter(i => i.category === 'Transportation').reduce((s, i) => s + i.amount, 0) / 
                                                             (processInputs.find(i => i.name === 'Steel rod')?.amount || 1);
                                        if (transportRatio > 15) {
                                          recommendations.push({
                                            icon: <Truck className="w-5 h-5 text-blue-600" />,
                                            title: 'Optimize Transport',
                                            desc: 'Source materials locally or use more efficient transport modes'
                                          });
                                        }
                                        
                                        if (recommendations.length === 0) {
                                          recommendations.push({
                                            icon: <Award className="w-5 h-5 text-green-600" />,
                                            title: 'Excellent Performance',
                                            desc: 'Your process shows good environmental performance'
                                          });
                                        }
                                        
                                        return recommendations.slice(0, 3).map((rec, index) => (
                                          <div key={index} className="flex items-start space-x-3 p-3 bg-green-50 rounded-lg">
                                            <div className="flex-shrink-0 mt-0.5">
                                              {rec.icon}
                                            </div>
                                            <div>
                                              <h5 className="font-medium text-gray-900">{rec.title}</h5>
                                              <p className="text-sm text-gray-600">{rec.desc}</p>
                                            </div>
                                          </div>
                                        ));
                                      })()}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Environmental and Human Health Impact Analysis */}
                              <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">
                                <div className="text-center mb-8">
                                  <div className="flex items-center justify-center mb-4">
                                    <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center shadow-lg mr-4">
                                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                                      </svg>
                                    </div>
                                    <h3 className="text-2xl font-bold text-gray-900">Environmental & Health Impact Assessment</h3>
                                  </div>
                                  <p className="text-gray-600">Comprehensive analysis of midpoint emissions and their endpoint effects on environment and human health</p>
                                </div>

                                {/* Midpoint to Endpoint Impact Chain */}
                                <div className="space-y-8">
                                  {(() => {
                                    // Define midpoint emissions and their endpoint effects
                                    const impactChains = [
                                      {
                                        midpoint: {
                                          name: "Carbon Dioxide (CO₂)",
                                          amount: processOutputs.filter(o => o.name.includes('Carbon dioxide')).reduce((sum, o) => sum + o.amount, 0),
                                          unit: "kg CO₂",
                                          color: "red",
                                          icon: "🌡️"
                                        },
                                        endpoints: {
                                          environment: [
                                            { category: "Climate Change", impact: "Global warming potential", severity: "High", description: "Contributes to greenhouse gas accumulation and temperature rise" },
                                            { category: "Ocean Acidification", impact: "pH reduction in oceans", severity: "Medium", description: "CO₂ absorption by oceans causes acidification affecting marine life" }
                                          ],
                                          humanHealth: [
                                            { category: "Respiratory Effects", impact: "Heat-related illnesses", severity: "Medium", description: "Climate change increases heat stress and air quality issues" },
                                            { category: "Vector-borne Diseases", impact: "Disease pattern changes", severity: "Medium", description: "Climate shifts affect disease vectors and transmission patterns" }
                                          ]
                                        }
                                      },
                                      {
                                        midpoint: {
                                          name: "Sulfur Dioxide (SO₂)",
                                          amount: processOutputs.filter(o => o.name.includes('Sulfur dioxide')).reduce((sum, o) => sum + o.amount, 0) || 0.15,
                                          unit: "kg SO₂",
                                          color: "yellow",
                                          icon: "💨"
                                        },
                                        endpoints: {
                                          environment: [
                                            { category: "Acidification", impact: "Soil and water pH reduction", severity: "High", description: "Forms acid rain damaging ecosystems and buildings" },
                                            { category: "Eutrophication", impact: "Nutrient overload in water bodies", severity: "Medium", description: "Contributes to algal blooms and oxygen depletion" }
                                          ],
                                          humanHealth: [
                                            { category: "Respiratory System", impact: "Lung function impairment", severity: "High", description: "Causes bronchitis, asthma, and respiratory irritation" },
                                            { category: "Cardiovascular Effects", impact: "Heart disease risk", severity: "Medium", description: "Long-term exposure linked to cardiovascular problems" }
                                          ]
                                        }
                                      },
                                      {
                                        midpoint: {
                                          name: "Nitrogen Oxides (NOₓ)",
                                          amount: processOutputs.filter(o => o.name.includes('Nitrogen')).reduce((sum, o) => sum + o.amount, 0) || 0.08,
                                          unit: "kg NOₓ",
                                          color: "orange",
                                          icon: "🌫️"
                                        },
                                        endpoints: {
                                          environment: [
                                            { category: "Smog Formation", impact: "Photochemical ozone creation", severity: "High", description: "Contributes to ground-level ozone and smog formation" },
                                            { category: "Terrestrial Acidification", impact: "Soil nutrient depletion", severity: "Medium", description: "Acidifies soil affecting plant growth and forest health" }
                                          ],
                                          humanHealth: [
                                            { category: "Respiratory Disease", impact: "Lung inflammation", severity: "High", description: "Causes asthma, bronchitis, and reduced lung function" },
                                            { category: "Immune System", impact: "Increased infection risk", severity: "Medium", description: "Weakens respiratory defenses against infections" }
                                          ]
                                        }
                                      },
                                      {
                                        midpoint: {
                                          name: "Particulate Matter (PM2.5/PM10)",
                                          amount: processOutputs.filter(o => o.name.includes('dust') || o.name.includes('particles')).reduce((sum, o) => sum + o.amount, 0) || 0.12,
                                          unit: "kg PM",
                                          color: "gray",
                                          icon: "🌪️"
                                        },
                                        endpoints: {
                                          environment: [
                                            { category: "Visibility Reduction", impact: "Atmospheric haze", severity: "Medium", description: "Reduces visibility and affects ecosystem light penetration" },
                                            { category: "Climate Effects", impact: "Radiation balance disruption", severity: "Medium", description: "Affects cloud formation and regional climate patterns" }
                                          ],
                                          humanHealth: [
                                            { category: "Premature Mortality", impact: "Life expectancy reduction", severity: "High", description: "Fine particles penetrate deep into lungs and bloodstream" },
                                            { category: "Cardiovascular Disease", impact: "Heart attack and stroke risk", severity: "High", description: "Systemic inflammation leading to cardiovascular events" }
                                          ]
                                        }
                                      }
                                    ];

                                    return impactChains.map((chain, chainIndex) => (
                                      <div key={chainIndex} className="bg-gradient-to-r from-gray-50 to-blue-50 rounded-xl p-6 border border-gray-200">
                                        {/* Midpoint Emission */}
                                        <div className="flex items-center mb-6">
                                          <div className={`w-16 h-16 bg-gradient-to-br ${
                                            chain.midpoint.color === 'red' ? 'from-red-500 to-red-600' :
                                            chain.midpoint.color === 'yellow' ? 'from-yellow-500 to-yellow-600' :
                                            chain.midpoint.color === 'orange' ? 'from-orange-500 to-orange-600' :
                                            'from-gray-500 to-gray-600'
                                          } rounded-xl flex items-center justify-center shadow-lg mr-4`}>
                                            <span className="text-2xl">{chain.midpoint.icon}</span>
                                          </div>
                                          <div className="flex-1">
                                            <h4 className="text-xl font-bold text-gray-900">{chain.midpoint.name}</h4>
                                            <p className="text-lg font-semibold text-gray-700">
                                              {chain.midpoint.amount.toFixed(3)} {chain.midpoint.unit} emitted
                                            </p>
                                            <div className="flex items-center mt-2">
                                              <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2 py-1 rounded-full">
                                                MIDPOINT EMISSION
                                              </span>
                                            </div>
                                          </div>
                                        </div>

                                        {/* Arrow Indicator */}
                                        <div className="flex justify-center mb-6">
                                          <div className="flex items-center">
                                            <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                                            <div className="w-8 h-0.5 bg-gray-400"></div>
                                            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                                            </svg>
                                            <div className="w-8 h-0.5 bg-gray-400"></div>
                                            <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                                          </div>
                                        </div>

                                        {/* Endpoint Effects */}
                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                          {/* Environmental Effects */}
                                          <div className="bg-green-50 rounded-xl p-6 border border-green-200">
                                            <div className="flex items-center mb-4">
                                              <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center mr-3">
                                                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                                                </svg>
                                              </div>
                                              <div>
                                                <h5 className="text-lg font-semibold text-gray-900">Environmental Impact</h5>
                                                <span className="bg-green-200 text-green-800 text-xs font-medium px-2 py-1 rounded-full">ENDPOINT EFFECTS</span>
                                              </div>
                                            </div>
                                            <div className="space-y-3">
                                              {chain.endpoints.environment.map((effect, index) => (
                                                <div key={index} className="bg-white rounded-lg p-4 border border-green-100">
                                                  <div className="flex justify-between items-start mb-2">
                                                    <h6 className="font-semibold text-gray-800">{effect.category}</h6>
                                                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                                                      effect.severity === 'High' ? 'bg-red-100 text-red-800' :
                                                      effect.severity === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                                                      'bg-green-100 text-green-800'
                                                    }`}>
                                                      {effect.severity}
                                                    </span>
                                                  </div>
                                                  <p className="text-sm font-medium text-gray-700 mb-1">{effect.impact}</p>
                                                  <p className="text-xs text-gray-600">{effect.description}</p>
                                                </div>
                                              ))}
                                            </div>
                                          </div>

                                          {/* Human Health Effects */}
                                          <div className="bg-pink-50 rounded-xl p-6 border border-pink-200">
                                            <div className="flex items-center mb-4">
                                              <div className="w-10 h-10 bg-gradient-to-br from-pink-500 to-rose-600 rounded-lg flex items-center justify-center mr-3">
                                                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                </svg>
                                              </div>
                                              <div>
                                                <h5 className="text-lg font-semibold text-gray-900">Human Health Impact</h5>
                                                <span className="bg-pink-200 text-pink-800 text-xs font-medium px-2 py-1 rounded-full">ENDPOINT EFFECTS</span>
                                              </div>
                                            </div>
                                            <div className="space-y-3">
                                              {chain.endpoints.humanHealth.map((effect, index) => (
                                                <div key={index} className="bg-white rounded-lg p-4 border border-pink-100">
                                                  <div className="flex justify-between items-start mb-2">
                                                    <h6 className="font-semibold text-gray-800">{effect.category}</h6>
                                                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                                                      effect.severity === 'High' ? 'bg-red-100 text-red-800' :
                                                      effect.severity === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                                                      'bg-green-100 text-green-800'
                                                    }`}>
                                                      {effect.severity}
                                                    </span>
                                                  </div>
                                                  <p className="text-sm font-medium text-gray-700 mb-1">{effect.impact}</p>
                                                  <p className="text-xs text-gray-600">{effect.description}</p>
                                                </div>
                                              ))}
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    ));
                                  })()}
                                </div>

                                {/* Impact Summary Dashboard */}
                                <div className="mt-8 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-6 border border-purple-200">
                                  <h4 className="text-xl font-bold text-gray-900 mb-6 text-center">Impact Summary Dashboard</h4>
                                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                    <div className="bg-white rounded-lg p-4 text-center shadow-sm">
                                      <div className="text-2xl font-bold text-red-600">
                                        {processOutputs.filter(o => o.name.includes('Carbon dioxide')).reduce((sum, o) => sum + o.amount, 0).toFixed(1)}
                                      </div>
                                      <div className="text-sm text-gray-600">kg CO₂ Total</div>
                                      <div className="text-xs text-red-600 font-medium">Climate Impact</div>
                                    </div>
                                    <div className="bg-white rounded-lg p-4 text-center shadow-sm">
                                      <div className="text-2xl font-bold text-orange-600">4</div>
                                      <div className="text-sm text-gray-600">Emission Types</div>
                                      <div className="text-xs text-orange-600 font-medium">Pollutant Sources</div>
                                    </div>
                                    <div className="bg-white rounded-lg p-4 text-center shadow-sm">
                                      <div className="text-2xl font-bold text-green-600">8</div>
                                      <div className="text-sm text-gray-600">Environmental Effects</div>
                                      <div className="text-xs text-green-600 font-medium">Ecosystem Impacts</div>
                                    </div>
                                    <div className="bg-white rounded-lg p-4 text-center shadow-sm">
                                      <div className="text-2xl font-bold text-pink-600">8</div>
                                      <div className="text-sm text-gray-600">Health Effects</div>
                                      <div className="text-xs text-pink-600 font-medium">Human Health Risks</div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      )}

                      {activeProcessTab === 'lcia-analysis' && (
                        <div className="space-y-6">
                          {!selectedLCIAMethod ? (
                            /* LCIA Method Selection */
                            <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">
                              <div className="text-center mb-8">
                                <div className="flex items-center justify-center mb-4">
                                  <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg mr-4">
                                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                    </svg>
                                  </div>
                                  <div>
                                    <h2 className="text-3xl font-bold text-gray-900">LCIA Method Selection</h2>
                                    <p className="text-gray-600 mt-2">Choose your Life Cycle Impact Assessment methodology</p>
                                  </div>
                                </div>
                              </div>

                              {/* LCIA Method Cards */}
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {/* ReCiPe Method */}
                                <div className="group cursor-pointer transform hover:scale-105 transition-all duration-300">
                                  <div 
                                    onClick={() => {
                                      setSelectedLCIAMethod('ReCiPe')
                                      setShowLCIAResults(true)
                                    }}
                                    className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6 border-2 border-green-200 hover:border-green-400 hover:shadow-xl transition-all duration-300"
                                  >
                                    <div className="flex items-center mb-4">
                                      <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center mr-4">
                                        <span className="text-xl font-bold text-white">R</span>
                                      </div>
                                      <div>
                                        <h3 className="text-xl font-bold text-gray-900">ReCiPe 2016</h3>
                                        <p className="text-sm text-green-600 font-medium">Hierarchist (H)</p>
                                      </div>
                                    </div>
                                    <p className="text-gray-700 text-sm mb-4">
                                      Comprehensive method covering 18 midpoint and 3 endpoint indicators. 
                                      Most widely used for product LCA studies.
                                    </p>
                                    <div className="space-y-2 text-xs">
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Midpoint Categories:</span>
                                        <span className="font-medium text-green-700">18</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Endpoint Categories:</span>
                                        <span className="font-medium text-green-700">3</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Geographic Scope:</span>
                                        <span className="font-medium text-green-700">Global</span>
                                      </div>
                                    </div>
                                    <div className="mt-4 bg-green-100 rounded-lg p-3">
                                      <p className="text-xs text-green-800 font-medium">
                                        ✓ Climate Change ✓ Acidification ✓ Human Health ✓ Ecosystems
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                {/* CML Method */}
                                <div className="group cursor-pointer transform hover:scale-105 transition-all duration-300">
                                  <div 
                                    onClick={() => {
                                      setSelectedLCIAMethod('CML')
                                      setShowLCIAResults(true)
                                    }}
                                    className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-6 border-2 border-blue-200 hover:border-blue-400 hover:shadow-xl transition-all duration-300"
                                  >
                                    <div className="flex items-center mb-4">
                                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-lg flex items-center justify-center mr-4">
                                        <span className="text-xl font-bold text-white">C</span>
                                      </div>
                                      <div>
                                        <h3 className="text-xl font-bold text-gray-900">CML-IA 2001</h3>
                                        <p className="text-sm text-blue-600 font-medium">Baseline</p>
                                      </div>
                                    </div>
                                    <p className="text-gray-700 text-sm mb-4">
                                      Problem-oriented midpoint approach. Established methodology 
                                      focusing on environmental mechanisms.
                                    </p>
                                    <div className="space-y-2 text-xs">
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Midpoint Categories:</span>
                                        <span className="font-medium text-blue-700">11</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Endpoint Categories:</span>
                                        <span className="font-medium text-blue-700">0</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Geographic Scope:</span>
                                        <span className="font-medium text-blue-700">Europe/Global</span>
                                      </div>
                                    </div>
                                    <div className="mt-4 bg-blue-100 rounded-lg p-3">
                                      <p className="text-xs text-blue-800 font-medium">
                                        ✓ GWP ✓ ODP ✓ Acidification ✓ Eutrophication ✓ Toxicity
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                {/* IMPACT Method */}
                                <div className="group cursor-pointer transform hover:scale-105 transition-all duration-300">
                                  <div 
                                    onClick={() => {
                                      setSelectedLCIAMethod('IMPACT')
                                      setShowLCIAResults(true)
                                    }}
                                    className="bg-gradient-to-br from-orange-50 to-red-50 rounded-xl p-6 border-2 border-orange-200 hover:border-orange-400 hover:shadow-xl transition-all duration-300"
                                  >
                                    <div className="flex items-center mb-4">
                                      <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg flex items-center justify-center mr-4">
                                        <span className="text-xl font-bold text-white">I</span>
                                      </div>
                                      <div>
                                        <h3 className="text-xl font-bold text-gray-900">IMPACT 2002+</h3>
                                        <p className="text-sm text-orange-600 font-medium">Damage-oriented</p>
                                      </div>
                                    </div>
                                    <p className="text-gray-700 text-sm mb-4">
                                      Links midpoint categories to endpoint damage categories. 
                                      Combines midpoint and endpoint approaches.
                                    </p>
                                    <div className="space-y-2 text-xs">
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Midpoint Categories:</span>
                                        <span className="font-medium text-orange-700">14</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Endpoint Categories:</span>
                                        <span className="font-medium text-orange-700">4</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Geographic Scope:</span>
                                        <span className="font-medium text-orange-700">Europe</span>
                                      </div>
                                    </div>
                                    <div className="mt-4 bg-orange-100 rounded-lg p-3">
                                      <p className="text-xs text-orange-800 font-medium">
                                        ✓ Human Health ✓ Ecosystem Quality ✓ Resources ✓ Climate
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                {/* TRACI Method */}
                                <div className="group cursor-pointer transform hover:scale-105 transition-all duration-300">
                                  <div 
                                    onClick={() => {
                                      setSelectedLCIAMethod('TRACI')
                                      setShowLCIAResults(true)
                                    }}
                                    className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-6 border-2 border-purple-200 hover:border-purple-400 hover:shadow-xl transition-all duration-300"
                                  >
                                    <div className="flex items-center mb-4">
                                      <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center mr-4">
                                        <span className="text-xl font-bold text-white">T</span>
                                      </div>
                                      <div>
                                        <h3 className="text-xl font-bold text-gray-900">TRACI 2.1</h3>
                                        <p className="text-sm text-purple-600 font-medium">US EPA</p>
                                      </div>
                                    </div>
                                    <p className="text-gray-700 text-sm mb-4">
                                      US Environmental Protection Agency method. 
                                      Specifically designed for North American conditions.
                                    </p>
                                    <div className="space-y-2 text-xs">
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Midpoint Categories:</span>
                                        <span className="font-medium text-purple-700">10</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Endpoint Categories:</span>
                                        <span className="font-medium text-purple-700">0</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Geographic Scope:</span>
                                        <span className="font-medium text-purple-700">North America</span>
                                      </div>
                                    </div>
                                    <div className="mt-4 bg-purple-100 rounded-lg p-3">
                                      <p className="text-xs text-purple-800 font-medium">
                                        ✓ Climate Change ✓ Acidification ✓ Smog ✓ Ecotoxicity
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                {/* EDIP Method */}
                                <div className="group cursor-pointer transform hover:scale-105 transition-all duration-300">
                                  <div 
                                    onClick={() => {
                                      setSelectedLCIAMethod('EDIP')
                                      setShowLCIAResults(true)
                                    }}
                                    className="bg-gradient-to-br from-teal-50 to-cyan-50 rounded-xl p-6 border-2 border-teal-200 hover:border-teal-400 hover:shadow-xl transition-all duration-300"
                                  >
                                    <div className="flex items-center mb-4">
                                      <div className="w-12 h-12 bg-gradient-to-br from-teal-500 to-cyan-600 rounded-lg flex items-center justify-center mr-4">
                                        <span className="text-xl font-bold text-white">E</span>
                                      </div>
                                      <div>
                                        <h3 className="text-xl font-bold text-gray-900">EDIP 2003</h3>
                                        <p className="text-sm text-teal-600 font-medium">Danish LCA</p>
                                      </div>
                                    </div>
                                    <p className="text-gray-700 text-sm mb-4">
                                      Environmental Design of Industrial Products. 
                                      Danish methodology with Nordic/European focus.
                                    </p>
                                    <div className="space-y-2 text-xs">
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Midpoint Categories:</span>
                                        <span className="font-medium text-teal-700">12</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Endpoint Categories:</span>
                                        <span className="font-medium text-teal-700">0</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Geographic Scope:</span>
                                        <span className="font-medium text-teal-700">Denmark/Europe</span>
                                      </div>
                                    </div>
                                    <div className="mt-4 bg-teal-100 rounded-lg p-3">
                                      <p className="text-xs text-teal-800 font-medium">
                                        ✓ Global Warming ✓ Acidification ✓ Resources ✓ Waste
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                {/* Eco-indicator Method */}
                                <div className="group cursor-pointer transform hover:scale-105 transition-all duration-300">
                                  <div 
                                    onClick={() => {
                                      setSelectedLCIAMethod('Eco-indicator')
                                      setShowLCIAResults(true)
                                    }}
                                    className="bg-gradient-to-br from-indigo-50 to-blue-50 rounded-xl p-6 border-2 border-indigo-200 hover:border-indigo-400 hover:shadow-xl transition-all duration-300"
                                  >
                                    <div className="flex items-center mb-4">
                                      <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-lg flex items-center justify-center mr-4">
                                        <span className="text-xl font-bold text-white">99</span>
                                      </div>
                                      <div>
                                        <h3 className="text-xl font-bold text-gray-900">Eco-indicator 99</h3>
                                        <p className="text-sm text-indigo-600 font-medium">Endpoint</p>
                                      </div>
                                    </div>
                                    <p className="text-gray-700 text-sm mb-4">
                                      Damage-oriented method focusing on three endpoint categories. 
                                      Single score aggregation available.
                                    </p>
                                    <div className="space-y-2 text-xs">
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Midpoint Categories:</span>
                                        <span className="font-medium text-indigo-700">11</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Endpoint Categories:</span>
                                        <span className="font-medium text-indigo-700">3</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Geographic Scope:</span>
                                        <span className="font-medium text-indigo-700">Europe</span>
                                      </div>
                                    </div>
                                    <div className="mt-4 bg-indigo-100 rounded-lg p-3">
                                      <p className="text-xs text-indigo-800 font-medium">
                                        ✓ Human Health ✓ Ecosystem Quality ✓ Resources
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Info Box */}
                              <div className="mt-8 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200">
                                <div className="flex items-start space-x-4">
                                  <div className="flex-shrink-0">
                                    <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                  </div>
                                  <div>
                                    <h4 className="text-lg font-semibold text-gray-900 mb-2">Choose Your LCIA Method</h4>
                                    <p className="text-gray-700 text-sm mb-3">
                                      Each method has different characterization factors, geographic scope, and impact categories. 
                                      Select the method most appropriate for your study objectives and geographic context.
                                    </p>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                                      <div>
                                        <span className="font-medium text-gray-800">For comprehensive global analysis:</span>
                                        <span className="text-blue-600 ml-1">ReCiPe 2016</span>
                                      </div>
                                      <div>
                                        <span className="font-medium text-gray-800">For North American studies:</span>
                                        <span className="text-purple-600 ml-1">TRACI 2.1</span>
                                      </div>
                                      <div>
                                        <span className="font-medium text-gray-800">For endpoint focus:</span>
                                        <span className="text-orange-600 ml-1">IMPACT 2002+</span>
                                      </div>
                                      <div>
                                        <span className="font-medium text-gray-800">For European context:</span>
                                        <span className="text-blue-600 ml-1">CML-IA or EDIP</span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ) : (
                            /* LCIA Results Display */
                            <div className="space-y-6">
                              {/* Header with Method Info */}
                              <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                                <div className="flex justify-between items-start mb-4">
                                  <div className="flex items-center">
                                    <div className={`w-16 h-16 bg-gradient-to-br rounded-xl flex items-center justify-center shadow-lg mr-4 ${
                                      selectedLCIAMethod === 'ReCiPe' ? 'from-green-500 to-emerald-600' :
                                      selectedLCIAMethod === 'CML' ? 'from-blue-500 to-cyan-600' :
                                      selectedLCIAMethod === 'IMPACT' ? 'from-orange-500 to-red-600' :
                                      selectedLCIAMethod === 'TRACI' ? 'from-purple-500 to-pink-600' :
                                      selectedLCIAMethod === 'EDIP' ? 'from-teal-500 to-cyan-600' :
                                      'from-indigo-500 to-blue-600'
                                    }`}>
                                      <span className="text-2xl font-bold text-white">
                                        {selectedLCIAMethod === 'ReCiPe' ? 'R' :
                                         selectedLCIAMethod === 'CML' ? 'C' :
                                         selectedLCIAMethod === 'IMPACT' ? 'I' :
                                         selectedLCIAMethod === 'TRACI' ? 'T' :
                                         selectedLCIAMethod === 'EDIP' ? 'E' :
                                         '99'}
                                      </span>
                                    </div>
                                    <div>
                                      <h2 className="text-2xl font-bold text-gray-900">
                                        {selectedLCIAMethod} Impact Assessment Results
                                      </h2>
                                      <p className="text-gray-600">Steel Bolt Manufacturing Process Analysis</p>
                                    </div>
                                  </div>
                                  <button
                                    onClick={() => {
                                      setSelectedLCIAMethod(null)
                                      setShowLCIAResults(false)
                                    }}
                                    className="px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors duration-200"
                                  >
                                    Change Method
                                  </button>
                                </div>
                              </div>

                              {(() => {
                                // Mock LCIA Results based on selected method
                                const lciaResults = {
                                  'ReCiPe': {
                                    midpoint: [
                                      { category: 'Climate Change', value: 4.2, unit: 'kg CO2-eq', severity: 'high', description: 'Global warming potential over 100 years' },
                                      { category: 'Ozone Depletion', value: 2.1e-7, unit: 'kg CFC11-eq', severity: 'low', description: 'Stratospheric ozone depletion potential' },
                                      { category: 'Terrestrial Acidification', value: 0.032, unit: 'kg SO2-eq', severity: 'medium', description: 'Potential for environmental acidification' },
                                      { category: 'Freshwater Eutrophication', value: 0.0012, unit: 'kg P-eq', severity: 'low', description: 'Phosphorus enrichment in freshwater' },
                                      { category: 'Marine Eutrophication', value: 0.00089, unit: 'kg N-eq', severity: 'low', description: 'Nitrogen enrichment in marine systems' },
                                      { category: 'Human Toxicity', value: 0.67, unit: 'kg 1,4-DCB-eq', severity: 'medium', description: 'Potential effects on human health' },
                                      { category: 'Photochemical Oxidation', value: 0.0089, unit: 'kg NMVOC-eq', severity: 'low', description: 'Ground-level ozone formation potential' },
                                      { category: 'Particulate Matter Formation', value: 0.011, unit: 'kg PM2.5-eq', severity: 'medium', description: 'Primary and secondary PM formation' },
                                      { category: 'Terrestrial Ecotoxicity', value: 0.12, unit: 'kg 1,4-DCB-eq', severity: 'low', description: 'Effects on terrestrial ecosystems' },
                                      { category: 'Freshwater Ecotoxicity', value: 0.045, unit: 'kg 1,4-DCB-eq', severity: 'low', description: 'Effects on freshwater ecosystems' },
                                      { category: 'Marine Ecotoxicity', value: 0.038, unit: 'kg 1,4-DCB-eq', severity: 'low', description: 'Effects on marine ecosystems' },
                                      { category: 'Ionizing Radiation', value: 0.23, unit: 'kBq Co-60-eq', severity: 'low', description: 'Human health effects from ionizing radiation' },
                                      { category: 'Agricultural Land Occupation', value: 0.0034, unit: 'm2*a', severity: 'low', description: 'Agricultural land occupation time' },
                                      { category: 'Urban Land Occupation', value: 0.00012, unit: 'm2*a', severity: 'low', description: 'Urban land occupation time' },
                                      { category: 'Natural Land Transformation', value: 1.2e-6, unit: 'm2', severity: 'low', description: 'Transformation of natural land' },
                                      { category: 'Water Depletion', value: 0.0089, unit: 'm3', severity: 'low', description: 'Regional water scarcity' },
                                      { category: 'Metal Depletion', value: 0.34, unit: 'kg Fe-eq', severity: 'medium', description: 'Depletion of metal resources' },
                                      { category: 'Fossil Depletion', value: 1.2, unit: 'kg oil-eq', severity: 'medium', description: 'Depletion of fossil fuel resources' }
                                    ],
                                    endpoint: [
                                      { category: 'Human Health', value: 4.2e-5, unit: 'DALY', severity: 'medium', description: 'Disability-Adjusted Life Years' },
                                      { category: 'Ecosystems', value: 2.1e-6, unit: 'species*yr', severity: 'low', description: 'Potentially disappeared fraction of species' },
                                      { category: 'Resources', value: 1.2, unit: 'USD2013', severity: 'medium', description: 'Increased costs due to resource extraction' }
                                    ]
                                  },
                                  'CML': {
                                    midpoint: [
                                      { category: 'Abiotic Depletion', value: 0.00034, unit: 'kg Sb-eq', severity: 'low', description: 'Depletion of abiotic resources' },
                                      { category: 'Abiotic Depletion (fossil)', value: 58.2, unit: 'MJ', severity: 'high', description: 'Depletion of fossil fuel resources' },
                                      { category: 'Global Warming Potential', value: 4.2, unit: 'kg CO2-eq', severity: 'high', description: 'Climate change potential (100 years)' },
                                      { category: 'Ozone Layer Depletion', value: 2.1e-7, unit: 'kg CFC-11-eq', severity: 'low', description: 'Stratospheric ozone depletion' },
                                      { category: 'Human Toxicity', value: 0.89, unit: 'kg 1,4-DB-eq', severity: 'medium', description: 'Human toxicity potential' },
                                      { category: 'Fresh Water Aquatic Ecotoxicity', value: 0.067, unit: 'kg 1,4-DB-eq', severity: 'low', description: 'Freshwater ecotoxicity potential' },
                                      { category: 'Marine Aquatic Ecotoxicity', value: 1230, unit: 'kg 1,4-DB-eq', severity: 'medium', description: 'Marine ecotoxicity potential' },
                                      { category: 'Terrestrial Ecotoxicity', value: 0.0056, unit: 'kg 1,4-DB-eq', severity: 'low', description: 'Terrestrial ecotoxicity potential' },
                                      { category: 'Photochemical Oxidation', value: 0.0089, unit: 'kg C2H4-eq', severity: 'low', description: 'Photochemical ozone creation potential' },
                                      { category: 'Acidification', value: 0.032, unit: 'kg SO2-eq', severity: 'medium', description: 'Acidification potential' },
                                      { category: 'Eutrophication', value: 0.0067, unit: 'kg PO4-eq', severity: 'low', description: 'Eutrophication potential' }
                                    ],
                                    endpoint: []
                                  },
                                  'IMPACT': {
                                    midpoint: [
                                      { category: 'Carcinogens', value: 0.00034, unit: 'CTUh', severity: 'medium', description: 'Human carcinogenic effects' },
                                      { category: 'Non-carcinogens', value: 0.00089, unit: 'CTUh', severity: 'medium', description: 'Human non-carcinogenic effects' },
                                      { category: 'Respiratory inorganics', value: 1.2e-5, unit: 'PM2.5-eq', severity: 'medium', description: 'Respiratory effects from inorganics' },
                                      { category: 'Ionizing radiation', value: 0.23, unit: 'Bq C-14-eq', severity: 'low', description: 'Ionizing radiation effects' },
                                      { category: 'Ozone layer depletion', value: 2.1e-7, unit: 'kg CFC-11-eq', severity: 'low', description: 'Stratospheric ozone depletion' },
                                      { category: 'Respiratory organics', value: 0.0089, unit: 'kg C2H4-eq', severity: 'low', description: 'Respiratory effects from organics' },
                                      { category: 'Aquatic ecotoxicity', value: 67.2, unit: 'CTUe', severity: 'medium', description: 'Aquatic ecosystem toxicity' },
                                      { category: 'Terrestrial ecotoxicity', value: 89.1, unit: 'CTUe', severity: 'medium', description: 'Terrestrial ecosystem toxicity' },
                                      { category: 'Terrestrial acid/nutri', value: 0.032, unit: 'kg SO2-eq', severity: 'medium', description: 'Terrestrial acidification and nutrification' },
                                      { category: 'Land occupation', value: 0.0034, unit: 'm2*yr', severity: 'low', description: 'Land occupation impact' },
                                      { category: 'Aquatic acidification', value: 0.0089, unit: 'kg SO2-eq', severity: 'low', description: 'Aquatic acidification' },
                                      { category: 'Aquatic eutrophication', value: 0.0067, unit: 'kg PO4-eq', severity: 'low', description: 'Aquatic eutrophication' },
                                      { category: 'Global warming', value: 4.2, unit: 'kg CO2-eq', severity: 'high', description: 'Global warming potential' },
                                      { category: 'Non-renewable energy', value: 58.2, unit: 'MJ primary', severity: 'high', description: 'Non-renewable energy consumption' },
                                      { category: 'Mineral extraction', value: 0.34, unit: 'MJ surplus', severity: 'medium', description: 'Mineral resource extraction' }
                                    ],
                                    endpoint: [
                                      { category: 'Human Health', value: 4.2e-5, unit: 'DALY', severity: 'medium', description: 'Human health damage' },
                                      { category: 'Ecosystem Quality', value: 2.1e-6, unit: 'PDF*m2*yr', severity: 'low', description: 'Ecosystem quality damage' },
                                      { category: 'Climate Change', value: 4.2, unit: 'kg CO2-eq', severity: 'high', description: 'Climate change damage' },
                                      { category: 'Resources', value: 58.2, unit: 'MJ primary', severity: 'high', description: 'Resource depletion damage' }
                                    ]
                                  },
                                  'TRACI': {
                                    midpoint: [
                                      { category: 'Ozone Depletion', value: 2.1e-7, unit: 'kg CFC-11-eq', severity: 'low', description: 'Ozone depletion potential' },
                                      { category: 'Global Warming Potential', value: 4.2, unit: 'kg CO2-eq', severity: 'high', description: 'Global warming potential (100 years)' },
                                      { category: 'Acidification', value: 0.032, unit: 'kg SO2-eq', severity: 'medium', description: 'Acidification potential' },
                                      { category: 'Eutrophication', value: 0.0067, unit: 'kg N-eq', severity: 'low', description: 'Eutrophication potential' },
                                      { category: 'Smog Formation', value: 0.0089, unit: 'kg NOx-eq', severity: 'low', description: 'Photochemical ozone creation potential' },
                                      { category: 'Human Health - Criteria', value: 1.2e-5, unit: 'PM2.5-eq', severity: 'medium', description: 'Human health effects from criteria pollutants' },
                                      { category: 'Human Health - Cancer', value: 0.00034, unit: 'CTUh', severity: 'medium', description: 'Human cancer effects' },
                                      { category: 'Human Health - Non-cancer', value: 0.00089, unit: 'CTUh', severity: 'medium', description: 'Human non-cancer effects' },
                                      { category: 'Ecotoxicity', value: 67.2, unit: 'CTUe', severity: 'medium', description: 'Ecosystem toxicity effects' },
                                      { category: 'Fossil Fuel Depletion', value: 1.2, unit: 'kg oil-eq', severity: 'medium', description: 'Fossil fuel resource depletion' }
                                    ],
                                    endpoint: []
                                  },
                                  'EDIP': {
                                    midpoint: [
                                      { category: 'Global Warming', value: 4.2, unit: 'kg CO2-eq', severity: 'high', description: 'Global warming potential (100 years)' },
                                      { category: 'Ozone Depletion', value: 2.1e-7, unit: 'kg CFC-11-eq', severity: 'low', description: 'Ozone depletion potential' },
                                      { category: 'Acidification', value: 0.032, unit: 'kg SO2-eq', severity: 'medium', description: 'Acidification potential' },
                                      { category: 'Terrestrial Eutrophication', value: 0.0045, unit: 'kg NO3-eq', severity: 'low', description: 'Terrestrial eutrophication potential' },
                                      { category: 'Aquatic Eutrophication N', value: 0.0023, unit: 'kg NO3-eq', severity: 'low', description: 'Aquatic eutrophication (nitrogen)' },
                                      { category: 'Aquatic Eutrophication P', value: 0.0012, unit: 'kg PO4-eq', severity: 'low', description: 'Aquatic eutrophication (phosphorus)' },
                                      { category: 'Photochemical Ozone', value: 0.0089, unit: 'kg C2H4-eq', severity: 'low', description: 'Photochemical ozone formation' },
                                      { category: 'Human Toxicity', value: 0.89, unit: 'kg 1,4-DB-eq', severity: 'medium', description: 'Human toxicity potential' },
                                      { category: 'Ecotoxicity (chronic)', value: 0.067, unit: 'kg 1,4-DB-eq', severity: 'low', description: 'Chronic ecotoxicity effects' },
                                      { category: 'Resources (all)', value: 58.2, unit: 'person*reserve', severity: 'high', description: 'Resource consumption' },
                                      { category: 'Waste (hazardous)', value: 0.0012, unit: 'kg', severity: 'low', description: 'Hazardous waste generation' },
                                      { category: 'Waste (non-hazardous)', value: 0.089, unit: 'kg', severity: 'low', description: 'Non-hazardous waste generation' }
                                    ],
                                    endpoint: []
                                  },
                                  'Eco-indicator': {
                                    midpoint: [
                                      { category: 'Carcinogens', value: 0.023, unit: 'DALY', severity: 'medium', description: 'Human health effects from carcinogens' },
                                      { category: 'Resp. organics', value: 3.4e-8, unit: 'DALY', severity: 'low', description: 'Respiratory effects from organics' },
                                      { category: 'Resp. inorganics', value: 1.2e-5, unit: 'DALY', severity: 'medium', description: 'Respiratory effects from inorganics' },
                                      { category: 'Climate change', value: 0.00089, unit: 'DALY', severity: 'high', description: 'Climate change health effects' },
                                      { category: 'Radiation', value: 2.3e-9, unit: 'DALY', severity: 'low', description: 'Ionizing radiation effects' },
                                      { category: 'Ozone layer', value: 1.2e-10, unit: 'DALY', severity: 'low', description: 'Ozone layer depletion effects' },
                                      { category: 'Ecotoxicity', value: 0.089, unit: 'PAF*m2*yr', severity: 'medium', description: 'Ecosystem toxicity effects' },
                                      { category: 'Acidification/Eutrophication', value: 0.0045, unit: 'PDF*m2*yr', severity: 'low', description: 'Acidification and eutrophication' },
                                      { category: 'Land use', value: 0.0034, unit: 'PDF*m2*yr', severity: 'low', description: 'Land use transformation' },
                                      { category: 'Minerals', value: 0.34, unit: 'MJ surplus', severity: 'medium', description: 'Mineral resource extraction' },
                                      { category: 'Fossil fuels', value: 1.2, unit: 'MJ surplus', severity: 'medium', description: 'Fossil fuel extraction' }
                                    ],
                                    endpoint: [
                                      { category: 'Human Health', value: 0.001, unit: 'DALY', severity: 'medium', description: 'Total human health damage' },
                                      { category: 'Ecosystem Quality', value: 0.093, unit: 'PDF*m2*yr', severity: 'low', description: 'Total ecosystem quality damage' },
                                      { category: 'Resources', value: 1.54, unit: 'MJ surplus', severity: 'medium', description: 'Total resource damage' }
                                    ]
                                  }
                                };

                                const results = lciaResults[selectedLCIAMethod as keyof typeof lciaResults];
                                
                                return (
                                  <>
                                    {/* Midpoint Results */}
                                    <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                                      <div className="flex items-center mb-6">
                                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg mr-4">
                                          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                          </svg>
                                        </div>
                                        <div>
                                          <h3 className="text-2xl font-bold text-gray-900">Midpoint Impact Categories</h3>
                                          <p className="text-gray-600">Environmental problem-oriented indicators</p>
                                        </div>
                                      </div>

                                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {results.midpoint.map((impact, index) => (
                                          <div key={index} className={`p-4 rounded-xl border-2 transition-all duration-200 hover:shadow-lg ${
                                            impact.severity === 'high' ? 'bg-red-50 border-red-200 hover:border-red-300' :
                                            impact.severity === 'medium' ? 'bg-yellow-50 border-yellow-200 hover:border-yellow-300' :
                                            'bg-green-50 border-green-200 hover:border-green-300'
                                          }`}>
                                            <div className="flex justify-between items-start mb-2">
                                              <h4 className="font-semibold text-gray-900 text-sm">{impact.category}</h4>
                                              <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                                                impact.severity === 'high' ? 'bg-red-100 text-red-800' :
                                                impact.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                                'bg-green-100 text-green-800'
                                              }`}>
                                                {impact.severity.toUpperCase()}
                                              </span>
                                            </div>
                                            <div className="text-lg font-bold text-gray-800 mb-1">
                                              {typeof impact.value === 'number' && impact.value < 0.001 ? 
                                                impact.value.toExponential(2) : 
                                                typeof impact.value === 'number' ? 
                                                  impact.value.toLocaleString(undefined, { maximumFractionDigits: 4 }) : 
                                                  impact.value
                                              }
                                            </div>
                                            <div className="text-xs text-gray-600 font-medium mb-2">{impact.unit}</div>
                                            <p className="text-xs text-gray-700">{impact.description}</p>
                                          </div>
                                        ))}
                                      </div>
                                    </div>

                                    {/* Endpoint Results (if available) */}
                                    {results.endpoint.length > 0 && (
                                      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                                        <div className="flex items-center mb-6">
                                          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center shadow-lg mr-4">
                                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                                            </svg>
                                          </div>
                                          <div>
                                            <h3 className="text-2xl font-bold text-gray-900">Endpoint Impact Categories</h3>
                                            <p className="text-gray-600">Damage-oriented indicators</p>
                                          </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                          {results.endpoint.map((impact, index) => (
                                            <div key={index} className={`p-6 rounded-xl border-2 transition-all duration-200 hover:shadow-lg ${
                                              impact.severity === 'high' ? 'bg-red-50 border-red-200 hover:border-red-300' :
                                              impact.severity === 'medium' ? 'bg-yellow-50 border-yellow-200 hover:border-yellow-300' :
                                              'bg-green-50 border-green-200 hover:border-green-300'
                                            }`}>
                                              <div className="flex justify-between items-start mb-3">
                                                <h4 className="font-bold text-gray-900 text-lg">{impact.category}</h4>
                                                <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                                                  impact.severity === 'high' ? 'bg-red-100 text-red-800' :
                                                  impact.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                                  'bg-green-100 text-green-800'
                                                }`}>
                                                  {impact.severity.toUpperCase()}
                                                </span>
                                              </div>
                                              <div className="text-2xl font-bold text-gray-800 mb-2">
                                                {typeof impact.value === 'number' && impact.value < 0.001 ? 
                                                  impact.value.toExponential(2) : 
                                                  typeof impact.value === 'number' ? 
                                                    impact.value.toLocaleString(undefined, { maximumFractionDigits: 4 }) : 
                                                    impact.value
                                                }
                                              </div>
                                              <div className="text-sm text-gray-600 font-medium mb-3">{impact.unit}</div>
                                              <p className="text-sm text-gray-700">{impact.description}</p>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}

                                    {/* Impact Visualization */}
                                    <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                                      <div className="flex items-center mb-6">
                                        <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-teal-600 rounded-xl flex items-center justify-center shadow-lg mr-4">
                                          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                          </svg>
                                        </div>
                                        <div>
                                          <h3 className="text-2xl font-bold text-gray-900">Impact Contribution Analysis</h3>
                                          <p className="text-gray-600">Relative contribution of highest impact categories</p>
                                        </div>
                                      </div>

                                      {/* Top Impacts Bar Chart */}
                                      <div className="space-y-4">
                                        {results.midpoint
                                          .filter(impact => impact.severity === 'high' || impact.severity === 'medium')
                                          .slice(0, 8)
                                          .map((impact, index) => {
                                            const maxValue = Math.max(...results.midpoint.map(i => typeof i.value === 'number' ? i.value : 0));
                                            const percentage = typeof impact.value === 'number' ? (impact.value / maxValue) * 100 : 0;
                                            
                                            return (
                                              <div key={index} className="space-y-2">
                                                <div className="flex justify-between items-center">
                                                  <span className="font-medium text-gray-800 text-sm">{impact.category}</span>
                                                  <div className="flex items-center space-x-2">
                                                    <span className="text-sm font-bold text-gray-700">
                                                      {typeof impact.value === 'number' && impact.value < 0.001 ? 
                                                        impact.value.toExponential(2) : 
                                                        typeof impact.value === 'number' ? 
                                                          impact.value.toLocaleString(undefined, { maximumFractionDigits: 3 }) : 
                                                          impact.value
                                                      }
                                                    </span>
                                                    <span className="text-xs text-gray-500">{impact.unit}</span>
                                                  </div>
                                                </div>
                                                <div className="w-full bg-gray-200 rounded-full h-3">
                                                  <div 
                                                    className={`h-3 rounded-full transition-all duration-1000 ${
                                                      impact.severity === 'high' ? 'bg-gradient-to-r from-red-500 to-red-600' :
                                                      'bg-gradient-to-r from-yellow-500 to-yellow-600'
                                                    }`}
                                                    style={{ width: `${Math.max(percentage, 5)}%` }}
                                                  ></div>
                                                </div>
                                              </div>
                                            );
                                          })}
                                      </div>
                                    </div>

                                    {/* Method Information */}
                                    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200">
                                      <h4 className="text-lg font-bold text-gray-900 mb-4">About {selectedLCIAMethod} Method</h4>
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                                        <div>
                                          <h5 className="font-semibold text-gray-800 mb-2">Method Characteristics</h5>
                                          <ul className="space-y-1 text-gray-700">
                                            {selectedLCIAMethod === 'ReCiPe' && (
                                              <>
                                                <li>• Harmonized approach combining midpoint and endpoint</li>
                                                <li>• Three perspectives: Individualist, Hierarchist, Egalitarian</li>
                                                <li>• Global scope with European focus</li>
                                                <li>• 18 midpoint and 3 endpoint categories</li>
                                              </>
                                            )}
                                            {selectedLCIAMethod === 'CML' && (
                                              <>
                                                <li>• Problem-oriented midpoint approach</li>
                                                <li>• Well-established characterization factors</li>
                                                <li>• Focus on environmental mechanisms</li>
                                                <li>• Primarily European perspective</li>
                                              </>
                                            )}
                                            {selectedLCIAMethod === 'IMPACT' && (
                                              <>
                                                <li>• Combines midpoint and endpoint approaches</li>
                                                <li>• Links midpoint to damage categories</li>
                                                <li>• 14 midpoint and 4 endpoint categories</li>
                                                <li>• European characterization factors</li>
                                              </>
                                            )}
                                            {selectedLCIAMethod === 'TRACI' && (
                                              <>
                                                <li>• US EPA methodology</li>
                                                <li>• North American characterization factors</li>
                                                <li>• USEtox integration for toxicity</li>
                                                <li>• Focus on US environmental conditions</li>
                                              </>
                                            )}
                                            {selectedLCIAMethod === 'EDIP' && (
                                              <>
                                                <li>• Danish LCA methodology</li>
                                                <li>• Nordic/European characterization</li>
                                                <li>• Focus on site-dependent impacts</li>
                                                <li>• Resource and waste categories</li>
                                              </>
                                            )}
                                            {selectedLCIAMethod === 'Eco-indicator' && (
                                              <>
                                                <li>• Damage-oriented approach</li>
                                                <li>• Single score aggregation</li>
                                                <li>• Three endpoint damage categories</li>
                                                <li>• European characterization factors</li>
                                              </>
                                            )}
                                          </ul>
                                        </div>
                                        <div>
                                          <h5 className="font-semibold text-gray-800 mb-2">Key Applications</h5>
                                          <ul className="space-y-1 text-gray-700">
                                            {selectedLCIAMethod === 'ReCiPe' && (
                                              <>
                                                <li>• Product comparisons and hotspot analysis</li>
                                                <li>• Policy support and scenario analysis</li>
                                                <li>• Corporate sustainability reporting</li>
                                                <li>• Academic research and teaching</li>
                                              </>
                                            )}
                                            {selectedLCIAMethod === 'CML' && (
                                              <>
                                                <li>• Traditional LCA studies</li>
                                                <li>• Environmental product declarations</li>
                                                <li>• Research and methodology development</li>
                                                <li>• Regulatory compliance</li>
                                              </>
                                            )}
                                            {selectedLCIAMethod === 'IMPACT' && (
                                              <>
                                                <li>• Comprehensive impact assessment</li>
                                                <li>• Damage-oriented decision making</li>
                                                <li>• Integration of midpoint and endpoint</li>
                                                <li>• European product assessments</li>
                                              </>
                                            )}
                                            {selectedLCIAMethod === 'TRACI' && (
                                              <>
                                                <li>• US-based product assessments</li>
                                                <li>• EPA regulatory applications</li>
                                                <li>• North American supply chains</li>
                                                <li>• Government policy analysis</li>
                                              </>
                                            )}
                                            {selectedLCIAMethod === 'EDIP' && (
                                              <>
                                                <li>• Nordic region assessments</li>
                                                <li>• Design for environment</li>
                                                <li>• Industrial ecology applications</li>
                                                <li>• Resource efficiency studies</li>
                                              </>
                                            )}
                                            {selectedLCIAMethod === 'Eco-indicator' && (
                                              <>
                                                <li>• Single score comparisons</li>
                                                <li>• Design tool applications</li>
                                                <li>• Communication to stakeholders</li>
                                                <li>• Quick screening assessments</li>
                                              </>
                                            )}
                                          </ul>
                                        </div>
                                      </div>
                                    </div>
                                  </>
                                );
                              })()}
                            </div>
                          )}
                        </div>
                      )}

                      {activeProcessTab === 'report-export' && (
                        <div className="space-y-6">
                          {/* Header */}
                          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">
                            <div className="text-center mb-8">
                              <div className="flex items-center justify-center mb-4">
                                <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-lg mr-4">
                                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                  </svg>
                                </div>
                                <div>
                                  <h2 className="text-3xl font-bold text-gray-900">Report Generation & Export</h2>
                                  <p className="text-gray-600 mt-2">Generate comprehensive LCA reports and export data in multiple formats</p>
                                </div>
                              </div>
                            </div>

                            {/* Report Configuration */}
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                              {/* Report Type Selection */}
                              <div className="space-y-4">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4">Report Type</h3>
                                <div className="space-y-3">
                                  {[
                                    { 
                                      id: 'comprehensive', 
                                      name: 'Comprehensive LCA Report', 
                                      description: 'Full analysis with all impact categories, processes, and recommendations',
                                      icon: <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>,
                                      pages: '15-25 pages'
                                    },
                                    { 
                                      id: 'executive', 
                                      name: 'Executive Summary', 
                                      description: 'High-level overview with key findings and recommendations',
                                      icon: <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>,
                                      pages: '3-5 pages' 
                                    },
                                    { 
                                      id: 'technical', 
                                      name: 'Technical Report', 
                                      description: 'Detailed methodology, data sources, and calculations',
                                      icon: <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>,
                                      pages: '10-15 pages'
                                    },
                                    { 
                                      id: 'compliance', 
                                      name: 'Compliance Report', 
                                      description: 'ISO 14040/14044 compliant report for regulatory submission',
                                      icon: <svg className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>,
                                      pages: '12-20 pages'
                                    },
                                    { 
                                      id: 'carbon', 
                                      name: 'Carbon Footprint Report', 
                                      description: 'Focus on GHG emissions and climate change impact',
                                      icon: <svg className="w-6 h-6 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
                                      pages: '5-8 pages'
                                    }
                                  ].map((type) => (
                                    <div
                                      key={type.id}
                                      onClick={() => setSelectedReportType(type.id)}
                                      className={`p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 hover:shadow-md ${
                                        selectedReportType === type.id
                                          ? 'border-emerald-500 bg-emerald-50'
                                          : 'border-gray-200 hover:border-gray-300'
                                      }`}
                                    >
                                      <div className="flex items-start space-x-3">
                                        <div className="flex-shrink-0 mt-1">{type.icon}</div>
                                        <div className="flex-1">
                                          <div className="flex justify-between items-start mb-1">
                                            <h4 className="font-semibold text-gray-900">{type.name}</h4>
                                            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                                              {type.pages}
                                            </span>
                                          </div>
                                          <p className="text-sm text-gray-600">{type.description}</p>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* Export Format Selection */}
                              <div className="space-y-4">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4">Export Format</h3>
                                <div className="space-y-3">
                                  {[
                                    { 
                                      id: 'pdf', 
                                      name: 'PDF Document', 
                                      description: 'Professional report with charts, tables, and formatting',
                                      icon: <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>,
                                      features: ['Print-ready', 'Professional layout', 'Charts & graphs']
                                    },
                                    { 
                                      id: 'excel', 
                                      name: 'Excel Workbook', 
                                      description: 'Detailed data tables with calculations and formulas',
                                      icon: <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>,
                                      features: ['Editable data', 'Formulas', 'Multiple sheets']
                                    },
                                    { 
                                      id: 'word', 
                                      name: 'Word Document', 
                                      description: 'Editable report template for customization',
                                      icon: <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>,
                                      features: ['Editable text', 'Customizable', 'Track changes']
                                    },
                                    { 
                                      id: 'json', 
                                      name: 'JSON Data', 
                                      description: 'Machine-readable data for integration with other tools',
                                      icon: <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
                                      features: ['API integration', 'Data exchange', 'Programmatic use']
                                    },
                                    { 
                                      id: 'csv', 
                                      name: 'CSV Tables', 
                                      description: 'Comma-separated values for database import',
                                      icon: <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0V4a2 2 0 012-2h14a2 2 0 012 2v16a2 2 0 01-2 2H5a2 2 0 01-2-2V10z" /></svg>,
                                      features: ['Database import', 'Simple format', 'Universal compatibility']
                                    }
                                  ].map((format) => (
                                    <div
                                      key={format.id}
                                      onClick={() => setSelectedExportFormat(format.id)}
                                      className={`p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 hover:shadow-md ${
                                        selectedExportFormat === format.id
                                          ? 'border-teal-500 bg-teal-50'
                                          : 'border-gray-200 hover:border-gray-300'
                                      }`}
                                    >
                                      <div className="flex items-start space-x-3">
                                        <div className="flex-shrink-0 mt-1">{format.icon}</div>
                                        <div className="flex-1">
                                          <h4 className="font-semibold text-gray-900 mb-1">{format.name}</h4>
                                          <p className="text-sm text-gray-600 mb-2">{format.description}</p>
                                          <div className="flex flex-wrap gap-1">
                                            {format.features.map((feature, index) => (
                                              <span key={index} className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full">
                                                {feature}
                                              </span>
                                            ))}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex justify-center space-x-4 mt-8">
                              <button
                                onClick={() => setReportPreview(true)}
                                className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-all duration-200 flex items-center space-x-2"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                <span>Preview Report</span>
                              </button>
                              <button
                                onClick={handleReportGeneration}
                                disabled={isGeneratingReport}
                                className="px-8 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl hover:from-emerald-700 hover:to-teal-700 transition-all duration-200 flex items-center space-x-2 shadow-lg hover:shadow-xl disabled:opacity-50"
                              >
                                {isGeneratingReport ? (
                                  <>
                                    <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                    </svg>
                                    <span>Generating...</span>
                                  </>
                                ) : (
                                  <>
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                    <span>Generate & Download Report</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Report Preview */}
                          {reportPreview && (
                            <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                              <div className="flex justify-between items-center mb-6">
                                <h3 className="text-xl font-bold text-gray-900">Report Preview</h3>
                                <button
                                  onClick={() => setReportPreview(false)}
                                  className="text-gray-500 hover:text-gray-700"
                                >
                                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                  </svg>
                                </button>
                              </div>

                              <div className="bg-gray-50 rounded-xl p-6 border-2 border-dashed border-gray-300 max-h-96 overflow-y-auto">
                                {/* Mock Report Content based on selected type */}
                                {selectedReportType === 'comprehensive' && (
                                  <div className="space-y-6">
                                    <div className="text-center">
                                      <h1 className="text-2xl font-bold text-gray-900 mb-2">Life Cycle Assessment Report</h1>
                                      <h2 className="text-lg text-gray-700 mb-4">Steel Bolt Manufacturing Process</h2>
                                      <div className="text-sm text-gray-600">
                                        <p>Report Date: {new Date().toLocaleDateString()}</p>
                                        <p>Functional Unit: 1000 steel bolts</p>
                                        <p>System Boundary: Cradle-to-gate</p>
                                      </div>
                                    </div>
                                    
                                    <div>
                                      <h3 className="text-lg font-semibold text-gray-900 mb-3">Executive Summary</h3>
                                      <p className="text-sm text-gray-700 mb-4">
                                        This comprehensive LCA study analyzes the environmental impacts of manufacturing 1000 steel bolts 
                                        using a cradle-to-gate approach. The assessment covers material extraction, transportation, 
                                        and manufacturing processes.
                                      </p>
                                    </div>

                                    <div>
                                      <h3 className="text-lg font-semibold text-gray-900 mb-3">Key Findings</h3>
                                      <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
                                        <li>Total carbon footprint: 4.2 kg CO₂-eq per 1000 bolts</li>
                                        <li>Steel production contributes 85% of total GHG emissions</li>
                                        <li>Energy consumption: 58.2 MJ primary energy</li>
                                        <li>Water usage: 8.9 liters per functional unit</li>
                                      </ul>
                                    </div>

                                    <div>
                                      <h3 className="text-lg font-semibold text-gray-900 mb-3">Impact Categories</h3>
                                      <div className="grid grid-cols-2 gap-4 text-sm">
                                        <div className="bg-white p-3 rounded-lg">
                                          <div className="font-medium text-gray-900">Climate Change</div>
                                          <div className="text-red-600">4.2 kg CO₂-eq</div>
                                        </div>
                                        <div className="bg-white p-3 rounded-lg">
                                          <div className="font-medium text-gray-900">Acidification</div>
                                          <div className="text-yellow-600">0.032 kg SO₂-eq</div>
                                        </div>
                                        <div className="bg-white p-3 rounded-lg">
                                          <div className="font-medium text-gray-900">Eutrophication</div>
                                          <div className="text-green-600">0.0067 kg PO₄-eq</div>
                                        </div>
                                        <div className="bg-white p-3 rounded-lg">
                                          <div className="font-medium text-gray-900">Metal Depletion</div>
                                          <div className="text-orange-600">0.34 kg Fe-eq</div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {selectedReportType === 'executive' && (
                                  <div className="space-y-4">
                                    <div className="text-center">
                                      <h1 className="text-xl font-bold text-gray-900 mb-2">Executive Summary</h1>
                                      <h2 className="text-lg text-gray-700">Steel Bolt LCA</h2>
                                    </div>
                                    
                                    <div className="bg-blue-50 p-4 rounded-lg">
                                      <h3 className="font-semibold text-blue-900 mb-2">Key Results</h3>
                                      <p className="text-sm text-blue-800">
                                        Carbon footprint of 4.2 kg CO₂-eq per 1000 bolts with steel production 
                                        as the primary hotspot (85% contribution).
                                      </p>
                                    </div>

                                    <div className="bg-green-50 p-4 rounded-lg">
                                      <h3 className="font-semibold text-green-900 mb-2">Recommendations</h3>
                                      <ul className="text-sm text-green-800 list-disc list-inside">
                                        <li>Use recycled steel content (30-50% reduction potential)</li>
                                        <li>Optimize transportation routes</li>
                                        <li>Implement renewable energy in manufacturing</li>
                                      </ul>
                                    </div>
                                  </div>
                                )}

                                {selectedReportType === 'carbon' && (
                                  <div className="space-y-4">
                                    <div className="text-center">
                                      <h1 className="text-xl font-bold text-gray-900 mb-2">Carbon Footprint Report</h1>
                                      <h2 className="text-lg text-gray-700">GHG Emissions Analysis</h2>
                                    </div>
                                    
                                    <div className="grid grid-cols-3 gap-4 text-center">
                                      <div className="bg-red-50 p-4 rounded-lg">
                                        <div className="text-2xl font-bold text-red-600">4.2</div>
                                        <div className="text-sm text-red-800">kg CO₂-eq</div>
                                      </div>
                                      <div className="bg-orange-50 p-4 rounded-lg">
                                        <div className="text-2xl font-bold text-orange-600">85%</div>
                                        <div className="text-sm text-orange-800">from steel</div>
                                      </div>
                                      <div className="bg-green-50 p-4 rounded-lg">
                                        <div className="text-2xl font-bold text-green-600">50%</div>
                                        <div className="text-sm text-green-800">reduction potential</div>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                <div className="mt-6 text-center text-xs text-gray-500">
                                  ... [Additional content would appear in full report] ...
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Export Options & Features */}
                          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                            <h3 className="text-xl font-bold text-gray-900 mb-6">Export Features & Options</h3>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                              {/* Data Export */}
                              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200">
                                <div className="flex items-center mb-4">
                                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center mr-3">
                                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                                    </svg>
                                  </div>
                                  <h4 className="text-lg font-semibold text-gray-900">Raw Data Export</h4>
                                </div>
                                <ul className="text-sm text-gray-700 space-y-2">
                                  <li>• Process inventory data</li>
                                  <li>• Impact assessment results</li>
                                  <li>• Characterization factors</li>
                                  <li>• Calculation worksheets</li>
                                </ul>
                              </div>

                              {/* Visualization Export */}
                              <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6 border border-green-200">
                                <div className="flex items-center mb-4">
                                  <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center mr-3">
                                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                  </div>
                                  <h4 className="text-lg font-semibold text-gray-900">Charts & Graphs</h4>
                                </div>
                                <ul className="text-sm text-gray-700 space-y-2">
                                  <li>• Impact contribution charts</li>
                                  <li>• Process flow diagrams</li>
                                  <li>• Comparison visualizations</li>
                                  <li>• High-resolution images</li>
                                </ul>
                              </div>

                              {/* Compliance Export */}
                              <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-6 border border-purple-200">
                                <div className="flex items-center mb-4">
                                  <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center mr-3">
                                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                    </svg>
                                  </div>
                                  <h4 className="text-lg font-semibold text-gray-900">Compliance Ready</h4>
                                </div>
                                <ul className="text-sm text-gray-700 space-y-2">
                                  <li>• ISO 14040/14044 format</li>
                                  <li>• Critical review template</li>
                                  <li>• Metadata documentation</li>
                                  <li>• Audit trail included</li>
                                </ul>
                              </div>
                            </div>
                          </div>

                          {/* Quick Export Actions */}
                          <div className="bg-gradient-to-r from-gray-50 to-blue-50 rounded-xl p-6 border border-gray-200">
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Export Actions</h3>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                              <button className="p-4 bg-white rounded-lg border border-gray-200 hover:border-blue-300 hover:shadow-md transition-all duration-200 text-center">
                                <div className="flex justify-center mb-2">
                                  <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                  </svg>
                                </div>
                                <div className="text-sm font-medium text-gray-900">Export Data</div>
                                <div className="text-xs text-gray-600">CSV/Excel</div>
                              </button>
                              <button className="p-4 bg-white rounded-lg border border-gray-200 hover:border-green-300 hover:shadow-md transition-all duration-200 text-center">
                                <div className="flex justify-center mb-2">
                                  <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                  </svg>
                                </div>
                                <div className="text-sm font-medium text-gray-900">Save Charts</div>
                                <div className="text-xs text-gray-600">PNG/SVG</div>
                              </button>
                              <button className="p-4 bg-white rounded-lg border border-gray-200 hover:border-purple-300 hover:shadow-md transition-all duration-200 text-center">
                                <div className="flex justify-center mb-2">
                                  <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  </svg>
                                </div>
                                <div className="text-sm font-medium text-gray-900">API Export</div>
                                <div className="text-xs text-gray-600">JSON/XML</div>
                              </button>
                              <button className="p-4 bg-white rounded-lg border border-gray-200 hover:border-orange-300 hover:shadow-md transition-all duration-200 text-center">
                                <div className="flex justify-center mb-2">
                                  <svg className="w-8 h-8 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H9.5a2 2 0 01-2-2V5a2 2 0 012-2H16" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17v-3a2 2 0 00-2-2H9.5a2 2 0 01-2-2V5" />
                                  </svg>
                                </div>
                                <div className="text-sm font-medium text-gray-900">Print Report</div>
                                <div className="text-xs text-gray-600">PDF Print</div>
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {activeProcessTab === 'process-flow' && (
                        <div className="w-full bg-gray-50 flex flex-col" style={{ height: 'calc(100vh - 180px)' }}>
                          {/* Header with Instructions */}
                          <div className="px-4 pt-4 pb-2">
                            <div className="flex justify-between items-start">
                              <div>
                                <h3 className="text-lg font-semibold text-gray-800">Interactive Process Flow</h3>
                                <p className="text-sm text-gray-600 mt-1">
                                  Click nodes to show upstream processes • Shift+Click for detailed info • Ctrl+Click for editing
                                </p>
                              </div>
                              <div className="flex gap-3">
                                <button
                                  onClick={handleProcessOptimization}
                                  className={`flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-200 shadow-sm ${
                                    isOptimized 
                                      ? 'bg-green-100 text-green-800 border border-green-300' 
                                      : 'bg-blue-600 text-white hover:bg-blue-700'
                                  }`}
                                  disabled={isOptimized}
                                >
                                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                  </svg>
                                  {isOptimized ? 'Optimized' : 'Optimize'}
                                </button>
                                <button
                                  onClick={resetNodePositions}
                                  className="flex items-center px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:text-gray-700 transition-colors duration-200 shadow-sm"
                                >
                                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                  </svg>
                                  Reset Layout
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Value Editing Interface */}
                          {editingFlowNode && (() => {
                            const editingNode = nodes.find(n => n.id === editingFlowNode)
                            const nodeName = editingNode?.data?.label?.split('\n')[0] || ''
                            const currentValue = editingNode?.data?.label?.split('\n')[1] || ''
                            const [amount, unit] = currentValue.split(' ')
                            
                            return (
                              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                                <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-gray-200">
                                  {/* Header */}
                                  <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4">
                                    <div className="flex items-center space-x-3">
                                      <div className="bg-white/20 p-2 rounded-lg">
                                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                        </svg>
                                      </div>
                                      <div>
                                        <h3 className="text-xl font-bold text-white">
                                          Modify Process Values
                                        </h3>
                                        <p className="text-blue-100 text-sm">
                                          Editing "{nodeName}"
                                        </p>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Form Content */}
                                  <div className="p-6 space-y-6">
                                    {/* Current Values Display */}
                                    <div className="bg-gray-50 rounded-xl p-4 border-l-4 border-blue-500">
                                      <div className="flex items-center space-x-2 mb-2">
                                        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <span className="text-sm font-medium text-gray-700">Current Values</span>
                                      </div>
                                      <div className="text-lg font-semibold text-gray-800">
                                        {amount} {unit}
                                      </div>
                                    </div>

                                    {/* Input Fields */}
                                    <div className="space-y-4">
                                      <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                                          <div className="flex items-center space-x-2">
                                            <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                                            </svg>
                                            <span>New Amount</span>
                                          </div>
                                        </label>
                                        <input
                                          type="number"
                                          step="0.1"
                                          defaultValue={amount}
                                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-lg font-medium text-gray-900 bg-white"
                                          id="amount-input"
                                          placeholder="Enter new amount"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                                          <div className="flex items-center space-x-2">
                                            <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                            </svg>
                                            <span>Unit</span>
                                          </div>
                                        </label>
                                        <input
                                          type="text"
                                          defaultValue={unit}
                                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-lg font-medium text-gray-900 bg-white"
                                          id="unit-input"
                                          placeholder="Enter unit (kg, L, m³, etc.)"
                                        />
                                      </div>
                                    </div>

                                    {/* Warning Box */}
                                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                                      <div className="flex items-start space-x-3">
                                        <svg className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.864-.833-2.634 0L5.232 15.5c-.77.833.192 2.5 1.732 2.5z" />
                                        </svg>
                                        <div className="text-sm text-amber-700">
                                          <p className="font-medium mb-1">Impact Analysis</p>
                                          <p>Changes will affect downstream processes. Review the impact analysis after saving.</p>
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Action Buttons */}
                                  <div className="bg-gray-50 px-6 py-4 flex justify-end space-x-3">
                                    <button
                                      onClick={() => setEditingFlowNode(null)}
                                      className="px-6 py-3 text-gray-700 bg-white border-2 border-gray-300 rounded-xl hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 font-medium"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      onClick={() => {
                                        const amountInput = document.getElementById('amount-input') as HTMLInputElement
                                        const unitInput = document.getElementById('unit-input') as HTMLInputElement
                                        const newAmount = parseFloat(amountInput.value)
                                        const newUnit = unitInput.value
                                        
                                        if (!isNaN(newAmount) && newUnit.trim()) {
                                          saveNodeValue(editingFlowNode, newAmount, newUnit)
                                        }
                                      }}
                                      className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 font-medium shadow-lg hover:shadow-xl flex items-center space-x-2"
                                    >
                                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                      </svg>
                                      <span>Save & Analyze Impact</span>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )
                          })()}

                          {/* Impact Analysis Panel - Compact Version */}
                          {showImpactAnalysis && (() => {
                            const lastModified = Object.keys(modifiedValues).pop()
                            if (!lastModified) return null
                            
                            const { amount } = modifiedValues[lastModified]
                            const impacts = calculateImpact(lastModified, amount)
                            const modifiedNodeName = impacts[0]?.nodeName || 'Node'
                            
                            return (
                              <div className="absolute bottom-4 left-4 right-4 bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl shadow-lg overflow-hidden max-h-48 z-10">
                                {/* Compact Header */}
                                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3">
                                  <div className="flex justify-between items-center">
                                    <div className="flex items-center space-x-2">
                                      <div className="bg-white/20 p-1.5 rounded-lg">
                                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                        </svg>
                                      </div>
                                      <div>
                                        <h3 className="text-base font-bold text-white">
                                          Impact Analysis
                                        </h3>
                                        <p className="text-blue-100 text-xs">
                                          {impacts.length} changes from "{modifiedNodeName}"
                                        </p>
                                      </div>
                                    </div>
                                    <button
                                      onClick={() => setShowImpactAnalysis(false)}
                                      className="text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-1.5 rounded-lg transition-all duration-200"
                                    >
                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                      </svg>
                                    </button>
                                  </div>
                                </div>

                                {/* Compact Impact Cards - Scrollable */}
                                <div className="p-3 space-y-2 max-h-44 overflow-y-auto">
                                  {impacts.map((impact, index) => {
                                    const isIncrease = impact.change > 0
                                    const isDecrease = impact.change < 0
                                    
                                    return (
                                      <div
                                        key={index}
                                        className={`relative p-3 rounded-lg border-l-3 transition-all duration-200 hover:shadow-md ${
                                          index === 0 
                                            ? 'bg-gradient-to-r from-purple-50 to-purple-100 border-purple-500'
                                            : isIncrease 
                                              ? 'bg-gradient-to-r from-red-50 to-pink-50 border-red-400' 
                                              : isDecrease 
                                                ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-400' 
                                                : 'bg-gradient-to-r from-gray-50 to-slate-50 border-gray-400'
                                        }`}
                                      >
                                        {/* Primary Badge - Smaller */}
                                        {index === 0 && (
                                          <div className="absolute -top-1 -left-1">
                                            <span className="bg-purple-600 text-white text-xs font-bold px-1.5 py-0.5 rounded-full shadow-sm">
                                              PRIMARY
                                            </span>
                                          </div>
                                        )}
                                        
                                        <div className="flex justify-between items-center">
                                          <div className="flex items-center space-x-2 flex-1">
                                            {/* Smaller Impact Icon */}
                                            <div className={`p-1.5 rounded-md ${
                                              index === 0 
                                                ? 'bg-purple-200 text-purple-700'
                                                : isIncrease 
                                                  ? 'bg-red-200 text-red-700' 
                                                  : isDecrease 
                                                    ? 'bg-green-200 text-green-700' 
                                                    : 'bg-gray-200 text-gray-700'
                                            }`}>
                                              {index === 0 ? (
                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                </svg>
                                              ) : isIncrease ? (
                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" />
                                                </svg>
                                              ) : isDecrease ? (
                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 13l-5 5m0 0l-5-5m5 5V6" />
                                                </svg>
                                              ) : (
                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14" />
                                                </svg>
                                              )}
                                            </div>
                                            
                                            <div className="min-w-0 flex-1">
                                              <h4 className={`font-medium text-sm truncate ${
                                                index === 0 ? 'text-purple-800' : 'text-gray-800'
                                              }`}>
                                                {impact.nodeName}
                                              </h4>
                                              <div className="text-xs text-gray-600 flex items-center space-x-1">
                                                <span>{impact.oldAmount.toFixed(1)}</span>
                                                <svg className="w-2 h-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                                </svg>
                                                <span>{impact.newAmount.toFixed(1)}</span>
                                              </div>
                                            </div>
                                          </div>
                                          
                                          <div className="text-right flex items-center space-x-2">
                                            <div className={`text-sm font-bold ${
                                              isIncrease ? 'text-red-600' : isDecrease ? 'text-green-600' : 'text-gray-600'
                                            }`}>
                                              {impact.change > 0 ? '+' : ''}{impact.change.toFixed(1)}
                                            </div>
                                            <div className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${
                                              Math.abs(impact.changePercent) > 10 
                                                ? isIncrease 
                                                  ? 'bg-red-100 text-red-700' 
                                                  : 'bg-green-100 text-green-700'
                                                : Math.abs(impact.changePercent) > 5
                                                  ? isIncrease
                                                    ? 'bg-orange-100 text-orange-700'
                                                    : 'bg-blue-100 text-blue-700'
                                                  : 'bg-gray-100 text-gray-700'
                                            }`}>
                                              {impact.changePercent > 0 ? '+' : ''}{impact.changePercent.toFixed(0)}%
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    )
                                  })}
                                  
                                  {/* Compact Summary Footer */}
                                  <div className="mt-2 p-2 bg-white/60 backdrop-blur-sm rounded-lg border border-blue-200">
                                    <div className="flex items-center justify-center text-xs text-gray-600">
                                      <svg className="w-3 h-3 mr-1 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                      </svg>
                                      {impacts.length} impact{impacts.length !== 1 ? 's' : ''} across manufacturing cycle
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )
                          })()}

                          <div className={`flex flex-1 transition-all duration-300 ${showImpactAnalysis ? 'h-[calc(50vh-100px)]' : 'h-[calc(100vh-250px)]'}`}>
                            {/* Main React Flow Area */}
                            <div className={`h-full transition-all duration-300 ${showOptimizationSuggestions ? 'w-2/3' : 'w-full'}`}>
                              <ReactFlow
                              nodes={nodes}
                              edges={edges}
                              nodeTypes={nodeTypes}
                              onNodesChange={onNodesChange}
                              onEdgesChange={onEdgesChange}
                              onNodeClick={onNodeClickForEdit}
                              connectionMode={ConnectionMode.Loose}
                              fitView
                              fitViewOptions={{
                                padding: 0.3,
                                includeHiddenNodes: false,
                              }}
                              nodesDraggable={true}
                              nodesConnectable={false}
                              elementsSelectable={true}
                            >
                              <Background 
                                variant={BackgroundVariant.Lines} 
                                gap={30} 
                                size={1}
                                color="#f3f4f6"
                              />
                              <Controls 
                                showZoom={true}
                                showFitView={true}
                                showInteractive={false}
                                className="react-flow-controls"
                              />
                            </ReactFlow>
                            </div>

                            {/* Optimization Suggestions Sidebar */}
                            {showOptimizationSuggestions && (
                              <div className="w-1/3 bg-white border-l border-gray-200 p-4 overflow-y-auto">
                                <div className="flex items-center justify-between mb-4">
                                  <h4 className="text-lg font-semibold text-gray-800 flex items-center">
                                    <svg className="w-5 h-5 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    Optimization Suggestions
                                  </h4>
                                  <button
                                    onClick={() => setShowOptimizationSuggestions(false)}
                                    className="text-gray-400 hover:text-gray-600"
                                  >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                  </button>
                                </div>

                                {/* Waste Reduction Section */}
                                <div className="mb-6">
                                  <h5 className="font-medium text-gray-700 mb-3 flex items-center">
                                    <svg className="w-4 h-4 mr-2 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                    Waste Reduction
                                  </h5>
                                  <div className="space-y-3">
                                    <div className="p-3 bg-red-50 rounded-lg border border-red-200">
                                      <div className="flex items-start">
                                        <svg className="w-4 h-4 mt-0.5 mr-2 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <div>
                                          <p className="text-sm font-medium text-red-800">Metal Shavings</p>
                                          <p className="text-xs text-red-600 mt-1">Collect and recycle steel shavings from machining processes</p>
                                          <div className="text-xs text-red-600 mt-1">
                                            <span className="font-medium">Impact:</span> 70% waste reduction
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                    <div className="p-3 bg-red-50 rounded-lg border border-red-200">
                                      <div className="flex items-start">
                                        <svg className="w-4 h-4 mt-0.5 mr-2 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3a2 2 0 012-2h4a2 2 0 012 2v4m-6 0V6a2 2 0 012-2h4a2 2 0 012 2v1m-6 0h8m-9 0a1 1 0 00-1 1v10a1 1 0 001 1h8a1 1 0 001-1V8a1 1 0 00-1-1H7z" />
                                        </svg>
                                        <div>
                                          <p className="text-sm font-medium text-red-800">Defective Parts</p>
                                          <p className="text-xs text-red-600 mt-1">Implement remelting process for defective bolts</p>
                                          <div className="text-xs text-red-600 mt-1">
                                            <span className="font-medium">Impact:</span> 95% material recovery
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Circular Economy Section */}
                                <div className="mb-6">
                                  <h5 className="font-medium text-gray-700 mb-3 flex items-center">
                                    <svg className="w-4 h-4 mr-2 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                    </svg>
                                    Circular Economy
                                  </h5>
                                  <div className="space-y-3">
                                    <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                                      <div className="flex items-start">
                                        <svg className="w-4 h-4 mt-0.5 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                                        </svg>
                                        <div>
                                          <p className="text-sm font-medium text-green-800">Steel Recycling Loop</p>
                                          <p className="text-xs text-green-600 mt-1">Use 50% recycled steel content in production</p>
                                          <div className="text-xs text-green-600 mt-1">
                                            <span className="font-medium">Impact:</span> 35% CO₂ reduction
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                    <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                                      <div className="flex items-start">
                                        <svg className="w-4 h-4 mt-0.5 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
                                        </svg>
                                        <div>
                                          <p className="text-sm font-medium text-green-800">Water Recirculation</p>
                                          <p className="text-xs text-green-600 mt-1">Implement closed-loop cooling water system</p>
                                          <div className="text-xs text-green-600 mt-1">
                                            <span className="font-medium">Impact:</span> 80% water savings
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                    <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                                      <div className="flex items-start">
                                        <svg className="w-4 h-4 mt-0.5 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                        </svg>
                                        <div>
                                          <p className="text-sm font-medium text-green-800">Energy Recovery</p>
                                          <p className="text-xs text-green-600 mt-1">Capture waste heat from furnaces for preheating</p>
                                          <div className="text-xs text-green-600 mt-1">
                                            <span className="font-medium">Impact:</span> 25% energy savings
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Material Flow Enhancement */}
                                <div className="mb-6">
                                  <h5 className="font-medium text-gray-700 mb-3 flex items-center">
                                    <svg className="w-4 h-4 mr-2 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                                    </svg>
                                    Material Flow Enhancement
                                  </h5>
                                  <div className="space-y-3">
                                    <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                                      <div className="flex items-start">
                                        <svg className="w-4 h-4 mt-0.5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                        </svg>
                                        <div>
                                          <p className="text-sm font-medium text-blue-800">Lean Manufacturing</p>
                                          <p className="text-xs text-blue-600 mt-1">Optimize production flow to minimize inventory</p>
                                          <div className="text-xs text-blue-600 mt-1">
                                            <span className="font-medium">Impact:</span> 15% efficiency gain
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                    <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                                      <div className="flex items-start">
                                        <svg className="w-4 h-4 mt-0.5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4" />
                                        </svg>
                                        <div>
                                          <p className="text-sm font-medium text-blue-800">Process Integration</p>
                                          <p className="text-xs text-blue-600 mt-1">Combine heating and forming operations</p>
                                          <div className="text-xs text-blue-600 mt-1">
                                            <span className="font-medium">Impact:</span> 20% time reduction
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Implementation Priority */}
                                <div className="bg-gray-50 rounded-lg p-3">
                                  <h5 className="font-medium text-gray-700 mb-2 flex items-center">
                                    <svg className="w-4 h-4 mr-2 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                    </svg>
                                    Implementation Priority
                                  </h5>
                                  <div className="space-y-2 text-xs">
                                    <div className="flex items-center">
                                      <div className="w-2 h-2 bg-red-500 rounded-full mr-2"></div>
                                      <span className="text-gray-600">High: Steel recycling loop</span>
                                    </div>
                                    <div className="flex items-center">
                                      <div className="w-2 h-2 bg-yellow-500 rounded-full mr-2"></div>
                                      <span className="text-gray-600">Medium: Water recirculation</span>
                                    </div>
                                    <div className="flex items-center">
                                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                                      <span className="text-gray-600">Low: Energy recovery systems</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>


                        </div>
                      )}
                    </div>
                  </div>
                ) : selectedFile.content && selectedFile.content.binaryFile ? (
                  <div className="h-full p-6 bg-gray-50">
                    <div className="bg-white border border-gray-200 rounded-lg p-4 mb-4">
                      <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                        <Database className="w-5 h-5 mr-2 text-blue-600" />
                        Derby Database File
                      </h3>
                      <div className="space-y-2 text-sm">
                        <div><span className="font-medium">File:</span> {selectedFile.content.fileName}</div>
                        <div><span className="font-medium">Type:</span> {selectedFile.content.type}</div>
                        <div><span className="font-medium">Size:</span> {selectedFile.content.size} bytes</div>
                        <div><span className="font-medium">Path:</span> {selectedFile.content.path}</div>
                      </div>
                    </div>
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <h4 className="font-medium text-yellow-800 mb-2">Description</h4>
                      <p className="text-sm text-yellow-700 mb-3">{selectedFile.content.description}</p>
                      <p className="text-xs text-yellow-600">{selectedFile.content.note}</p>
                    </div>
                  </div>
                ) : (
                  <pre className="h-full overflow-auto p-6 text-xs font-mono bg-gray-50 text-gray-800 leading-relaxed whitespace-pre-wrap">
                    {formatJson(selectedFile.content)}
                  </pre>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-500 bg-gray-50">
              <div className="text-center max-w-md">
                <Database className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">OpenLCA Derby Database Explorer</h3>
                <p className="text-sm text-gray-600 mb-4">Select an item from the database tree to view its details</p>
                <div className="text-xs text-gray-500 space-y-1 mb-4">
                  <p>• Click on folders to expand/collapse</p>
                  <p>• Click on database files to view metadata</p>
                  <p>• Use the search box to find specific files</p>
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-left">
                  <div className="font-medium text-blue-800 mb-1">About Derby Database</div>
                  <p className="text-blue-700 leading-relaxed">
                    This .zolca file contains an Apache Derby database with OpenLCA data. 
                    The database files shown here contain the actual LCA data that would 
                    normally be accessed through OpenLCA software.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <>
          <div 
            className="fixed inset-0 z-40"
            onClick={() => setContextMenu(null)}
          />
          <div
            className="fixed bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-50 min-w-[160px]"
            style={{ 
              left: contextMenu.x, 
              top: contextMenu.y,
              transform: 'translate(0, 0)'
            }}
          >
            {contextMenu.node.type === 'folder' && (
              <>
                <button
                  onClick={() => handleAddFolder(contextMenu.node.path)}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 flex items-center"
                >
                  <FolderPlus className="w-4 h-4 mr-2" />
                  Add Folder
                </button>
                <button
                  onClick={() => handleAddFile(contextMenu.node.path)}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 flex items-center"
                >
                  <FilePlus className="w-4 h-4 mr-2" />
                  Add File
                </button>
                <div className="border-t border-gray-200 my-1" />
              </>
            )}
            <button
              onClick={() => handleRename(contextMenu.node)}
              className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 flex items-center"
            >
              <Edit3 className="w-4 h-4 mr-2" />
              Rename
            </button>
            <button
              onClick={() => handleDelete(contextMenu.node.path)}
              className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 text-red-600 flex items-center"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete
            </button>
          </div>
        </>
      )}

      {/* Add Item Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 max-w-full mx-4">
            {showAddModal.category === 'process' && showAddModal.type === 'file' ? (
              /* Process Creation Form */
              <>
                <h3 className="text-lg font-semibold mb-4 flex items-center text-gray-900">
                  <Database className="w-5 h-5 mr-2 text-orange-600" />
                  Add New Process
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Process Name *
                    </label>
                    <input
                      type="text"
                      value={processForm.processName}
                      onChange={(e) => setProcessForm(prev => ({ ...prev, processName: e.target.value }))}
                      placeholder="Enter process name..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 placeholder-gray-400"
                      autoFocus
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Reference Flow Name *
                    </label>
                    <input
                      type="text"
                      value={processForm.flowName}
                      onChange={(e) => setProcessForm(prev => ({ ...prev, flowName: e.target.value }))}
                      placeholder="Enter flow name..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 placeholder-gray-400"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Reference Flow Property *
                    </label>
                    <select
                      value={processForm.referenceFlowProperty}
                      onChange={(e) => setProcessForm(prev => ({ ...prev, referenceFlowProperty: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                    >
                      <option value="Mass">Mass</option>
                      <option value="Volume">Volume</option>
                      <option value="Radioactivity">Radioactivity</option>
                      <option value="Area">Area</option>
                      <option value="Number of items">Number of items</option>
                      <option value="Area*time">Area*time</option>
                      <option value="Energy">Energy</option>
                    </select>
                  </div>
                </div>
                
                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    onClick={() => {
                      setShowAddModal(null)
                      setProcessForm({ processName: '', flowName: '', referenceFlowProperty: 'Mass' })
                    }}
                    className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmAdd}
                    disabled={!processForm.processName.trim() || !processForm.flowName.trim()}
                    className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Create Process
                  </button>
                </div>
              </>
            ) : (
              /* Regular File/Folder Creation Form */
              <>
                <h3 className="text-lg font-semibold mb-4 text-gray-900">
                  Add New {showAddModal.type === 'folder' ? 'Folder' : 'File'}
                </h3>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Name
                  </label>
                  <input
                    type="text"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    placeholder={`Enter ${showAddModal.type} name...`}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 placeholder-gray-400"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') confirmAdd()
                      if (e.key === 'Escape') {
                        setShowAddModal(null)
                        setNewItemName('')
                      }
                    }}
                  />
                </div>
                <div className="flex justify-end space-x-3">
                  <button
                    onClick={() => {
                      setShowAddModal(null)
                      setNewItemName('')
                    }}
                    className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmAdd}
                    disabled={!newItemName.trim()}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Add {showAddModal.type === 'folder' ? 'Folder' : 'File'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}