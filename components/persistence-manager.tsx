"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Database,
  Download,
  Upload,
  Trash2,
  Save,
  HardDrive,
  Clock,
  FileText,
  AlertTriangle,
  CheckCircle,
} from "lucide-react"

interface PersistenceManagerProps {
  storageStats: {
    used: number
    available: number
    sessionCount: number
    totalMessages: number
    oldestSession: Date | null
    newestSession: Date | null
  }
  onExport: () => string
  onImport: (data: string) => boolean
  onClearAll: () => void
  onForceSave: () => Promise<void>
}

export function PersistenceManager({
  storageStats,
  onExport,
  onImport,
  onClearAll,
  onForceSave,
}: PersistenceManagerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [importData, setImportData] = useState("")
  const [importError, setImportError] = useState("")
  const [isSaving, setIsSaving] = useState(false)
  const [showClearConfirm, setShowClearConfirm] = useState(false)

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const getStorageUsagePercentage = (): number => {
    const total = storageStats.used + storageStats.available
    return total > 0 ? (storageStats.used / total) * 100 : 0
  }

  const getStorageStatusColor = (): string => {
    const percentage = getStorageUsagePercentage()
    if (percentage > 90) return "text-red-600"
    if (percentage > 70) return "text-yellow-600"
    return "text-green-600"
  }

  const handleExport = () => {
    const data = onExport()
    const blob = new Blob([data], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `azure-copilot-backup-${new Date().toISOString().split("T")[0]}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const handleImport = () => {
    setImportError("")
    if (!importData.trim()) {
      setImportError("Please paste the backup data")
      return
    }

    const success = onImport(importData)
    if (success) {
      setImportData("")
      setIsOpen(false)
    } else {
      setImportError("Invalid backup data format")
    }
  }

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      const content = e.target?.result as string
      setImportData(content)
    }
    reader.readAsText(file)
  }

  const handleForceSave = async () => {
    setIsSaving(true)
    try {
      await onForceSave()
    } finally {
      setIsSaving(false)
    }
  }

  const handleClearAll = () => {
    onClearAll()
    setShowClearConfirm(false)
    setIsOpen(false)
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="flex items-center gap-2 bg-transparent">
          <Database className="w-4 h-4" />
          Storage
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Database className="w-5 h-5" />
            Chat Persistence Manager
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="backup">Backup & Restore</TabsTrigger>
            <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <HardDrive className="w-4 h-4" />
                    Storage Usage
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Used</span>
                      <span className={getStorageStatusColor()}>{formatBytes(storageStats.used)}</span>
                    </div>
                    <Progress value={getStorageUsagePercentage()} className="h-2" />
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>{getStorageUsagePercentage().toFixed(1)}% used</span>
                      <span>{formatBytes(storageStats.available)} available</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Content Stats
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Sessions</span>
                      <Badge variant="secondary">{storageStats.sessionCount}</Badge>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Messages</span>
                      <Badge variant="secondary">{storageStats.totalMessages}</Badge>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Avg per session</span>
                      <Badge variant="outline">
                        {storageStats.sessionCount > 0
                          ? Math.round(storageStats.totalMessages / storageStats.sessionCount)
                          : 0}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {storageStats.oldestSession && storageStats.newestSession && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Timeline
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Oldest session</span>
                      <span className="text-gray-600">{storageStats.oldestSession.toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Latest activity</span>
                      <span className="text-gray-600">{storageStats.newestSession.toLocaleDateString()}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {getStorageUsagePercentage() > 80 && (
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Storage usage is high ({getStorageUsagePercentage().toFixed(1)}%). Consider exporting old sessions and
                  clearing storage to free up space.
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>

          <TabsContent value="backup" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Download className="w-4 h-4" />
                    Export Backup
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 mb-4">Download all your chat sessions as a JSON backup file.</p>
                  <Button onClick={handleExport} className="w-full">
                    <Download className="w-4 h-4 mr-2" />
                    Export All Sessions
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Upload className="w-4 h-4" />
                    Import Backup
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 mb-4">Restore sessions from a backup file.</p>
                  <div className="space-y-2">
                    <Input type="file" accept=".json" onChange={handleFileImport} />
                    <Button
                      onClick={() => document.querySelector('input[type="file"]')?.click()}
                      variant="outline"
                      className="w-full"
                    >
                      Choose Backup File
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            {importData && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Import Preview</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <Label htmlFor="import-data">Backup Data</Label>
                    <Textarea
                      id="import-data"
                      value={importData}
                      onChange={(e) => setImportData(e.target.value)}
                      placeholder="Paste your backup JSON data here..."
                      className="h-32 font-mono text-xs"
                    />
                    {importError && (
                      <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>{importError}</AlertDescription>
                      </Alert>
                    )}
                    <div className="flex gap-2">
                      <Button onClick={handleImport} className="flex-1">
                        <Upload className="w-4 h-4 mr-2" />
                        Import Sessions
                      </Button>
                      <Button variant="outline" onClick={() => setImportData("")}>
                        Clear
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="maintenance" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Save className="w-4 h-4" />
                    Manual Save
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 mb-4">Force save all current data to storage.</p>
                  <Button onClick={handleForceSave} disabled={isSaving} className="w-full">
                    {isSaving ? (
                      <>
                        <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        Force Save
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Trash2 className="w-4 h-4" />
                    Clear Storage
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 mb-4">
                    Permanently delete all stored chat sessions. This cannot be undone.
                  </p>
                  <Button variant="destructive" onClick={() => setShowClearConfirm(true)} className="w-full">
                    <Trash2 className="w-4 h-4 mr-2" />
                    Clear All Data
                  </Button>
                </CardContent>
              </Card>
            </div>

            {showClearConfirm && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <div className="space-y-3">
                    <p>Are you sure you want to delete all chat sessions? This action cannot be undone.</p>
                    <div className="flex gap-2">
                      <Button variant="destructive" size="sm" onClick={handleClearAll}>
                        <CheckCircle className="w-4 h-4 mr-1" />
                        Yes, Delete All
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setShowClearConfirm(false)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                </AlertDescription>
              </Alert>
            )}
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
