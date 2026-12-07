export { WebRemarq } from './web-remarq'
export { LocalStorageAdapter } from './core/local-storage-adapter'
export { HttpStorageAdapter } from './core/http-storage-adapter'
export type { HttpStorageAdapterOptions } from './core/http-storage-adapter'
export type {
  Annotation,
  AnnotationStatus,
  AnnotationEvent,
  AnnotationEventType,
  Actor,
  QualityCheck,
  QualityCheckInput,
  QualityGateOptions,
  AnnotationStore,
  ElementFingerprint,
  CSSModuleClass,
  WebRemarqOptions,
  ImportResult,
  AgentExport,
  AgentAnnotation,
  AgentLifecycleEvent,
  ToolbarPosition,
  ToolbarButton,
  StorageAdapter,
  StorageChangeEvent,
  StorageStatus,
  StorageSyncState,
} from './core/types'
export { AnnotationNotFoundError, StorageConflictError } from './core/types'
export { WebSpeechAdapter } from './core/speech'
export type { SpeechAdapter, SpeechCallbacks, SpeechSession } from './core/speech'
