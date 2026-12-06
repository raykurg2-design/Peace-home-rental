"use client";

import { useEffect, useState } from "react";

type Message = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  body: string;
  status: string;
  emailNotified: boolean;
  createdAt: string;
  listingSlug: string | null;
};

export default function OwnerInboxPage() {
  const [messages, setMessages] = useState<Message[]>([]);

  async function load() {
    const res = await fetch("/api/owner/contacts", { credentials: "same-origin" });
    if (!res.ok) return;
    const data = (await res.json()) as { messages: Message[] };
    setMessages(data.messages);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function mark(id: string, status: string) {
    await fetch("/api/owner/contacts", {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    await load();
  }

  return (
    <div>
      <h1 className="font-display text-4xl">Inbox</h1>
      <p className="mt-2 text-sm text-ink-muted">Messages from the contact form. Reply by email. Do not call.</p>
      <div className="mt-8 space-y-4">
        {messages.map((message) => (
          <article key={message.id} className="rounded-xl bg-surface p-5 outline outline-1 outline-line">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl">{message.subject}</h2>
                <p className="text-sm text-ink-muted">
                  {message.name} · {new Date(message.createdAt).toLocaleString()} · {message.status}
                  {message.emailNotified ? " · email notice sent" : " · stored only"}
                </p>
              </div>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm">{message.body}</p>
            <div className="mt-3 flex flex-wrap gap-4 text-sm">
              <a className="text-forest" href={`mailto:${message.email}`}>{message.email}</a>
              {message.phone ? <a className="text-forest" href={`sms:${message.phone}`}>Text {message.phone}</a> : null}
            </div>
            <div className="mt-3 flex gap-2">
              {["new", "read", "archived"].map((status) => (
                <button key={status} type="button" onClick={() => mark(message.id, status)} className="rounded-full px-3 py-1 text-xs capitalize outline outline-1 outline-line">
                  {status}
                </button>
              ))}
            </div>
          </article>
        ))}
        {messages.length === 0 ? <p className="text-sm text-ink-muted">No contact messages yet.</p> : null}
      </div>
    </div>
  );
}
