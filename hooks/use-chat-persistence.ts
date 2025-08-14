"use client";

import { useState, useEffect, useCallback } from "react";

interface ChatMessage {
  id: string;
  message: string;
  sender: "user" | "copilot";
  timestamp: Date;
  service?: string;
}

interface ChatSession {
  id: string;
  service: string;
  messages: ChatMessage[];
  startTime: Date;
  lastActivity: Date;
  messageCount: number;
  isActive: boolean;
}

interface PersistenceConfig {
  maxSessions: number;
  maxMessagesPerSession: number;
  autoSaveInterval: number;
  compressionEnabled: boolean;
  encryptionEnabled: boolean;
}

interface ChatPersistenceState {
  sessions: ChatSession[];
  currentSessionId: string | null;
  lastSyncTime: Date | null;
  storageQuota: {
    used: number;
    available: number;
  };
}

const DEFAULT_CONFIG: PersistenceConfig = {
  maxSessions: 50,
  maxMessagesPerSession: 1000,
  autoSaveInterval: 5000, // 5 seconds
  compressionEnabled: true,
  encryptionEnabled: false,
};

const STORAGE_KEYS = {
  SESSIONS: "azure-copilot-sessions",
  CONFIG: "azure-copilot-config",
  METADATA: "azure-copilot-metadata",
};

