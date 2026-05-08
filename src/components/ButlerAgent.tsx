"use client";
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, X, Send, Bot, User } from 'lucide-react';
import { useStore } from '@/lib/store';

export default function ButlerAgent() {
  const { activeProfile, selectedScheme } = useStore();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant', content: string }[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-open and greet when a scheme is selected
  useEffect(() => {
    if (selectedScheme && !isOpen && messages.length === 0) {
      setIsOpen(true);
      setMessages([
        { 
          role: 'assistant', 
          content: `Hello ${activeProfile?.full_name || 'there'}! I'm your personal GovNavigator Butler. I see you're looking at the ${selectedScheme.name}. I'm here to help you navigate the application, answer questions about eligibility, or track your progress. How can I assist you today?` 
        }
      ]);
    }
  }, [selectedScheme, activeProfile]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Hide the butler entirely if no scheme is active, as requested: "only active till the scheme website is active and was visited from our page"
  if (!selectedScheme) return null;

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg,
          history: messages,
          context: {
            scheme: selectedScheme,
            profile: activeProfile
          }
        }),
      });

      if (!res.ok) throw new Error('Chat failed');
      const data = await res.json();
      
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply }]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'assistant', content: "I'm sorry, I'm having trouble connecting to my servers right now." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="glass-card mb-4 w-80 sm:w-96 flex flex-col shadow-2xl"
            style={{ height: '500px', maxHeight: '70vh' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-[var(--color-border)] bg-[var(--color-bg-secondary)]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[var(--color-border)] flex items-center justify-center text-[var(--color-bg-primary)]">
                  <Bot size={18} />
                </div>
                <div>
                  <h3 className="font-display font-bold text-[var(--color-text-primary)] leading-tight">Gov Butler</h3>
                  <p className="text-[10px] text-[var(--color-emerald)] font-bold tracking-wider uppercase">Online • Assisting</p>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] p-3 rounded-lg text-sm ${
                    msg.role === 'user' 
                      ? 'bg-[var(--color-border)] text-[var(--color-bg-primary)] rounded-tr-none' 
                      : 'bg-[var(--color-bg-secondary)] text-[var(--color-text-primary)] border border-[var(--color-border)] rounded-tl-none'
                  }`}>
                    {msg.content}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-[var(--color-bg-secondary)] border border-[var(--color-border)] p-3 rounded-lg rounded-tl-none flex gap-1">
                    <span className="w-2 h-2 rounded-full bg-[var(--color-text-muted)] animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 rounded-full bg-[var(--color-text-muted)] animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 rounded-full bg-[var(--color-text-muted)] animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-3 border-t border-[var(--color-border)] bg-[var(--color-bg-card)]">
              <form onSubmit={sendMessage} className="relative">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask your butler..."
                  className="input-glass pr-10 py-2 text-sm w-full"
                  disabled={isLoading}
                />
                <button 
                  type="submit" 
                  disabled={!input.trim() || isLoading}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--color-border)] hover:text-[var(--color-amber)] disabled:opacity-50 transition-colors"
                >
                  <Send size={18} />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Action Button */}
      {!isOpen && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsOpen(true)}
          className="w-14 h-14 rounded-full bg-[var(--color-border)] text-[var(--color-bg-primary)] shadow-lg flex items-center justify-center relative border-2 border-[var(--color-border-bright)] hover:bg-[var(--color-border-bright)] transition-colors"
        >
          <Bot size={24} />
          <span className="absolute top-0 right-0 w-3 h-3 bg-[var(--color-emerald)] border-2 border-[var(--color-bg-primary)] rounded-full"></span>
        </motion.button>
      )}
    </div>
  );
}
