'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Copy,
  Info,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import {
  CONTACT_CONFIG,
  type ContactCategoryId,
  type ContactSubmissionHandler,
  type ContactSubmissionPayload,
} from '@/config/site';
import { Button } from '@/components/ui/button';

interface FormErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
  honeypot?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateContactInput(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
  honeypot: string;
}): FormErrors {
  const errors: FormErrors = {};
  const trimmedName = input.name.trim();
  const trimmedEmail = input.email.trim();
  const trimmedSubject = input.subject.trim();
  const trimmedMessage = input.message.trim();

  if (input.honeypot.trim().length > 0) {
    errors.honeypot = 'Automated submission rejected.';
  }
  if (trimmedName.length < 2) {
    errors.name = 'Please enter your name (at least 2 characters).';
  } else if (trimmedName.length > CONTACT_CONFIG.maxNameLength) {
    errors.name = `Name must be ${CONTACT_CONFIG.maxNameLength} characters or fewer.`;
  }

  if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (trimmedSubject.length < 4) {
    errors.subject = 'Please enter a brief subject (at least 4 characters).';
  } else if (trimmedSubject.length > CONTACT_CONFIG.maxSubjectLength) {
    errors.subject = `Subject must be ${CONTACT_CONFIG.maxSubjectLength} characters or fewer.`;
  }

  if (trimmedMessage.length < CONTACT_CONFIG.minMessageLength) {
    errors.message = `Please include at least ${CONTACT_CONFIG.minMessageLength} characters so we can understand your inquiry.`;
  } else if (trimmedMessage.length > CONTACT_CONFIG.maxMessageLength) {
    errors.message = `Message must be ${CONTACT_CONFIG.maxMessageLength} characters or fewer.`;
  }

  return errors;
}

export function formatInquirySummary(payload: ContactSubmissionPayload): string {
  const categoryLabel =
    CONTACT_CONFIG.categories.find((c) => c.id === payload.category)?.label ?? payload.category;
  return [
    `Category: ${categoryLabel}`,
    `From: ${payload.name} <${payload.email}>`,
    `Subject: ${payload.subject}`,
    '',
    payload.message,
  ].join('\n');
}

export function buildMailtoHref(email: string, payload: ContactSubmissionPayload): string {
  const categoryLabel =
    CONTACT_CONFIG.categories.find((c) => c.id === payload.category)?.label ?? payload.category;
  const subject = encodeURIComponent(`[FLIPPER LAB - ${categoryLabel}] ${payload.subject}`);
  const body = encodeURIComponent(formatInquirySummary(payload));
  return `mailto:${email}?subject=${subject}&body=${body}`;
}

