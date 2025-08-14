"use client"

import { useState, useEffect } from "react"
import { AzurePortalLayout } from "@/components/azure-portal-layout"
import { CopilotChat } from "@/components/copilot-chat"
import { ServiceSwitchDialog } from "@/components/service-switch-dialog"
import { ServiceContextAnalyzer } from "@/components/service-context-analyzer"
import { ServiceContextSwitcher } from "@/components/service-context-switcher"
import { PersistenceManager } from "@/components/persistence-manager"
import { useServiceDetection } from "@/hooks/use-service-detection"
import { useChatPersistence } from "@/hooks/use-chat-persistence"

interface ChatMessage {
  id: string
  message: string
  sender: "user" | "copilot"
  timestamp: Date
}

export default function AzurePortal() {
  const [showCopilot, setShowCopilot] = useState(false)
  const [showSwitchDialog, setShowSwitchDialog] = useState(false)
  const [showContextAnalyzer, setShowContextAnalyzer] = useState(false)
  const [pendingService, setPendingService] = useState<string | null>(null)

  const {
    currentService,
    previousService,
    isRelatedTransition,
    confidence,
    switchService,
    getRecommendation,
    transitionHistory,
  } = useServiceDetection("virtual-machines")

  const {
    sessions,
    currentSessionId,
    isLoading: persistenceLoading,
    error: persistenceError,
    createSession,
    switchToSession,
    getCurrentSession,
    updateSessionMessages,
    exportSessions,
    importSessions,
    clearAllSessions,
    getStorageStats,
    forceSave,
  } = useChatPersistence({
    maxSessions: 100,
    autoSaveInterval: 3000,
  })

  // Initialize or switch session when service changes
  useEffect(() => {
    if (!persistenceLoading) {
      switchToSession(currentService)
    }
  }, [currentService, persistenceLoading, switchToSession])

  const currentSession = getCurrentSession()
  const chatHistory = currentSession?.messages || []

  // Enhanced service relationships for context switcher
  const serviceRelationships = {
    "virtual-machines": ["storage", "networking", "security", "monitoring"],
    storage: ["virtual-machines", "app-services", "databases"],
    networking: ["virtual-machines", "security", "app-services"],
    security: ["virtual-machines", "networking", "app-services", "databases"],
    "app-services": ["storage", "networking", "security", "databases"],
    databases: ["storage", "security", "app-services", "monitoring"],
    monitoring: ["virtual-machines", "app-services", "databases"],
    "ai-services": ["app-services", "storage", "databases"],
  }

  const handleServiceSwitch = (newService: string, sessionId?: string) => {
    if (sessionId) {
      // Direct session switch - no dialog needed
      switchService(newService)
      return
    }

    if (chatHistory.length > 0 && newService !== currentService) {
      const recentMessages = chatHistory.slice(-5).map((msg) => msg.message)
      const analysis = switchService(newService, recentMessages)

      setPendingService(newService)
      setShowSwitchDialog(true)

      // Show context analyzer for complex transitions
      if (analysis && analysis.confidence > 0.3) {
        setShowContextAnalyzer(true)
      }
    } else {
      switchService(newService)
    }
  }

  const handleCreateNewSession = (service: string) => {
    switchService(service)
    switchToSession(service, true) // Force new session
  }

  const handleSwitchConfirm = (keepHistory: boolean, isChainTask: boolean) => {
    if (pendingService) {
      if (keepHistory && currentSession) {
        // Keep history by switching to existing session or creating new one with history
        const newSession = switchToSession(pendingService, false)
        if (isChainTask && currentSession.messages.length > 0) {
          // Merge current history into new session
          const mergedMessages = [...newSession.messages, ...currentSession.messages]
          updateSessionMessages(newSession.id, mergedMessages)
        }
      } else {
        // Start fresh - create new session
        switchToSession(pendingService, true)
      }
    }

    setShowSwitchDialog(false)
    setShowContextAnalyzer(false)
    setPendingService(null)
  }

  const handleSwitchCancel = () => {
    setShowSwitchDialog(false)
    setShowContextAnalyzer(false)
    setPendingService(null)
  }

  const handleUpdateHistory = (messages: ChatMessage[]) => {
    if (currentSession) {
      updateSessionMessages(currentSession.id, messages)
    }
  }

  const recommendation = getRecommendation()
  const storageStats = getStorageStats()

  if (persistenceLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 mx-auto mb-4 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
          <p className="text-gray-600">Loading chat history...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AzurePortalLayout
        currentService={currentService}
        onServiceSwitch={handleServiceSwitch}
        onToggleCopilot={() => setShowCopilot(!showCopilot)}
        showCopilot={showCopilot}
        // Added context switcher component
        contextSwitcherComponent={
          <ServiceContextSwitcher
            currentService={currentService}
            sessions={sessions}
            onServiceSwitch={handleServiceSwitch}
            onCreateNewSession={handleCreateNewSession}
            serviceRelationships={serviceRelationships}
            transitionHistory={transitionHistory}
          />
        }
      />

      {showCopilot && (
        <CopilotChat
          currentService={currentService}
          chatHistory={chatHistory}
          onUpdateHistory={handleUpdateHistory}
          onClose={() => setShowCopilot(false)}
        />
      )}

      <ServiceSwitchDialog
        isOpen={showSwitchDialog}
        currentService={previousService || currentService}
        newService={pendingService || ""}
        confidence={confidence}
        recommendation={recommendation}
        onConfirm={handleSwitchConfirm}
        onCancel={handleSwitchCancel}
      />

      {showContextAnalyzer && (
        <div className="fixed top-4 left-4 z-40">
          <ServiceContextAnalyzer
            currentService={currentService}
            previousService={previousService}
            confidence={confidence}
            isRelatedTransition={isRelatedTransition}
            transitionHistory={transitionHistory}
          />
        </div>
      )}

      {/* Persistence Manager - accessible from anywhere */}
      <div className="fixed bottom-4 left-4 z-30">
        <PersistenceManager
          storageStats={storageStats}
          onExport={() => exportSessions()}
          onImport={(data) => importSessions(data, true)}
          onClearAll={clearAllSessions}
          onForceSave={forceSave}
        />
      </div>

      {persistenceError && (
        <div className="fixed bottom-4 right-4 z-30">
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            <p className="text-sm">{persistenceError}</p>
          </div>
        </div>
      )}
    </div>
  )
}
