"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { History, Download, Trash2, MessageSquare, Bot, User, Calendar, Filter, BarChart3 } from "lucide-react"

interface ChatMessage {
  id: string
  message: string
  sender: "user" | "copilot"
  timestamp: Date
  service?: string
}

interface HistorySession {
  id: string
  service: string
  messages: ChatMessage[]
  startTime: Date
  endTime: Date
  messageCount: number
}

interface HistoryManagerProps {
  currentHistory: ChatMessage[]
  onRestoreHistory: (messages: ChatMessage[]) => void
  onClearHistory: () => void
  onExportHistory: () => void
  onImportHistory: (history: ChatMessage[]) => void
}

export function HistoryManager({
  currentHistory,
  onRestoreHistory,
  onClearHistory,
  onExportHistory,
  onImportHistory,
}: HistoryManagerProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedService, setSelectedService] = useState<string>("all")
  const [isOpen, setIsOpen] = useState(false)

  // Mock historical sessions - in real app, this would come from storage
  const [historicalSessions] = useState<HistorySession[]>([
    {
      id: "session-1",
      service: "virtual-machines",
      messages: [
        {
          id: "1",
          message: "How do I create a new VM?",
          sender: "user",
          timestamp: new Date(Date.now() - 3600000),
          service: "virtual-machines",
        },
        {
          id: "2",
          message: "I can help you create a virtual machine. Let me guide you through the process...",
          sender: "copilot",
          timestamp: new Date(Date.now() - 3590000),
          service: "virtual-machines",
        },
      ],
      startTime: new Date(Date.now() - 3600000),
      endTime: new Date(Date.now() - 3500000),
      messageCount: 8,
    },
    {
      id: "session-2",
      service: "storage",
      messages: [
        {
          id: "3",
          message: "I need to set up blob storage",
          sender: "user",
          timestamp: new Date(Date.now() - 7200000),
          service: "storage",
        },
        {
          id: "4",
          message: "I'll help you configure Azure Blob Storage. First, let's create a storage account...",
          sender: "copilot",
          timestamp: new Date(Date.now() - 7190000),
          service: "storage",
        },
      ],
      startTime: new Date(Date.now() - 7200000),
      endTime: new Date(Date.now() - 7000000),
      messageCount: 12,
    },
  ])

  const filteredSessions = useMemo(() => {
    return historicalSessions.filter((session) => {
      const matchesService = selectedService === "all" || session.service === selectedService
      const matchesSearch =
        searchQuery === "" ||
        session.messages.some((msg) => msg.message.toLowerCase().includes(searchQuery.toLowerCase()))
      return matchesService && matchesSearch
    })
  }, [historicalSessions, selectedService, searchQuery])

  const historyStats = useMemo(() => {
    const totalMessages = historicalSessions.reduce((sum, session) => sum + session.messageCount, 0)
    const totalSessions = historicalSessions.length
    const serviceBreakdown = historicalSessions.reduce(
      (acc, session) => {
        acc[session.service] = (acc[session.service] || 0) + 1
        return acc
      },
      {} as Record<string, number>,
    )

    return {
      totalMessages,
      totalSessions,
      serviceBreakdown,
      currentSessionMessages: currentHistory.length,
    }
  }, [historicalSessions, currentHistory])

  const formatServiceName = (service: string) => {
    return service.replace("-", " ").replace(/\b\w/g, (l) => l.toUpperCase())
  }

  const handleExportSession = (session: HistorySession) => {
    const dataStr = JSON.stringify(session, null, 2)
    const dataUri = "data:application/json;charset=utf-8," + encodeURIComponent(dataStr)
    const exportFileDefaultName = `azure-copilot-${session.service}-${session.startTime.toISOString().split("T")[0]}.json`

    const linkElement = document.createElement("a")
    linkElement.setAttribute("href", dataUri)
    linkElement.setAttribute("download", exportFileDefaultName)
    linkElement.click()
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="flex items-center gap-2 bg-transparent">
          <History className="w-4 h-4" />
          Manage History
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="w-5 h-5" />
            Chat History Manager
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="current" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="current">Current Session</TabsTrigger>
            <TabsTrigger value="history">Past Sessions</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="current" className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Current Chat Session</h3>
                <p className="text-sm text-gray-600">{currentHistory.length} messages</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={onExportHistory}>
                  <Download className="w-4 h-4 mr-2" />
                  Export
                </Button>
                <Button variant="outline" size="sm" onClick={onClearHistory}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Clear
                </Button>
              </div>
            </div>

            <ScrollArea className="h-64 border rounded-lg p-4">
              {currentHistory.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  <MessageSquare className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>No messages in current session</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {currentHistory.map((message) => (
                    <div key={message.id} className="flex gap-3">
                      <div className="flex-shrink-0">
                        {message.sender === "user" ? (
                          <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                            <User className="w-3 h-3 text-white" />
                          </div>
                        ) : (
                          <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center">
                            <Bot className="w-3 h-3 text-white" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium capitalize">{message.sender}</span>
                          <span className="text-xs text-gray-500">{message.timestamp.toLocaleTimeString()}</span>
                        </div>
                        <p className="text-sm text-gray-700">{message.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <div className="flex gap-4">
              <div className="flex-1">
                <Input
                  placeholder="Search chat history..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full"
                />
              </div>
              <select
                value={selectedService}
                onChange={(e) => setSelectedService(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md"
              >
                <option value="all">All Services</option>
                <option value="virtual-machines">Virtual Machines</option>
                <option value="storage">Storage</option>
                <option value="networking">Networking</option>
                <option value="security">Security</option>
              </select>
            </div>

            <ScrollArea className="h-80">
              <div className="space-y-3">
                {filteredSessions.map((session) => (
                  <Card key={session.id} className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <Badge variant="secondary">{formatServiceName(session.service)}</Badge>
                        <div className="text-sm text-gray-600">
                          <Calendar className="w-4 h-4 inline mr-1" />
                          {session.startTime.toLocaleDateString()}
                        </div>
                        <div className="text-sm text-gray-600">
                          <MessageSquare className="w-4 h-4 inline mr-1" />
                          {session.messageCount} messages
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => onRestoreHistory(session.messages)}>
                          Restore
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleExportSession(session)}>
                          <Download className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {session.messages.slice(0, 2).map((message) => (
                        <div key={message.id} className="text-sm">
                          <span className="font-medium capitalize">{message.sender}:</span>{" "}
                          <span className="text-gray-600">
                            {message.message.length > 100 ? message.message.substring(0, 100) + "..." : message.message}
                          </span>
                        </div>
                      ))}
                      {session.messages.length > 2 && (
                        <p className="text-xs text-gray-500">+{session.messages.length - 2} more messages...</p>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="p-4">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-blue-500" />
                  <div>
                    <p className="text-2xl font-bold">{historyStats.totalMessages}</p>
                    <p className="text-sm text-gray-600">Total Messages</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-green-500" />
                  <div>
                    <p className="text-2xl font-bold">{historyStats.totalSessions}</p>
                    <p className="text-sm text-gray-600">Chat Sessions</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-purple-500" />
                  <div>
                    <p className="text-2xl font-bold">{historyStats.currentSessionMessages}</p>
                    <p className="text-sm text-gray-600">Current Session</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center gap-2">
                  <Filter className="w-5 h-5 text-orange-500" />
                  <div>
                    <p className="text-2xl font-bold">{Object.keys(historyStats.serviceBreakdown).length}</p>
                    <p className="text-sm text-gray-600">Services Used</p>
                  </div>
                </div>
              </Card>
            </div>

            <Card className="p-4">
              <CardHeader className="px-0 pt-0">
                <CardTitle className="text-lg">Service Usage Breakdown</CardTitle>
              </CardHeader>
              <CardContent className="px-0">
                <div className="space-y-3">
                  {Object.entries(historyStats.serviceBreakdown).map(([service, count]) => (
                    <div key={service} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{formatServiceName(service)}</Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-32 bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-500 h-2 rounded-full"
                            style={{
                              width: `${(count / historyStats.totalSessions) * 100}%`,
                            }}
                          ></div>
                        </div>
                        <span className="text-sm font-medium">{count}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={() => setIsOpen(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
