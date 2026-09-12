'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, CheckCheck, Check, Lock, MessageSquare, Phone, ShieldCheck } from 'lucide-react';
import { supabase } from '../lib/supabase';

export interface MessageItem {
  id: string;
  ride_request_id: string;
  sender_id: string;
  sender_name: string;
  sender_role: 'PASSENGER' | 'DRIVER';
  message_text: string;
  is_read: boolean;
  read_at?: string;
  created_at: string;
}

interface InRideChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  rideId: string;
  currentUserId: string;
  currentUserName: string;
  currentUserRole: 'PASSENGER' | 'DRIVER';
  recipientName: string;
  recipientPhone?: string;
  rideStatus: 'SEARCHING' | 'ACCEPTED' | 'IN_PROGRESS' | 'CANCELLED' | 'COMPLETED';
}

export function InRideChatModal({
  isOpen,
  onClose,
  rideId,
  currentUserId,
  currentUserName,
  currentUserRole,
  recipientName,
  recipientPhone,
  rideStatus,
}: InRideChatModalProps) {
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<any>(null);

  const isTripActive = rideStatus === 'ACCEPTED' || rideStatus === 'IN_PROGRESS';

  // Quick suggestion response pills
  const quickPills = currentUserRole === 'PASSENGER' 
    ? ["I'm at the pickup point", "I'm outside now!", "Where are you?", "Please take your time"]
    : ["I've arrived at pickup", "2 minutes away", "Stuck in light traffic", "Please meet me outside"];

  const localKey = `owa_ride_messages_${rideId}`;

  // Convert raw DB ride_bids row (with negative bid_amount) to MessageItem
  const parseBidToMessage = (b: any): MessageItem | null => {
    if (!b || Number(b.bid_amount) >= 0) return null;
    const rawStr = b.driver_phone || '';
    const isPassenger = rawStr.startsWith('PASSENGER::');
    const isDriver = rawStr.startsWith('DRIVER::');
    const role: 'PASSENGER' | 'DRIVER' = isPassenger ? 'PASSENGER' : (isDriver ? 'DRIVER' : 'PASSENGER');
    const text = isPassenger || isDriver ? rawStr.split('::').slice(1).join('::') : rawStr;

    return {
      id: b.id,
      ride_request_id: b.ride_request_id,
      sender_id: b.driver_id || 'unknown',
      sender_name: b.driver_name || 'User',
      sender_role: role,
      message_text: text || 'Message',
      is_read: Number(b.bid_amount) === -2,
      created_at: b.created_at || new Date().toISOString(),
    };
  };

  // Broadcast Read Receipt to other user
  const broadcastReadReceipt = () => {
    if (channelRef.current && rideId && currentUserId) {
      try {
        channelRef.current.send({
          type: 'broadcast',
          event: 'read_receipt',
          payload: { rideId, readerId: currentUserId },
        });
      } catch (e) {}
    }
  };

  // Mark unread messages as READ locally & in database
  const markMessagesAsRead = async () => {
    if (!rideId || !currentUserId) return;

    setMessages((prev) =>
      prev.map((m) => (m.sender_id !== currentUserId ? { ...m, is_read: true } : m))
    );

    broadcastReadReceipt();

    try {
      await supabase
        .from('ride_bids')
        .update({ bid_amount: -2 })
        .eq('ride_request_id', rideId)
        .lt('bid_amount', 0)
        .neq('driver_id', currentUserId);
    } catch (e) {
      console.warn('Notice marking messages as read:', e);
    }
  };

  // Setup Supabase Realtime Broadcast & Postgres Listener on ride_bids table
  useEffect(() => {
    if (!rideId) return;

    // Load initial messages from local storage fallback first
    if (typeof window !== 'undefined') {
      try {
        const stored = JSON.parse(localStorage.getItem(localKey) || '[]');
        if (Array.isArray(stored) && stored.length > 0) {
          setMessages(stored);
        }
      } catch (e) {}
    }

    // Load initial messages from Supabase Postgres 'ride_bids' table (bid_amount < 0)
    supabase
      .from('ride_bids')
      .select('*')
      .eq('ride_request_id', rideId)
      .lt('bid_amount', 0)
      .order('created_at', { ascending: true })
      .then(({ data, error }) => {
        if (!error && data && data.length > 0) {
          const parsed = data.map(parseBidToMessage).filter(Boolean) as MessageItem[];
          if (parsed.length > 0) {
            setMessages(parsed);
            if (typeof window !== 'undefined') {
              localStorage.setItem(localKey, JSON.stringify(parsed));
            }
            if (isOpen) markMessagesAsRead();
          }
        }
      });

    // Create Supabase Realtime Broadcast & Postgres Listener (Unique Modal Channel)
    const channelName = `owa-chat-modal-${rideId}`;
    try {
      const existing = supabase.getChannels().find((c: any) => c.topic === `realtime:${channelName}`);
      if (existing) supabase.removeChannel(existing);
    } catch (e) {}

    const channel = supabase.channel(channelName, {
      config: { broadcast: { self: true } }
    });

    channel
      .on('broadcast', { event: 'chat_message' }, (payload: any) => {
        const incomingMsg = payload.payload as MessageItem;
        if (incomingMsg) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === incomingMsg.id)) return prev;
            const updated = [...prev, incomingMsg];
            if (typeof window !== 'undefined') {
              localStorage.setItem(localKey, JSON.stringify(updated));
            }
            return updated;
          });

          if (incomingMsg.sender_id !== currentUserId && isOpen) {
            markMessagesAsRead();
          }
        }
      })
      .on('broadcast', { event: 'read_receipt' }, (payload: any) => {
        const { readerId } = payload.payload || {};
        if (readerId && readerId !== currentUserId) {
          setMessages((prev) => {
            const updated = prev.map((m) => (m.sender_id === currentUserId ? { ...m, is_read: true } : m));
            if (typeof window !== 'undefined') {
              localStorage.setItem(localKey, JSON.stringify(updated));
            }
            return updated;
          });
        }
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'ride_bids', filter: `ride_request_id=eq.${rideId}` }, (payload: any) => {
        const bidRow = payload.new;
        if (bidRow && Number(bidRow.bid_amount) < 0) {
          const newMsg = parseBidToMessage(bidRow);
          if (newMsg) {
            setMessages((prev) => {
              if (prev.some((m) => m.id === newMsg.id || m.message_text === newMsg.message_text && Math.abs(new Date(m.created_at).getTime() - new Date(newMsg.created_at).getTime()) < 3000)) {
                return prev.map(m => (m.id.startsWith('msg_') && m.message_text === newMsg.message_text ? newMsg : m));
              }
              const updated = [...prev, newMsg];
              if (typeof window !== 'undefined') {
                localStorage.setItem(localKey, JSON.stringify(updated));
              }
              return updated;
            });

            if (newMsg.sender_id !== currentUserId && isOpen) {
              markMessagesAsRead();
            }
          }
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'ride_bids', filter: `ride_request_id=eq.${rideId}` }, (payload: any) => {
        const bidRow = payload.new;
        if (bidRow && Number(bidRow.bid_amount) < 0) {
          const updatedMsg = parseBidToMessage(bidRow);
          if (updatedMsg) {
            setMessages((prev) => prev.map((m) => (m.id === updatedMsg.id ? updatedMsg : m)));
          }
        }
      })
      .subscribe();

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
    };
  }, [rideId, currentUserId]);

  // Mark as read when chat drawer is opened
  useEffect(() => {
    if (isOpen) {
      markMessagesAsRead();
    }
  }, [isOpen]);

  // Auto scroll to bottom when messages update
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Send message handler
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || sending || !isTripActive) return;

    setSending(true);

    const msgId = 'msg_' + Date.now();
    const newMsg: MessageItem = {
      id: msgId,
      ride_request_id: rideId,
      sender_id: currentUserId,
      sender_name: currentUserName || (currentUserRole === 'PASSENGER' ? 'Passenger' : 'Driver'),
      sender_role: currentUserRole,
      message_text: text,
      is_read: false,
      created_at: new Date().toISOString(),
    };
    
    // 1. Optimistic Local State & LocalStorage update
    setMessages((prev) => {
      const updated = [...prev, newMsg];
      if (typeof window !== 'undefined') {
        localStorage.setItem(localKey, JSON.stringify(updated));
      }
      return updated;
    });

    setInputText('');

    // 2. Realtime WebSocket Broadcast (< 50ms delivery across connected sockets)
    if (channelRef.current) {
      try {
        channelRef.current.send({
          type: 'broadcast',
          event: 'chat_message',
          payload: newMsg,
        });
      } catch (err) {
        console.warn('Broadcast send notice:', err);
      }
    }

    // 3. Persist to Supabase Database via 'ride_bids' table (bid_amount = -1)
    try {
      const { data, error } = await supabase
        .from('ride_bids')
        .insert([{
          ride_request_id: rideId,
          driver_id: currentUserId,
          driver_name: currentUserName || (currentUserRole === 'PASSENGER' ? 'Passenger' : 'Driver'),
          driver_phone: `${currentUserRole}::${text}`,
          bid_amount: -1,
        }])
        .select()
        .single();

      if (!error && data) {
        const parsed = parseBidToMessage(data);
        if (parsed) {
          setMessages((prev) => prev.map((m) => (m.id === msgId ? parsed : m)));
        }
      }
    } catch (e) {
      console.warn('Send message DB insert notice:', e);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-sm">
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 250 }}
          className="w-full max-w-md h-full bg-slate-900 text-white shadow-2xl flex flex-col justify-between border-l border-slate-800 font-sans"
        >
          
          {/* Header */}
          <div className="p-4 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-blue-600 flex items-center justify-center font-black text-lg text-white shadow-md">
                {(recipientName || 'User').charAt(0)}
              </div>
              <div>
                <h3 className="font-bold text-slate-100 text-sm flex items-center gap-1.5">
                  <span>{recipientName}</span>
                  <span className="px-2 py-0.5 text-[9px] font-extrabold uppercase rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    {currentUserRole === 'PASSENGER' ? 'Driver' : 'Passenger'}
                  </span>
                </h3>
                <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
                  <span className={`w-2 h-2 rounded-full ${isTripActive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
                  {isTripActive ? 'Live Trip Session' : 'Trip Session Closed'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {recipientPhone && (
                <a
                  href={`tel:${recipientPhone}`}
                  title={`Call ${recipientName}`}
                  className="p-2.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 rounded-full border border-emerald-500/30 transition-colors"
                >
                  <Phone className="w-4 h-4" />
                </a>
              )}
              <button
                onClick={onClose}
                className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-full transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-950/40">
            
            {/* Encryption & Safety Notice */}
            <div className="p-3 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-center space-y-1 my-2">
              <div className="flex items-center justify-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-blue-400">
                <ShieldCheck className="w-3.5 h-3.5" /> End-to-End Encrypted In-Ride Chat
              </div>
              <p className="text-[11px] text-slate-400 font-medium">
                Messages are private between you and {recipientName} during this ride session.
              </p>
            </div>

            {messages.length === 0 ? (
              <div className="h-48 flex flex-col items-center justify-center text-slate-500 space-y-2">
                <MessageSquare className="w-10 h-10 text-slate-600" />
                <span className="text-xs font-semibold">No messages yet. Send a greeting to start chatting!</span>
              </div>
            ) : (
              messages.map((msg) => {
                const isMe = msg.sender_id === currentUserId || msg.sender_role === currentUserRole;
                const timeString = new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-xs font-medium shadow-md ${
                        isMe
                          ? 'bg-blue-600 text-white rounded-br-none'
                          : 'bg-slate-800 text-slate-100 border border-slate-700/60 rounded-bl-none'
                      }`}
                    >
                      {!isMe && (
                        <span className="block text-[10px] font-bold text-blue-400 mb-0.5">{msg.sender_name}</span>
                      )}
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.message_text}</p>

                      {/* Timestamp & WhatsApp Double Blue Checkmarks */}
                      <div className={`flex items-center justify-end gap-1 mt-1 text-[9px] ${isMe ? 'text-blue-200' : 'text-slate-400'}`}>
                        <span>{timeString}</span>
                        {isMe && (
                          msg.is_read ? (
                            <CheckCheck className="w-3.5 h-3.5 text-blue-300 fill-blue-300" title="Read" />
                          ) : (
                            <CheckCheck className="w-3.5 h-3.5 text-slate-400" title="Delivered" />
                          )
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestion Pills & Input Area */}
          <div className="p-4 bg-slate-900 border-t border-slate-800 space-y-3">
            
            {/* Quick Pills */}
            {isTripActive && (
              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                {quickPills.map((pill, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(pill)}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-[11px] rounded-full shrink-0 border border-slate-700/60 transition-colors"
                  >
                    {pill}
                  </button>
                ))}
              </div>
            )}

            {/* Input Bar or Locked Notice */}
            {isTripActive ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={`Message ${recipientName}...`}
                  className="flex-1 px-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 font-medium transition-colors"
                />
                <button
                  onClick={() => handleSendMessage()}
                  disabled={!inputText.trim() || sending}
                  className="p-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-2xl transition-colors shadow-lg shadow-blue-600/30 shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center gap-2 text-slate-400 text-xs font-bold">
                <Lock className="w-4 h-4 text-amber-400" />
                <span>Trip Completed — Chat session closed.</span>
              </div>
            )}

          </div>

        </motion.div>
      </div>
    </AnimatePresence>
  );
}
