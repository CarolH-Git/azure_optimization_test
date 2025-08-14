"use client"

import { useState, useEffect, useCallback } from "react"

interface ChatMessage {
  id: string
  message: string
  sender: "user" | "copilot"
  timestamp: Date
  service?: string
}

interface ChatSession {
  id: string
  service: string
  messages: ChatMessage[]
  startTime: Date
  lastActivity: Date
  messageCount: number
  isActive: boolean
}

interface PersistenceConfig {
  maxSessions: number
  maxMessagesPerSession: number
  autoSaveInterval: number
  compressionEnabled: boolean
  encryptionEnabled: boolean
}

interface ChatPersistenceState {
  sessions: ChatSession[]
  currentSessionId: string | null
  lastSyncTime: Date | null
  storageQuota: {
    used: number
    available: number
  }
}

const DEFAULT_CONFIG: PersistenceConfig = {
  maxSessions: 50,
  maxMessagesPerSession: 1000,
  autoSaveInterval: 5000, // 5 seconds
  compressionEnabled: true,
  encryptionEnabled: false,
}

const STORAGE_KEYS = {
  SESSIONS: "azure-copilot-sessions",
  CONFIG: "azure-copilot-config",
  METADATA: "azure-copilot-metadata",
}

export function useChatPersistence(config: Partial<PersistenceConfig> = {}) {
  const [state, setState] = useState<ChatPersistenceState>({
    sessions: [],
    currentSessionId: null,
    lastSyncTime: null,
    storageQuota: { used: 0, available: 0 },
  })

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const finalConfig = { ...DEFAULT_CONFIG, ...config }

  // Utility functions for data compression and serialization
  const compressData = useCallback(
    (data: any): string => {
      if (!finalConfig.compressionEnabled) {
        return JSON.stringify(data)
      }
      // Simple compression - in production, use a proper compression library
      const jsonString = JSON.stringify(data)
      return btoa(jsonString)
    },
    [finalConfig.compressionEnabled],
  )

  const decompressData = useCallback(
    (compressedData: string): any => {
      if (!finalConfig.compressionEnabled) {
        return JSON.parse(compressedData)
      }
      try {
        const jsonString = atob(compressedData)
        return JSON.parse(jsonString)
      } catch (error) {
        // Fallback for uncompressed data
        return JSON.parse(compressedData)
      }
    },
    [finalConfig.compressionEnabled],
  )

  // Storage quota management
  const calculateStorageUsage = useCallback(() => {
    let totalSize = 0
    for (const key in localStorage) {
      if (key.startsWith("azure-copilot-")) {
        totalSize += localStorage.getItem(key)?.length || 0
      }
    }
    return {
      used: totalSize,
      available: 5 * 1024 * 1024 - totalSize, // Assume 5MB limit
    }
  }, [])

  // Load sessions from storage
  const loadSessions = useCallback(async (): Promise<ChatSession[]> => {
    try {
      const storedData = localStorage.getItem(STORAGE_KEYS.SESSIONS)
      if (!storedData) return []

      const decompressed = decompressData(storedData)

      // Convert timestamp strings back to Date objects
      return decompressed.map((session: any) => ({
        ...session,
        startTime: new Date(session.startTime),
        lastActivity: new Date(session.lastActivity),
        messages: session.messages.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp),
        })),
      }))
    } catch (error) {
      console.error("Failed to load sessions:", error)
      setError("Failed to load chat history")
      return []
    }
  }, [decompressData])

  // Save sessions to storage
  const saveSessions = useCallback(
    async (sessions: ChatSession[]): Promise<void> => {
      try {
        // Clean up old sessions if we exceed the limit
        const sortedSessions = sessions
          .sort((a, b) => b.lastActivity.getTime() - a.lastActivity.getTime())
          .slice(0, finalConfig.maxSessions)

        // Trim messages in each session if needed
        const trimmedSessions = sortedSessions.map((session) => ({
          ...session,
          messages: session.messages.slice(-finalConfig.maxMessagesPerSession),
          messageCount: Math.min(session.messageCount, finalConfig.maxMessagesPerSession),
        }))

        const compressed = compressData(trimmedSessions)
        localStorage.setItem(STORAGE_KEYS.SESSIONS, compressed)

        // Update metadata
        const metadata = {
          lastSyncTime: new Date(),
          sessionCount: trimmedSessions.length,
          totalMessages: trimmedSessions.reduce((sum, s) => sum + s.messageCount, 0),
        }
        localStorage.setItem(STORAGE_KEYS.METADATA, JSON.stringify(metadata))

        setState((prev) => ({
          ...prev,
          sessions: trimmedSessions,
          lastSyncTime: new Date(),
          storageQuota: calculateStorageUsage(),
        }))

        setError(null)
      } catch (error) {
        console.error("Failed to save sessions:", error)
        setError("Failed to save chat history")
      }
    },
    [compressData, calculateStorageUsage],
  )

  // Initialize persistence
  useEffect(() => {
    const initializePersistence = async () => {
      setIsLoading(true)
      try {
        const sessions = await loadSessions()
        setState((prev) => ({
          ...prev,
          sessions,
          storageQuota: calculateStorageUsage(),
        }))
      } catch (error) {
        setError("Failed to initialize chat persistence")
      } finally {
        setIsLoading(false)
      }
    }

    initializePersistence()
  }, [loadSessions, calculateStorageUsage])

  // Auto-save functionality
  useEffect(() => {
    if (state.sessions.length === 0) return

    const interval = setInterval(() => {
      saveSessions(state.sessions)
    }, finalConfig.autoSaveInterval)

    return () => clearInterval(interval)
  }, [state.sessions, saveSessions])

  // Create a new session
  const createSession = useCallback((service: string): ChatSession => {
    const newSession: ChatSession = {
      id: `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      service,
      messages: [],
      startTime: new Date(),
      lastActivity: new Date(),
      messageCount: 0,
      isActive: true,
    }

    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) => ({ ...s, isActive: false })).concat(newSession),
      currentSessionId: newSession.id,
    }))

    return newSession
  }, [])

  // Add message to current session
  const addMessage = useCallback(
    (message: ChatMessage, sessionId?: string): void => {
      const targetSessionId = sessionId || state.currentSessionId
      if (!targetSessionId) return

      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((session) =>
          session.id === targetSessionId
            ? {
                ...session,
                messages: [...session.messages, { ...message, service: session.service }],
                lastActivity: new Date(),
                messageCount: session.messageCount + 1,
              }
            : session,
        ),
      }))
    },
    [state.currentSessionId],
  )

  // Update session messages
  const updateSessionMessages = useCallback((sessionId: string, messages: ChatMessage[]): void => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((session) =>
        session.id === sessionId
          ? {
              ...session,
              messages: messages.map((msg) => ({ ...msg, service: session.service })),
              lastActivity: new Date(),
              messageCount: messages.length,
            }
          : session,
      ),
    }))
  }, [])

  // Switch to existing session or create new one
  const switchToSession = useCallback(
    (service: string, forceNew = false): ChatSession => {
      if (!forceNew) {
        // Look for existing active session for this service
        const existingSession = state.sessions.find((s) => s.service === service && s.isActive)
        if (existingSession) {
          setState((prev) => ({
            ...prev,
            currentSessionId: existingSession.id,
          }))
          return existingSession
        }
      }

      // Create new session
      return createSession(service)
    },
    [state.sessions, createSession],
  )

  // Get session by ID
  const getSession = useCallback(
    (sessionId: string): ChatSession | undefined => {
      return state.sessions.find((s) => s.id === sessionId)
    },
    [state.sessions],
  )

  // Get current session
  const getCurrentSession = useCallback((): ChatSession | undefined => {
    if (!state.currentSessionId) return undefined
    return getSession(state.currentSessionId)
  }, [state.currentSessionId, getSession])

  // Delete session
  const deleteSession = useCallback((sessionId: string): void => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== sessionId),
      currentSessionId: prev.currentSessionId === sessionId ? null : prev.currentSessionId,
    }))
  }, [])

  // Clear all sessions
  const clearAllSessions = useCallback((): void => {
    setState((prev) => ({
      ...prev,
      sessions: [],
      currentSessionId: null,
    }))
    localStorage.removeItem(STORAGE_KEYS.SESSIONS)
    localStorage.removeItem(STORAGE_KEYS.METADATA)
  }, [])

  // Export sessions
  const exportSessions = useCallback(
    (sessionIds?: string[]): string => {
      const sessionsToExport = sessionIds ? state.sessions.filter((s) => sessionIds.includes(s.id)) : state.sessions

      const exportData = {
        version: "1.0",
        exportDate: new Date(),
        sessions: sessionsToExport,
        metadata: {
          totalSessions: sessionsToExport.length,
          totalMessages: sessionsToExport.reduce((sum, s) => sum + s.messageCount, 0),
        },
      }

      return JSON.stringify(exportData, null, 2)
    },
    [state.sessions],
  )

  // Import sessions
  const importSessions = useCallback((importData: string, mergeMode = true): boolean => {
    try {
      const parsed = JSON.parse(importData)
      const importedSessions: ChatSession[] = parsed.sessions.map((session: any) => ({
        ...session,
        id: mergeMode ? `imported-${Date.now()}-${session.id}` : session.id,
        startTime: new Date(session.startTime),
        lastActivity: new Date(session.lastActivity),
        messages: session.messages.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp),
        })),
        isActive: false,
      }))

      setState((prev) => ({
        ...prev,
        sessions: mergeMode ? [...prev.sessions, ...importedSessions] : importedSessions,
      }))

      return true
    } catch (error) {
      console.error("Failed to import sessions:", error)
      setError("Failed to import chat history")
      return false
    }
  }, [])

  // Get storage statistics
  const getStorageStats = useCallback(() => {
    const quota = calculateStorageUsage()
    return {
      ...quota,
      sessionCount: state.sessions.length,
      totalMessages: state.sessions.reduce((sum, s) => sum + s.messageCount, 0),
      oldestSession: state.sessions.reduce(
        (oldest, session) => (!oldest || session.startTime < oldest ? session.startTime : oldest),
        null as Date | null,
      ),
      newestSession: state.sessions.reduce(
        (newest, session) => (!newest || session.lastActivity > newest ? session.lastActivity : newest),
        null as Date | null,
      ),
    }
  }, [state.sessions, calculateStorageUsage])

  // Force save
  const forceSave = useCallback(async (): Promise<void> => {
    await saveSessions(state.sessions)
  }, [state.sessions, saveSessions])

  return {
    // State
    sessions: state.sessions,
    currentSessionId: state.currentSessionId,
    isLoading,
    error,
    storageQuota: state.storageQuota,

    // Session management
    createSession,
    switchToSession,
    getSession,
    getCurrentSession,
    deleteSession,
    clearAllSessions,

    // Message management
    addMessage,
    updateSessionMessages,

    // Import/Export
    exportSessions,
    importSessions,

    // Utilities
    getStorageStats,
    forceSave,
  }
}