export function useChatPersistence(config: Partial<PersistenceConfig> = {}) {
  const [state, setState] = useState<ChatPersistenceState>({
    sessions: [],
    currentSessionId: null,
    lastSyncTime: null,
    storageQuota: { used: 0, available: 5 * 1024 * 1024 },
  });

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const finalConfig = { ...DEFAULT_CONFIG, ...config };

  // 仅在浏览器环境可用
  const hasWindow = () => typeof window !== "undefined";

  // --- compression helpers ---
  const compressData = useCallback(
    (data: any): string => {
      if (!finalConfig.compressionEnabled) return JSON.stringify(data);
      const jsonString = JSON.stringify(data);
      return typeof btoa === "function" ? btoa(jsonString) : jsonString;
    },
    [finalConfig.compressionEnabled]
  );

  const decompressData = useCallback(
    (compressedData: string): any => {
      if (!finalConfig.compressionEnabled) return JSON.parse(compressedData);
      try {
        const jsonString =
          typeof atob === "function" ? atob(compressedData) : compressedData;
        return JSON.parse(jsonString);
      } catch {
        // 兜底：如果不是 base64，当普通 JSON 解析
        return JSON.parse(compressedData);
      }
    },
    [finalConfig.compressionEnabled]
  );

  // --- Storage quota management (guarded) ---
  const calculateStorageUsage = useCallback(() => {
    if (!hasWindow()) {
      return { used: 0, available: 5 * 1024 * 1024 };
    }
    let totalSize = 0;
    for (const key in window.localStorage) {
      if (key.startsWith("azure-copilot-")) {
        totalSize += window.localStorage.getItem(key)?.length || 0;
      }
    }
    return {
      used: totalSize,
      available: 5 * 1024 * 1024 - totalSize, // 假设 5MB
    };
  }, []);

  // --- Load sessions (guarded) ---
  const loadSessions = useCallback(async (): Promise<ChatSession[]> => {
    if (!hasWindow()) return [];
    try {
      const storedData = window.localStorage.getItem(STORAGE_KEYS.SESSIONS);
      if (!storedData) return [];
      const decompressed = decompressData(storedData);
      // 反序列化日期
      return decompressed.map((session: any) => ({
        ...session,
        startTime: new Date(session.startTime),
        lastActivity: new Date(session.lastActivity),
        messages: session.messages.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp),
        })),
      }));
    } catch (e) {
      console.error("Failed to load sessions:", e);
      setError("Failed to load chat history");
      return [];
    }
  }, [decompressData]);

  // --- Save sessions (guarded) ---
  const saveSessions = useCallback(
    async (sessions: ChatSession[]): Promise<void> => {
      if (!hasWindow()) return;
      try {
        // 清理会话数量
        const sorted = sessions
          .slice()
          .sort((a, b) => b.lastActivity.getTime() - a.lastActivity.getTime())
          .slice(0, finalConfig.maxSessions);

        // 截断消息长度
        const trimmed = sorted.map((session) => ({
          ...session,
          messages: session.messages.slice(-finalConfig.maxMessagesPerSession),
          messageCount: Math.min(
            session.messageCount,
            finalConfig.maxMessagesPerSession
          ),
        }));

        const compressed = compressData(trimmed);
        window.localStorage.setItem(STORAGE_KEYS.SESSIONS, compressed);

        const metadata = {
          lastSyncTime: new Date(),
          sessionCount: trimmed.length,
          totalMessages: trimmed.reduce((sum, s) => sum + s.messageCount, 0),
        };
        window.localStorage.setItem(
          STORAGE_KEYS.METADATA,
          JSON.stringify(metadata)
        );

        setState((prev) => ({
          ...prev,
          sessions: trimmed,
          lastSyncTime: new Date(),
          storageQuota: calculateStorageUsage(),
        }));
        setError(null);
      } catch (e) {
        console.error("Failed to save sessions:", e);
        setError("Failed to save chat history");
      }
    },
    [
      compressData,
      calculateStorageUsage,
      finalConfig.maxMessagesPerSession,
      finalConfig.maxSessions,
    ]
  );

  // --- Initialize ---
  useEffect(() => {
    let mounted = true;
    const initializePersistence = async () => {
      setIsLoading(true);
      try {
        const sessions = await loadSessions();
        if (!mounted) return;
        setState((prev) => ({
          ...prev,
          sessions,
          storageQuota: calculateStorageUsage(),
        }));
      } catch {
        setError("Failed to initialize chat persistence");
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    initializePersistence();
    return () => {
      mounted = false;
    };
  }, [loadSessions, calculateStorageUsage]);

  // --- Auto-save ---
  useEffect(() => {
    if (state.sessions.length === 0 || !hasWindow()) return;
    const id = window.setInterval(() => {
      saveSessions(state.sessions);
    }, finalConfig.autoSaveInterval);
    return () => window.clearInterval(id);
  }, [state.sessions, saveSessions, finalConfig.autoSaveInterval]);

  // --- API ---
  const createSession = useCallback((service: string): ChatSession => {
    const newSession: ChatSession = {
      id: `session-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
      service,
      messages: [],
      startTime: new Date(),
      lastActivity: new Date(),
      messageCount: 0,
      isActive: true,
    };

    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) => ({ ...s, isActive: false })).concat(newSession),
      currentSessionId: newSession.id,
    }));

    return newSession;
  }, []);

  const addMessage = useCallback(
    (message: ChatMessage, sessionId?: string): void => {
      const targetSessionId = sessionId || state.currentSessionId;
      if (!targetSessionId) return;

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
            : session
        ),
      }));
    },
    [state.currentSessionId]
  );

  const updateSessionMessages = useCallback(
    (sessionId: string, messages: ChatMessage[]): void => {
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
            : session
        ),
      }));
    },
    []
  );

  const switchToSession = useCallback(
    (service: string, forceNew = false): ChatSession => {
      if (!forceNew) {
        const existingSession = state.sessions.find(
          (s) => s.service === service && s.isActive
        );
        if (existingSession) {
          setState((prev) => ({
            ...prev,
            currentSessionId: existingSession.id,
          }));
          return existingSession;
        }
      }
      return createSession(service);
    },
    [state.sessions, createSession]
  );

  const getSession = useCallback(
    (sessionId: string): ChatSession | undefined =>
      state.sessions.find((s) => s.id === sessionId),
    [state.sessions]
  );

  const getCurrentSession = useCallback((): ChatSession | undefined => {
    if (!state.currentSessionId) return undefined;
    return getSession(state.currentSessionId);
  }, [state.currentSessionId, getSession]);

  const deleteSession = useCallback((sessionId: string): void => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== sessionId),
      currentSessionId: prev.currentSessionId === sessionId ? null : prev.currentSessionId,
    }));
  }, []);

  const clearAllSessions = useCallback((): void => {
    setState((prev) => ({
      ...prev,
      sessions: [],
      currentSessionId: null,
    }));
    if (hasWindow()) {
      window.localStorage.removeItem(STORAGE_KEYS.SESSIONS);
      window.localStorage.removeItem(STORAGE_KEYS.METADATA);
    }
  }, []);

  const exportSessions = useCallback(
    (sessionIds?: string[]): string => {
      const sessionsToExport = sessionIds
        ? state.sessions.filter((s) => sessionIds.includes(s.id))
        : state.sessions;

      const exportData = {
        version: "1.0",
        exportDate: new Date(),
        sessions: sessionsToExport,
        metadata: {
          totalSessions: sessionsToExport.length,
          totalMessages: sessionsToExport.reduce((sum, s) => sum + s.messageCount, 0),
        },
      };

      return JSON.stringify(exportData, null, 2);
    },
    [state.sessions]
  );

  const importSessions = useCallback((importData: string, mergeMode = true): boolean => {
    try {
      const parsed = JSON.parse(importData);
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
      }));

      setState((prev) => ({
        ...prev,
        sessions: mergeMode ? [...prev.sessions, ...importedSessions] : importedSessions,
      }));

      return true;
    } catch (e) {
      console.error("Failed to import sessions:", e);
      setError("Failed to import chat history");
      return false;
    }
  }, []);

  const getStorageStats = useCallback(() => {
    const quota = calculateStorageUsage();
    return {
      ...quota,
      sessionCount: state.sessions.length,
      totalMessages: state.sessions.reduce((sum, s) => sum + s.messageCount, 0),
      oldestSession: state.sessions.reduce(
        (oldest, session) => (!oldest || session.startTime < oldest ? session.startTime : oldest),
        null as Date | null
      ),
      newestSession: state.sessions.reduce(
        (newest, session) => (!newest || session.lastActivity > newest ? session.lastActivity : newest),
        null as Date | null
      ),
    };
  }, [state.sessions, calculateStorageUsage]);

  const forceSave = useCallback(async (): Promise<void> => {
    await saveSessions(state.sessions);
  }, [state.sessions, saveSessions]);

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
  };
}
