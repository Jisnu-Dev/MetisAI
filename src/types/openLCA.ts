export interface OpenLCAFile {
  name: string
  content: any
  size: number
  lastModified: Date
  type: string
}

export interface ZolcaDatabase {
  name: string
  version?: string
  description?: string
  categories: Category[]
  flows: Flow[]
  processes: Process[]
  impactMethods: ImpactMethod[]
  productSystems: ProductSystem[]
  projects: Project[]
}

export interface Category {
  '@id': string
  '@type': string
  name: string
  description?: string
  category?: string
  modelType?: string
}

export interface Flow {
  '@id': string
  '@type': string
  name: string
  description?: string
  flowType: 'ELEMENTARY_FLOW' | 'PRODUCT_FLOW' | 'WASTE_FLOW'
  category?: string
  synonyms?: string
  casNumber?: string
  formula?: string
  flowProperties: FlowProperty[]
}

export interface FlowProperty {
  '@id': string
  '@type': string
  name: string
  description?: string
  unitGroup: UnitGroup
  flowPropertyType: 'ECONOMIC' | 'PHYSICAL'
}

export interface UnitGroup {
  '@id': string
  '@type': string
  name: string
  description?: string
  units: Unit[]
  referenceUnit: string
}

export interface Unit {
  '@id': string
  '@type': string
  name: string
  description?: string
  conversionFactor: number
  synonyms?: string
}

export interface Process {
  '@id': string
  '@type': string
  name: string
  description?: string
  category?: string
  processType: 'UNIT_PROCESS' | 'LCI_RESULT'
  location?: Location
  exchanges: Exchange[]
  parameters: Parameter[]
  allocationFactors?: AllocationFactor[]
}

export interface Exchange {
  '@id': string
  '@type': string
  flow: Flow
  flowProperty: FlowProperty
  unit: Unit
  amount: number
  isQuantitativeReference: boolean
  input: boolean
  formula?: string
  uncertainty?: Uncertainty
}

export interface Parameter {
  '@id': string
  '@type': string
  name: string
  description?: string
  value: number
  formula?: string
  isInputParameter: boolean
  scope: 'GLOBAL' | 'PROCESS'
  uncertainty?: Uncertainty
}

export interface AllocationFactor {
  '@id': string
  '@type': string
  allocationType: 'ECONOMIC' | 'PHYSICAL' | 'CAUSAL'
  product: Flow
  value: number
  formula?: string
}

export interface Location {
  '@id': string
  '@type': string
  name: string
  description?: string
  code: string
  latitude?: number
  longitude?: number
}

export interface ImpactMethod {
  '@id': string
  '@type': string
  name: string
  description?: string
  impactCategories: ImpactCategory[]
}

export interface ImpactCategory {
  '@id': string
  '@type': string
  name: string
  description?: string
  referenceUnit: string
  impactFactors: ImpactFactor[]
}

export interface ImpactFactor {
  '@id': string
  '@type': string
  flow: Flow
  flowProperty: FlowProperty
  unit: Unit
  value: number
  formula?: string
  location?: Location
  uncertainty?: Uncertainty
}

export interface ProductSystem {
  '@id': string
  '@type': string
  name: string
  description?: string
  category?: string
  referenceProcess: Process
  processes: Process[]
  processLinks: ProcessLink[]
  targetFlowProperty: FlowProperty
  targetUnit: Unit
  targetAmount: number
}

export interface ProcessLink {
  '@id': string
  '@type': string
  provider: Process
  process: Process
  flow: Flow
  exchangeId: string
}

export interface Project {
  '@id': string
  '@type': string
  name: string
  description?: string
  impactMethod: ImpactMethod
  nwSet?: NormalizationWeightingSet
  variants: ProjectVariant[]
}

export interface ProjectVariant {
  '@id': string
  '@type': string
  name: string
  description?: string
  productSystem: ProductSystem
  parameterRedefs: ParameterRedef[]
  allocationMethod: 'NONE' | 'CAUSAL' | 'ECONOMIC' | 'PHYSICAL'
}

export interface ParameterRedef {
  '@id': string
  '@type': string
  name: string
  value: number
  uncertainty?: Uncertainty
  contextId?: string
  contextType?: string
}

export interface NormalizationWeightingSet {
  '@id': string
  '@type': string
  name: string
  description?: string
  weightedScoreUnit?: string
  factors: NwFactor[]
}

export interface NwFactor {
  '@id': string
  '@type': string
  impactCategory: ImpactCategory
  normalisationFactor?: number
  weightingFactor?: number
}

export interface Uncertainty {
  '@type': string
  distributionType: 'NORMAL' | 'LOG_NORMAL' | 'UNIFORM' | 'TRIANGULAR'
  mean?: number
  sd?: number
  minimum?: number
  maximum?: number
  mode?: number
  gmean?: number
  gsd?: number
}

export interface FileTreeNode {
  name: string
  type: 'file' | 'folder'
  children?: FileTreeNode[]
  content?: any
  path: string
}
