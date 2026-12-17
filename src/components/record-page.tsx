"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { LogoMark } from "@/components/logo-mark";
import type { Domain, ResultCard } from "@/data/prompts";

const notes: Record<Domain, string[]> = {
  "Software Engineer": [
    "Agrees the scope before the first milestone.",
    "Builds in the shared project workspace.",
    "Hands over the work with a short written summary.",
  ],
  "Data Analyst": [
    "Starts from the question the numbers need to answer.",
    "Builds a dashboard or model the team can reuse.",
    "Writes up what the data shows and what it does not.",
  ],
  "Cyber Security Specialist": [
    "Reviews the system against the stated risk.",
    "Lists findings in plain language, with severity.",
    "Leaves a short set of fixes the team can act on.",
  ],
};

export function RecordPage({
  kind,
  card,
}: {
  kind: "profile" | "job";
  card: ResultCard;
}) {
  const [client, brief] = card.detail.split(" · ");
  const isJob = kind === "job";
  const [sent, setSent] = useState(false);
  const [messaging, setMessaging] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<string[]>([]);
  const recipient = isJob ? client : card.title;

  return (
    <div className="flex min-h-full flex-1 flex-col bg-white text-sortitt-ink">
      <header className="bg-sortitt-dark">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark />
            <span className="text-lg font-semibold tracking-tight text-white">
              Manageaze
            </span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12 sm:px-8">
        <p className="text-sm font-medium text-sortitt-orange">
          {isJob ? "Job description" : "Freelancer profile"}
        </p>
        <div className="mt-4 flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[rgba(255,92,53,0.12)] text-base font-semibold text-sortitt-orange">
            {card.mark}
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {card.title}
            </h1>
            <p className="mt-2 text-base font-medium text-sortitt-orange">
              {card.domain}
            </p>
            {isJob ? (
              <p className="mt-1 text-sm text-sortitt-muted">{client}</p>
            ) : null}
          </div>
        </div>

        <dl className="mt-8 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-sortitt-border bg-sortitt-soft px-4 py-4">
            <dt className="text-xs font-medium uppercase tracking-[0.14em] text-sortitt-muted">
              Price
            </dt>
            <dd className="mt-2 text-lg font-semibold">{card.price}</dd>
          </div>
          <div className="rounded-2xl border border-sortitt-border bg-sortitt-soft px-4 py-4">
            <dt className="text-xs font-medium uppercase tracking-[0.14em] text-sortitt-muted">
              Time
            </dt>
            <dd className="mt-2 text-lg font-semibold">{card.time}</dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {sent ? (
            <p className="text-sm font-medium text-sortitt-ink">
              {isJob
                ? `Application sent for ${card.title}.`
                : `Hire request sent to ${card.title}.`}
            </p>
          ) : (
            <button
              type="button"
              onClick={() => setSent(true)}
              className="inline-flex h-11 items-center rounded-full bg-sortitt-orange px-6 text-sm font-semibold text-white"
            >
              {isJob ? "Apply" : "Hire"}
            </button>
          )}
          <button
            type="button"
            onClick={() => setMessaging(true)}
            className="inline-flex h-11 items-center rounded-full border border-sortitt-orange px-6 text-sm font-semibold text-sortitt-orange"
          >
            Message
          </button>
        </div>

        {messaging ? (
          <section className="mt-6 rounded-2xl border border-sortitt-border p-4">
            <h2 className="text-lg font-semibold">Message {recipient}</h2>
            <div className="mt-4 flex flex-col gap-3">
              <p className="max-w-md rounded-2xl rounded-tl-md bg-sortitt-soft px-4 py-3 text-sm leading-6">
                {isJob
                  ? `Thanks for looking at ${card.title}. Send a note and ${recipient} will reply here.`
                  : `Hi, this is ${card.title}. Send a note and I will reply here.`}
              </p>
              {messages.map((message, index) => (
                <p
                  key={`${index}-${message}`}
                  className="max-w-md self-end rounded-2xl rounded-tr-md bg-sortitt-dark px-4 py-3 text-sm leading-6 text-white"
                >
                  {message}
                </p>
              ))}
            </div>
            <form
              className="mt-4 flex items-center gap-2"
              onSubmit={(event: FormEvent) => {
                event.preventDefault();
                const text = draft.trim();
                if (!text) return;
                setMessages((current) => [...current, text]);
                setDraft("");
              }}
            >
              <label htmlFor="message-draft" className="sr-only">
                Write a message
              </label>
              <input
                id="message-draft"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={`Message ${recipient}`}
                className="h-11 min-w-0 flex-1 rounded-full border border-sortitt-border bg-sortitt-soft px-4 text-sm outline-none focus:border-sortitt-orange"
              />
              <button
                type="submit"
                className="inline-flex h-11 items-center rounded-full bg-sortitt-orange px-5 text-sm font-semibold text-white"
              >
                Send
              </button>
            </form>
          </section>
        ) : null}

        <section className="mt-8">
          <h2 className="text-lg font-semibold">Skills</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {card.skills.map((skill) => (
              <li
                key={skill}
                className="rounded-full border border-[rgba(255,92,53,0.35)] bg-white px-3 py-1.5 text-sm font-medium text-sortitt-ink"
              >
                {skill}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">
            {isJob ? "About this role" : "About"}
          </h2>
          <p className="mt-3 text-base leading-7 text-sortitt-muted">
            {isJob
              ? `${card.title} is an open ${card.domain} role with ${client}. ${brief}`
              : `${card.title} is a verified ${card.domain} on Manageaze. ${card.detail}`}
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">
            {isJob ? "The work" : "How they work"}
          </h2>
          <ul className="mt-3 flex flex-col gap-2">
            {notes[card.domain].map((note) => (
              <li
                key={note}
                className="rounded-2xl border border-sortitt-border bg-sortitt-soft px-4 py-3 text-sm leading-6 text-sortitt-ink"
              >
                {note}
              </li>
            ))}
          </ul>
        </section>

        <Link
          href="/"
          className="mt-10 inline-flex text-sm font-medium text-sortitt-orange"
        >
          Back to matches
        </Link>
      </main>
    </div>
  );
}