export function ContactFormView({
  publicEmail = CONTACT_CONFIG.publicEmail,
  onValidatedSubmit,
}: {
  publicEmail?: string | null;
  onValidatedSubmit?: ContactSubmissionHandler;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState<ContactCategoryId>('general-feedback');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [preparedPayload, setPreparedPayload] = useState<ContactSubmissionPayload | null>(null);
  const [copied, setCopied] = useState(false);

  const normalizedEmail = useMemo(
    () => (typeof publicEmail === 'string' && publicEmail.trim().length > 0 ? publicEmail.trim() : null),
    [publicEmail],
  );

  const selectedCategory =
    CONTACT_CONFIG.categories.find((item) => item.id === category) ?? CONTACT_CONFIG.categories[0];

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateContactInput({ name, email, subject, message, honeypot });
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      setPreparedPayload(null);
      return;
    }

    const payload: ContactSubmissionPayload = {
      name: name.trim(),
      email: email.trim(),
      category,
      subject: subject.trim(),
      message: message.trim(),
      submittedAtIso: new Date().toISOString(),
    };

    if (onValidatedSubmit) {
      await onValidatedSubmit(payload);
    }

    setPreparedPayload(payload);
    setCopied(false);
  };

  const handleCopySummary = async () => {
    if (!preparedPayload || typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(formatInquirySummary(preparedPayload));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const mailtoHref =
    preparedPayload && normalizedEmail ? buildMailtoHref(normalizedEmail, preparedPayload) : null;

  return (
    <div className="space-y-8">
      <form
        noValidate
        onSubmit={handleSubmit}
        className="rounded-lg border border-border bg-card p-6 sm:p-8 space-y-5"
      >
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-foreground">
            Prepare an Inquiry or Bug Report
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            FLIPPER LAB does not run a background contact API server. Submitting this form validates
            your message locally and prepares a clean inquiry summary for your email client or
            clipboard.
          </p>
        </div>

        {/* Honeypot anti-spam trap */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="contact-website-confirm">Leave this field empty</label>
          <input
            id="contact-website-confirm"
            name="website_confirm"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="contact-name" className="block text-xs font-medium text-foreground">
              Your Name
            </label>
            <input
              id="contact-name"
              type="text"
              required
              maxLength={CONTACT_CONFIG.maxNameLength}
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'contact-name-error' : undefined}
              placeholder="Ada Lovelace"
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
            {errors.name && (
              <p id="contact-name-error" role="alert" className="text-xs text-red-400">
                {errors.name}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="contact-email" className="block text-xs font-medium text-foreground">
              Reply Email Address
            </label>
            <input
              id="contact-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'contact-email-error' : undefined}
              placeholder="you@example.org"
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
            {errors.email && (
              <p id="contact-email-error" role="alert" className="text-xs text-red-400">
                {errors.email}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-category" className="block text-xs font-medium text-foreground">
            Inquiry Category
          </label>
          <select
            id="contact-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as ContactCategoryId)}
            aria-describedby="contact-category-hint"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
          >
            {CONTACT_CONFIG.categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          <p id="contact-category-hint" className="text-[11px] text-muted-foreground">
            {selectedCategory.description}
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-subject" className="block text-xs font-medium text-foreground">
            Subject
          </label>
          <input
            id="contact-subject"
            type="text"
            required
            maxLength={CONTACT_CONFIG.maxSubjectLength}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            aria-invalid={Boolean(errors.subject)}
            aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
            placeholder="Concise summary of your question or issue"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
          />
          {errors.subject && (
            <p id="contact-subject-error" role="alert" className="text-xs text-red-400">
              {errors.subject}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="contact-message" className="font-medium text-foreground">
              Message
            </label>
            <span className="font-mono text-[11px] text-muted-foreground">
              {message.trim().length} / {CONTACT_CONFIG.maxMessageLength}
            </span>
          </div>
          <textarea
            id="contact-message"
            required
            rows={5}
            maxLength={CONTACT_CONFIG.maxMessageLength}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? 'contact-message-error' : undefined}
            placeholder="Describe the device profile, laboratory route, or question..."
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
          />
          {errors.message && (
            <p id="contact-message-error" role="alert" className="text-xs text-red-400">
              {errors.message}
            </p>
          )}
        </div>

        {errors.honeypot && (
          <p role="alert" className="text-xs text-red-400">
            {errors.honeypot}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span>Validates locally in your browser. Zero tracking or third-party form scripts.</span>
          </div>
          <Button type="submit" size="sm">
            Prepare Inquiry
          </Button>
        </div>
      </form>

      {/* Honest Validated Output Panel */}
      {preparedPayload && (
        <section
          aria-live="polite"
          className="rounded-lg border border-emerald-500/35 bg-emerald-500/5 p-6 space-y-4"
        >
          <div className="flex items-center gap-2 font-mono text-xs text-emerald-300">
            <Info className="h-4 w-4 shrink-0" />
            <span>INQUIRY VALIDATED LOCALLY (NOT SENT AUTOMATICALLY)</span>
          </div>

          {normalizedEmail && mailtoHref ? (
            <p className="text-xs text-muted-foreground leading-relaxed">
              Your inquiry is formatted and ready. Click{' '}
              <strong className="text-foreground">Open in Email Client</strong> to draft an email
              to <code className="text-emerald-300">{normalizedEmail}</code>, or copy the formatted
              text below.
            </p>
          ) : (
            <p className="text-xs text-muted-foreground leading-relaxed">
              No public recipient email address is configured in this build (
              <code className="text-foreground">NEXT_PUBLIC_CONTACT_EMAIL</code> /{' '}
              <code className="text-foreground">CONTACT_CONFIG.publicEmail</code> is unset). Your
              validated inquiry summary is ready below to copy for manual sharing.
            </p>
          )}

          <pre className="rounded-md border border-border bg-background p-4 text-xs font-mono text-slate-200 overflow-x-auto whitespace-pre-wrap">
            {formatInquirySummary(preparedPayload)}
          </pre>

          <div className="flex flex-wrap items-center gap-3">
            {mailtoHref && (
              <Button asChild size="sm">
                <a href={mailtoHref}>
                  <Mail className="h-3.5 w-3.5" />
                  <span>Open in Email Client</span>
                </a>
              </Button>
            )}
            <Button type="button" size="sm" variant="secondary" onClick={handleCopySummary}>
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied Inquiry Text' : 'Copy Inquiry Text'}</span>
            </Button>
          </div>
        </section>
      )}

      {/* Diagnostics Hint for Bug Reports */}
      <div className="rounded-lg border border-border bg-card p-5 text-xs text-muted-foreground leading-relaxed">
        Reporting a simulator defect? Export a sanitized diagnostics bundle from{' '}
        <Link href="/diagnostics" className="text-emerald-400 hover:underline">
          Diagnostics Center
        </Link>{' '}
        (which strips personal file contents and paths by default) to include deterministic module
        context alongside your report.
      </div>
    </div>
  );
}
