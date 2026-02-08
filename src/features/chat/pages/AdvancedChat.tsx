import { useState, useEffect, useRef } from "react";
import { useApp } from "@/shared/contexts/AppContext";
import { socketClient } from "@/shared/lib/socket";
import { apiClient } from "@/shared/lib/api";
import { toast } from "sonner";
import {
  Search,
  Plus,
  MessageSquare,
  Users,
  Settings,
  Send,
  Phone,
  Mic,
  MoreVertical,
  ChevronDown,
  Hash,
  X,
  Filter,
  Bell,
  Star,
  Loader2,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";
import { ScrollArea } from "@/shared/components/ui/scroll-area";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { cn } from "@/shared/lib/utils";

interface ChatUser {
  _id: string;
  full_name: string;
  email: string;
  avatar?: string;
  status: "online" | "offline" | "typing";
  role?: string;
}

interface ChatChannel {
  _id: string;
  name: string;
  description?: string;
  scope: "GLOBAL_DM" | "ORG_INTERNAL" | "PROJECT_TEAM" | "CROSS_ORG_PARTNER";
  participants: ChatUser[];
  lastMessage?: any;
  unreadCount?: number;
  isPinned?: boolean;
  createdAt?: Date;
  isGroup?: boolean;
}

interface ChatMessage {
  _id: string;
  conversationId: string;
  senderId: string;
  sender?: ChatUser;
  content: string;
  reactions?: Record<string, string[]>;
  attachments?: any[];
  createdAt: Date;
  updatedAt?: Date;
}

export default function AdvancedChat() {
  const { currentWorkspace, user } = useApp();
  const { token } = useApp();

  // State
  const [channels, setChannels] = useState<ChatChannel[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<ChatChannel | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageInput, setMessageInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [availableUsers, setAvailableUsers] = useState<ChatUser[]>([]);
  const [activeTab, setActiveTab] = useState("all");
  const [filteredChannels, setFilteredChannels] = useState<ChatChannel[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load channels
  useEffect(() => {
    loadChannels();
  }, [currentWorkspace?._id]);

  // Load messages when channel changes
  useEffect(() => {
    if (selectedChannel) {
      loadMessages(selectedChannel._id);
    }
  }, [selectedChannel?._id]);

  // Socket listeners
  useEffect(() => {
    socketClient.on("message:new", (data: ChatMessage) => {
      if (data.conversationId === selectedChannel?._id) {
        setMessages((prev) => [...prev, data]);
        scrollToBottom();
      }
    });

    socketClient.on("typing:start", (data: { conversationId: string; userId: string }) => {
      if (data.conversationId === selectedChannel?._id) {
        // Show typing indicator
      }
    });

    return () => {
      socketClient.off("message:new");
      socketClient.off("typing:start");
    };
  }, [selectedChannel?._id]);

  const loadChannels = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get(`/api/chat/conversations/${currentWorkspace?._id}`);
      setChannels(response.conversations || []);
    } catch (error) {
      console.error("Failed to load channels:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (conversationId: string) => {
    try {
      const response = await apiClient.get(`/api/chat/messages/${conversationId}`);
      setMessages(response.messages || []);
      scrollToBottom();
    } catch (error) {
      console.error("Failed to load messages:", error);
    }
  };

  const sendMessage = async () => {
    if (!messageInput.trim() || !selectedChannel) return;

    try {
      const response = await apiClient.post(`/api/chat/messages`, {
        conversationId: selectedChannel._id,
        content: messageInput,
        senderId: user?._id,
      });

      if (response.success) {
        setMessageInput("");
        socketClient.emit("message:sent", response.message);
      }
    } catch (error) {
      toast.error("Failed to send message");
    }
  };

  const createDMChannel = async (userId: string) => {
    try {
      const response = await apiClient.post(`/api/chat/conversations/dm`, {
        recipientId: userId,
        workspaceId: currentWorkspace?._id,
      });

      if (response.success) {
        setSelectedChannel(response.conversation);
        setChannels((prev) => [...prev, response.conversation]);
        setIsCreatingGroup(false);
      }
    } catch (error) {
      toast.error("Failed to create DM");
    }
  };

  const createGroupChannel = async () => {
    if (selectedUsers.length < 2) {
      toast.error("Select at least 2 members for a group");
      return;
    }

    try {
      const response = await apiClient.post(`/api/chat/conversations/group`, {
        participantIds: [...selectedUsers, user?._id],
        name: `Group - ${selectedUsers.length + 1} members`,
        workspaceId: currentWorkspace?._id,
      });

      if (response.success) {
        setChannels((prev) => [...prev, response.conversation]);
        setSelectedChannel(response.conversation);
        setSelectedUsers([]);
        setIsCreatingGroup(false);
      }
    } catch (error) {
      toast.error("Failed to create group");
    }
  };

  const filterChannels = () => {
    let filtered = channels;

    if (activeTab === "pinned") {
      filtered = filtered.filter((c) => c.isPinned);
    } else if (activeTab === "dms") {
      filtered = filtered.filter((c) => c.scope === "GLOBAL_DM" && c.participants.length === 2);
    } else if (activeTab === "groups") {
      filtered = filtered.filter((c) => c.isGroup || (c.scope === "GLOBAL_DM" && c.participants.length > 2));
    } else if (activeTab === "teams") {
      filtered = filtered.filter((c) => c.scope === "PROJECT_TEAM");
    }

    if (searchQuery) {
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredChannels(filtered);
  };

  useEffect(() => {
    filterChannels();
  }, [channels, activeTab, searchQuery]);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  const getOtherParticipant = (channel: ChatChannel): ChatUser | null => {
    if (!user) return null;
    return (
      channel.participants.find((p) => p._id !== user._id) || null
    );
  };

  return (
    <div className="flex h-screen bg-slate-900 text-white">
      {/* Sidebar */}
      <div className="w-80 border-r border-white/10 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-white/10">
          <h1 className="text-xl font-bold mb-4">Messaging</h1>
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-500" />
              <Input
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-slate-800/50 border-white/10 text-white"
              />
            </div>
            <Button
              onClick={() => setIsCreatingGroup(!isCreatingGroup)}
              size="icon"
              variant="ghost"
              className="hover:bg-slate-800"
            >
              <Plus className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
          <TabsList className="grid w-full grid-cols-5 bg-transparent border-b border-white/10 rounded-none">
            <TabsTrigger value="all" className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-500">
              All
            </TabsTrigger>
            <TabsTrigger value="dms" className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-500">
              DMs
            </TabsTrigger>
            <TabsTrigger value="groups" className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-500">
              Groups
            </TabsTrigger>
            <TabsTrigger value="teams" className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-500">
              Teams
            </TabsTrigger>
            <TabsTrigger value="pinned" className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-500">
              <Star className="w-4 h-4" />
            </TabsTrigger>
          </TabsList>

          {/* Channel List */}
          <ScrollArea className="flex-1">
            <div className="space-y-1 p-2">
              {loading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-5 h-5 animate-spin" />
                </div>
              ) : filteredChannels.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No conversations yet</p>
                </div>
              ) : (
                filteredChannels.map((channel) => {
                  const otherUser = getOtherParticipant(channel);
                  const isSelected = selectedChannel?._id === channel._id;

                  return (
                    <button
                      key={channel._id}
                      onClick={() => setSelectedChannel(channel)}
                      className={cn(
                        "w-full text-left px-3 py-2 rounded-lg transition-colors",
                        isSelected ? "bg-slate-700 text-white" : "hover:bg-slate-800 text-gray-300"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="font-medium truncate flex items-center gap-2">
                            {channel.scope === "PROJECT_TEAM" && (
                              <Hash className="w-3 h-3 text-gray-500" />
                            )}
                            {channel.name}
                            {channel.unreadCount ? (
                              <Badge className="bg-blue-600 text-xs">{channel.unreadCount}</Badge>
                            ) : null}
                          </div>
                          <div className="text-xs text-gray-400 truncate">
                            {channel.lastMessage?.content || channel.description || "No messages yet"}
                          </div>
                        </div>
                        {channel.isPinned && <Star className="w-4 h-4 text-yellow-500" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </ScrollArea>
        </Tabs>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedChannel ? (
          <>
            {/* Chat Header */}
            <div className="border-b border-white/10 p-4 flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-semibold">{selectedChannel.name}</h2>
                  {selectedChannel.scope === "PROJECT_TEAM" && (
                    <Badge className="bg-purple-600">Team Channel</Badge>
                  )}
                </div>
                <p className="text-sm text-gray-400">
                  {selectedChannel.participants.length} members
                </p>
              </div>

              <div className="flex gap-2">
                <Button size="icon" variant="ghost" className="hover:bg-slate-800">
                  <Phone className="w-5 h-5" />
                </Button>
                <Button size="icon" variant="ghost" className="hover:bg-slate-800">
                  <Settings className="w-5 h-5" />
                </Button>
                <Button size="icon" variant="ghost" className="hover:bg-slate-800">
                  <MoreVertical className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div
                    key={msg._id}
                    className={cn("flex gap-3", msg.senderId === user?._id ? "justify-end" : "justify-start")}
                  >
                    {msg.senderId !== user?._id && (
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-xs font-bold">
                        {msg.sender?.full_name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className={cn(msg.senderId === user?._id ? "max-w-xs" : "max-w-md")}>
                      {msg.senderId !== user?._id && (
                        <div className="text-xs text-gray-400 mb-1">{msg.sender?.full_name}</div>
                      )}
                      <div
                        className={cn(
                          "rounded-lg px-4 py-2",
                          msg.senderId === user?._id
                            ? "bg-blue-600 text-white"
                            : "bg-slate-800 text-gray-200"
                        )}
                      >
                        <p className="text-sm">{msg.content}</p>
                        <div className="text-xs mt-1 opacity-70">
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={scrollRef} />
              </div>
            </ScrollArea>

            {/* Input Area */}
            <div className="border-t border-white/10 p-4 space-y-3">
              <div className="flex gap-2">
                <Input
                  placeholder="Type a message..."
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && sendMessage()}
                  className="flex-1 bg-slate-800/50 border-white/10"
                />
                <Button
                  onClick={sendMessage}
                  disabled={!messageInput.trim()}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="border-white/10">
                  <Mic className="w-4 h-4 mr-2" />
                  Voice
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center h-full text-gray-400">
            <div className="text-center">
              <MessageSquare className="w-16 h-16 mx-auto mb-4 opacity-20" />
              <p>Select a conversation to start chatting</p>
            </div>
          </div>
        )}
      </div>

      {/* Create Group Dialog */}
      <Dialog open={isCreatingGroup} onOpenChange={setIsCreatingGroup}>
        <DialogContent className="glass-card border-white/20">
          <DialogHeader>
            <DialogTitle>Start a New Conversation</DialogTitle>
            <DialogDescription>
              Choose members to add to your group or start a direct message
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-500" />
              <Input
                placeholder="Search members..."
                className="pl-10 bg-slate-800/50 border-white/10"
              />
            </div>

            <ScrollArea className="h-64 border border-white/10 rounded-lg p-3 space-y-2">
              {availableUsers.map((u) => (
                <div
                  key={u._id}
                  className="flex items-center gap-3 p-2 hover:bg-slate-800/50 rounded cursor-pointer"
                  onClick={() =>
                    setSelectedUsers((prev) =>
                      prev.includes(u._id) ? prev.filter((id) => id !== u._id) : [...prev, u._id]
                    )
                  }
                >
                  <input
                    type="checkbox"
                    checked={selectedUsers.includes(u._id)}
                    readOnly
                    className="w-4 h-4 rounded"
                  />
                  <div className="flex-1">
                    <div className="font-medium text-sm">{u.full_name}</div>
                    <div className="text-xs text-gray-400">{u.email}</div>
                  </div>
                </div>
              ))}
            </ScrollArea>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setIsCreatingGroup(false)} className="flex-1">
                Cancel
              </Button>
              {selectedUsers.length === 1 ? (
                <Button
                  onClick={() => createDMChannel(selectedUsers[0])}
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                >
                  Start DM
                </Button>
              ) : (
                <Button
                  onClick={createGroupChannel}
                  disabled={selectedUsers.length < 2}
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                >
                  Create Group
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
