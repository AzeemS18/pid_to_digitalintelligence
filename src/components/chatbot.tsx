'use client';

import { useState, useEffect, useRef, useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Send, Loader2, Sparkles, User, AlertCircle } from 'lucide-react';
import { handleTroubleshoot, TroubleshootFormState } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';

interface Message {
  id: number;
  type: 'user' | 'bot' | 'error';
  text: string;
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="icon" disabled={pending}>
      {pending ? <Loader2 className="animate-spin" /> : <Send />}
    </Button>
  );
}

export default function Chatbot({ dexpiData }: { dexpiData: string }) {
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, type: 'bot', text: "Hello! I'm your maintenance and troubleshooting assistant. How can I help you with this P&ID today?" }
  ]);
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState('en');
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setLanguage(window.navigator.language || 'en');
    }
  }, []);

  const initialState: TroubleshootFormState = {};
  const [state, formAction] = useActionState(handleTroubleshoot, initialState);
  const { toast } = useToast();

  useEffect(() => {
    if (state?.question) {
      const newUserMessage: Message = { id: Date.now(), type: 'user', text: state.question };
      setMessages(prev => [...prev, newUserMessage]);
    }
    if (state?.answer) {
      const newBotMessage: Message = { id: Date.now() + 1, type: 'bot', text: state.answer };
      setMessages(prev => [...prev, newBotMessage]);
    }
    if (state?.error) {
        const newErrorMessage: Message = { id: Date.now() + 1, type: 'error', text: state.error };
        setMessages(prev => [...prev, newErrorMessage]);
        toast({
          variant: 'destructive',
          title: 'Chatbot Error',
          description: state.error,
        });
    }
  }, [state, toast]);

  useEffect(() => {
    if (scrollAreaRef.current) {
        scrollAreaRef.current.scrollTo({
            top: scrollAreaRef.current.scrollHeight,
            behavior: 'smooth',
        });
    }
  }, [messages]);

  const handleFormSubmit = (formData: FormData) => {
    setInput('');
    formAction(formData);
  };

  return (
    <div className="flex flex-col h-[500px] w-full bg-muted/50 rounded-lg border">
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        <div className="space-y-4">
          {messages.map((message) => (
            <div key={message.id} className={`flex items-start gap-3 ${message.type === 'user' ? 'justify-end' : ''}`}>
              {message.type !== 'user' && (
                <div className="flex-shrink-0 size-8 rounded-full bg-primary/10 flex items-center justify-center">
                    {message.type === 'bot' && <Sparkles className="size-5 text-primary" />}
                    {message.type === 'error' && <AlertCircle className="size-5 text-destructive" />}
                </div>
              )}
              <div
                className={`max-w-xs md:max-w-md lg:max-w-lg px-4 py-2 rounded-lg ${
                  message.type === 'bot'
                    ? 'bg-background'
                    : message.type === 'error' ? 'bg-destructive/10 text-destructive' : 'bg-primary text-primary-foreground'
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{message.text}</p>
              </div>
              {message.type === 'user' && (
                <div className="flex-shrink-0 size-8 rounded-full bg-foreground/10 flex items-center justify-center">
                  <User className="size-5 text-foreground" />
                </div>
              )}
            </div>
          ))}
        </div>
      </ScrollArea>
      <div className="p-4 border-t">
        <form action={handleFormSubmit} className="flex items-center gap-2">
          <Input
            name="question"
            placeholder="Ask about maintenance or troubleshooting..."
            className="flex-1"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            required
          />
          <input type="hidden" name="dexpiData" value={dexpiData} />
          <input type="hidden" name="language" value={language} />
          <SubmitButton />
        </form>
      </div>
    </div>
  );
}
