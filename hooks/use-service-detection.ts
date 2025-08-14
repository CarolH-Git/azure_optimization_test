"use client"

import { useState, useCallback } from "react"

interface ServiceTransition {
  from: string
  to: string
  timestamp: Date
  chatContext: string[]
}

interface ServiceDetectionState {
  currentService: string
  previousService: string | null
  transitionHistory: ServiceTransition[]
  isRelatedTransition: boolean
  confidence: number
}

export function useServiceDetection(initialService = "virtual-machines") {
  const [state, setState] = useState<ServiceDetectionState>({
    currentService: initialService,
    previousService: null,
    transitionHistory: [],
    isRelatedTransition: false,
    confidence: 0,
  })

  // Service relationship mapping
  const serviceRelationships = {
    "virtual-machines": ["storage", "networking", "security"],
    storage: ["virtual-machines", "app-services"],
    networking: ["virtual-machines", "security", "app-services"],
    security: ["virtual-machines", "networking", "app-services"],
    "app-services": ["storage", "networking", "security"],
  }

  // Keywords that suggest related tasks
  const relatedTaskKeywords = [
    "connect",
    "integrate",
    "configure",
    "setup",
    "deploy",
    "migrate",
    "backup",
    "secure",
    "monitor",
    "scale",
    "optimize",
    "troubleshoot",
  ]

  const analyzeTransitionContext = useCallback(
    (fromService: string, toService: string, recentMessages: string[]) => {
      let confidence = 0
      let isRelated = false

      // Check if services are naturally related
      const relatedServices = serviceRelationships[fromService as keyof typeof serviceRelationships] || []
      if (relatedServices.includes(toService)) {
        confidence += 0.3
        isRelated = true
      }

      // Analyze recent chat messages for context clues
      const recentText = recentMessages.join(" ").toLowerCase()
      const keywordMatches = relatedTaskKeywords.filter((keyword) => recentText.includes(keyword)).length

      if (keywordMatches > 0) {
        confidence += Math.min(keywordMatches * 0.2, 0.4)
        isRelated = true
      }

      // Check for service-specific transition patterns
      const transitionPatterns = {
        "virtual-machines->storage": 0.4, // Common: VM needs storage
        "virtual-machines->networking": 0.5, // Very common: VM networking
        "storage->virtual-machines": 0.3, // Moderate: Storage for VM
        "networking->security": 0.6, // High: Network security
        "security->networking": 0.6, // High: Secure networking
      }

      const transitionKey = `${fromService}->${toService}` as keyof typeof transitionPatterns
      if (transitionPatterns[transitionKey]) {
        confidence += transitionPatterns[transitionKey]
        isRelated = true
      }

      // Time-based analysis - recent transitions are more likely related
      const now = new Date()
      const recentTransitions = state.transitionHistory.filter(
        (t) => now.getTime() - t.timestamp.getTime() < 300000, // 5 minutes
      )

      if (recentTransitions.length > 0) {
        confidence += 0.2
        isRelated = true
      }

      return {
        isRelated,
        confidence: Math.min(confidence, 1.0),
      }
    },
    [state.transitionHistory],
  )

  const switchService = useCallback(
    (newService: string, chatMessages: string[] = []) => {
      if (newService === state.currentService) return

      const analysis = analyzeTransitionContext(state.currentService, newService, chatMessages)

      const transition: ServiceTransition = {
        from: state.currentService,
        to: newService,
        timestamp: new Date(),
        chatContext: chatMessages.slice(-5), // Keep last 5 messages for context
      }

      setState((prev) => ({
        currentService: newService,
        previousService: prev.currentService,
        transitionHistory: [...prev.transitionHistory.slice(-9), transition], // Keep last 10 transitions
        isRelatedTransition: analysis.isRelated,
        confidence: analysis.confidence,
      }))

      return analysis
    },
    [state.currentService, analyzeTransitionContext],
  )

  const getRecommendation = useCallback(() => {
    if (state.confidence > 0.6) {
      return {
        keepHistory: true,
        reason: "High confidence this is a related task",
        taskType: "chain" as const,
      }
    } else if (state.confidence > 0.3) {
      return {
        keepHistory: true,
        reason: "Moderate confidence - services are related",
        taskType: "chain" as const,
      }
    } else {
      return {
        keepHistory: false,
        reason: "Low confidence - likely a separate task",
        taskType: "separate" as const,
      }
    }
  }, [state.confidence])

  const getTransitionInsights = useCallback(() => {
    const recentTransitions = state.transitionHistory.slice(-3)
    const patterns = recentTransitions.map((t) => `${t.from} → ${t.to}`)

    return {
      recentPattern: patterns.join(" → "),
      isFrequentTransition:
        state.transitionHistory.filter((t) => t.from === state.previousService && t.to === state.currentService)
          .length > 1,
      averageConfidence:
        state.transitionHistory.length > 0
          ? state.transitionHistory.reduce((sum, t) => sum, 0) / state.transitionHistory.length
          : 0,
    }
  }, [state])

  return {
    currentService: state.currentService,
    previousService: state.previousService,
    isRelatedTransition: state.isRelatedTransition,
    confidence: state.confidence,
    switchService,
    getRecommendation,
    getTransitionInsights,
    transitionHistory: state.transitionHistory,
  }
}
