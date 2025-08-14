"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { X, Send, Bot, User, Sparkles } from "lucide-react"
import { HistoryManager } from "@/components/history-manager"
import { HistoryPreview } from "@/components/history-preview"

interface ChatMessage {
  id: string
  message: string
  sender: "user" | "copilot"
  timestamp: Date
}

interface CopilotChatProps {
  currentService: string
  chatHistory: ChatMessage[]
  onUpdateHistory: (history: ChatMessage[]) => void
  onClose: () => void
}

export function CopilotChat({ currentService, chatHistory, onUpdateHistory, onClose }: CopilotChatProps) {
  const [input, setInput] = useState("")
  const [isTyping, setIsTyping] = useState(false)
  const [showHistoryPreview, setShowHistoryPreview] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [chatHistory])

  const handleSend = async () => {
    if (!input.trim()) return

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      message: input,
      sender: "user",
      timestamp: new Date(),
    }

    onUpdateHistory([...chatHistory, userMessage])
    setInput("")
    setIsTyping(true)

    // Simulate copilot response
    setTimeout(() => {
      const copilotResponse: ChatMessage = {
        id: (Date.now() + 1).toString(),
        message: getCopilotResponse(input, currentService),
        sender: "copilot",
        timestamp: new Date(),
      }
      onUpdateHistory([...chatHistory, userMessage, copilotResponse])
      setIsTyping(false)
    }, 1500)
  }

  const getCopilotResponse = (userInput: string, service: string) => {
    const responses = {
      "virtual-machines": [
        "I can help you manage your virtual machines. Would you like me to show you how to create a new VM, check performance metrics, or troubleshoot an existing one?",
        "For VM optimization, I recommend checking your CPU and memory usage. Would you like me to guide you through the monitoring dashboard?",
        "I notice you're working with VMs. I can help you with scaling, backup configurations, or security settings. What would you like to focus on?",
      ],
      storage: [
        "I can assist with your storage accounts. Would you like help with blob storage, file shares, or access policies?",
        "For storage optimization, consider using lifecycle management policies. I can show you how to set them up.",
        "I see you're managing storage. I can help with data migration, backup strategies, or cost optimization. What interests you most?",
      ],
      default: [
        `I'm here to help with your ${service.replace("-", " ")} management. What would you like to know?`,
        `For ${service.replace("-", " ")}, I can provide guidance on best practices, troubleshooting, and optimization.`,
        `Let me know what specific aspect of ${service.replace("-", " ")} you'd like assistance with.`,
      ],
    }

    const serviceResponses = responses[service as keyof typeof responses] || responses.default
    return serviceResponses[Math.floor(Math.random() * serviceResponses.length)]
  }

  const handleExportHistory = () => {
    const dataStr = JSON.stringify(chatHistory, null, 2)
    const dataUri = "data:application/json;charset=utf-8," + encodeURIComponent(dataStr)
    const exportFileDefaultName = `azure-copilot-${currentService}-${new Date().toISOString().split("T")[0]}.json`

    const linkElement = document.createElement("a")
    linkElement.setAttribute("href", dataUri)
    linkElement.setAttribute("download", exportFileDefaultName)
    linkElement.click()
  }

  const handleImportHistory = (history: ChatMessage[]) => {
    onUpdateHistory(history)
  }

  const handleRestoreHistory = (messages: ChatMessage[]) => {
    onUpdateHistory([...chatHistory, ...messages])
    setShowHistoryPreview(false)
  }

  return (
    <div className="fixed right-4 top-4 bottom-4 w-96 bg-white border border-gray-200 rounded-lg shadow-lg flex flex-col z-50">
      {/* Header */}
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 border-b">
        <CardTitle className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          Azure Copilot
        </CardTitle>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            {currentService.replace("-", " ")}
          </Badge>
          <HistoryManager
            currentHistory={chatHistory}
            onRestoreHistory={handleRestoreHistory}
            onClearHistory={() => onUpdateHistory([])}
            onExportHistory={handleExportHistory}
            onImportHistory={handleImportHistory}
          />
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>

      {/* Chat Messages */}
      <CardContent className="flex-1 overflow-auto p-4 space-y-4">
        {chatHistory.length === 0 && (
          <div className="text-center text-gray-500 py-8">
            <Bot className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p className="text-sm">Hi! I'm your Azure Copilot assistant.</p>
            <p className="text-xs mt-1">Ask me anything about {currentService.replace("-", " ")}.</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4 bg-transparent"
              onClick={() => setShowHistoryPreview(!showHistoryPreview)}
            >
              {showHistoryPreview ? "Hide" : "Show"} Recent History
            </Button>
          </div>
        )}

        {showHistoryPreview && chatHistory.length === 0 && (
          <HistoryPreview
            messages={[]} // Would be populated with recent history from storage
            title="Recent Conversations"
            showRestoreButton={true}
            onRestore={() => {
              // Mock restore functionality
              const mockHistory: ChatMessage[] = [
                {
                  id: "mock-1",
                  message: "How do I configure auto-scaling for my VMs?",
                  sender: "user",
                  timestamp: new Date(Date.now() - 300000),
                },
                {
                  id: "mock-2",
                  message: "I can help you set up auto-scaling. Let me guide you through the process...",
                  sender: "copilot",
                  timestamp: new Date(Date.now() - 290000),
                },
              ]
              handleRestoreHistory(mockHistory)
            }}
            maxHeight="h-32"
          />
        )}

        {chatHistory.map((message) => (
          <div key={message.id} className={`flex gap-3 ${message.sender === "user" ? "justify-end" : "justify-start"}`}>
            {message.sender === "copilot" && (
              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
                <Bot className="w-4 h-4 text-white" />
              </div>
            )}
            <div
              className={`max-w-[80%] p-3 rounded-lg ${
                message.sender === "user" ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-900"
              }`}
            >
              <p className="text-sm">{message.message}</p>
              <p className={`text-xs mt-1 ${message.sender === "user" ? "text-blue-100" : "text-gray-500"}`}>
                {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
            {message.sender === "user" && (
              <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0">
                <User className="w-4 h-4 text-gray-600" />
              </div>
            )}
          </div>
        ))}

        {isTyping && (
          <div className="flex gap-3 justify-start">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div className="bg-gray-100 p-3 rounded-lg">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                <div
                  className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                  style={{ animationDelay: "0.1s" }}
                ></div>
                <div
                  className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                  style={{ animationDelay: "0.2s" }}
                ></div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </CardContent>

      {/* Input */}
      <div className="p-4 border-t">
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask me about Azure services..."
            onKeyPress={(e) => e.key === "Enter" && handleSend()}
            className="flex-1"
          />
          <Button onClick={handleSend} disabled={!input.trim() || isTyping}>
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
