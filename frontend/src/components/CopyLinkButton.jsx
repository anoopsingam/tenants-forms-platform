import React, { useId, useEffect } from 'react';
import { Link2, Check, AlertCircle } from 'lucide-react';

export function getFormShareUrl(shareToken) {
  if (!shareToken) return '';
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/forms/${shareToken}`;
}

const timers = new WeakMap();
let lastMessage = '';
let listenerRegistered = false;

function legacyCopy(text) {
  const previousFocus = document.activeElement;
  const field = Object.assign(document.createElement('textarea'), { value: text });
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
    previousFocus?.focus?.({ preventScroll: true });
  }
}

function report(button, ok) {
  const tip = button.nextElementSibling;
  if (!tip) return;
  clearTimeout(timers.get(button));
  button.removeAttribute('data-copied');
  button.removeAttribute('data-failed');

  let message = ok ? 'Copied link' : 'Copy failed';
  if (message === lastMessage) message += '\u00A0';
  lastMessage = message;

  tip.textContent = '';
  void button.offsetWidth;
  button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
  requestAnimationFrame(() => {
    tip.textContent = message;
  });

  timers.set(
    button,
    setTimeout(() => {
      button.removeAttribute('data-copied');
      button.removeAttribute('data-failed');
      tip.textContent = '';
    }, 2000)
  );
}

async function copyTarget(button, target) {
  const text = target.matches('input, textarea') ? target.value : target.innerText.trim();
  if (!text) return;
  try {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      if (!legacyCopy(text)) throw new Error('Copy failed');
    }
    report(button, true);
  } catch {
    report(button, false);
  }
}

function ensureCopyCommandListener() {
  if (typeof window === 'undefined' || listenerRegistered) return;
  listenerRegistered = true;

  if ('CommandEvent' in window) {
    document.addEventListener(
      'command',
      (event) => {
        if (event.command && event.command.startsWith('--copy')) {
          copyTarget(event.source, event.target);
        }
      },
      true
    );
  } else {
    document.addEventListener('click', (event) => {
      if (event.defaultPrevented) return;
      const button = event.target.closest?.('button[command^="--copy"]');
      if (!button) return;
      const targetId = button.getAttribute('commandfor');
      const target = targetId ? document.getElementById(targetId) : null;
      if (target) copyTarget(button, target);
    });
  }
}

export default function CopyLinkButton({ url, formTitle, className = '' }) {
  const inputId = useId();

  useEffect(() => {
    ensureCopyCommandListener();
  }, []);

  if (!url) return null;

  return (
    <span className="relative inline-flex items-center">
      <input id={inputId} type="hidden" value={url} readOnly />
      <button
        type="button"
        {...{ command: '--copy', commandfor: inputId }}
        className={`group peer inline-flex items-center gap-1.5 min-w-6 min-h-6 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-700 text-slate-700 text-xs font-medium transition data-[copied]:border-emerald-300 data-[copied]:bg-emerald-50 data-[copied]:text-emerald-700 data-[failed]:border-red-300 data-[failed]:bg-red-50 data-[failed]:text-red-700 ${className}`}
      >
        <span className="inline-flex items-center" aria-hidden="true">
          <Link2 className="w-3.5 h-3.5 block group-data-[copied]:hidden group-data-[failed]:hidden" />
          <Check className="w-3.5 h-3.5 hidden group-data-[copied]:block text-emerald-600" />
          <AlertCircle className="w-3.5 h-3.5 hidden group-data-[failed]:block text-red-600" />
        </span>
        <span>Copy Link</span>
        {formTitle && <span className="sr-only"> for {formTitle}</span>}
      </button>
      <span
        role="status"
        className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] font-medium text-white shadow-sm opacity-0 transition-opacity duration-150 motion-reduce:transition-opacity peer-data-[copied]:opacity-100 peer-data-[failed]:opacity-100 peer-data-[failed]:bg-red-700 z-20"
      />
    </span>
  );
}
