"use client";

export function Logo() {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="19" fill="#0f3d2e" stroke="#d4a62a" strokeWidth="2" />
      <path d="M20 8c5 7 8 11 8 15a8 8 0 0 1-16 0c0-4 3-8 8-15z" fill="#d4a62a" />
      <path d="M16 24h8" stroke="#0f3d2e" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
export const Field = ({ label, wide, children }) => <label className={wide ? "field wide" : "field"}><span>{label}</span>{children}</label>;
export const Badge = ({ status }) => <span className={"badge " + status}>{status}</span>;
export const Empty = ({ children }) => <p className="empty">{children}</p>;
export const Heading = ({ title, text }) => <div className="heading"><h2>{title}</h2>{text && <p>{text}</p>}</div>;

// Reads a form into a plain object and clears it only when the action succeeds.
export function Form({ onSubmit, children, className = "form" }) {
  return (
    <form className={className} onSubmit={async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const button = e.nativeEvent.submitter;
      if (button) button.disabled = true;
      const ok = await onSubmit(Object.fromEntries(new FormData(form)), form);
      if (button) button.disabled = false;
      if (ok) form.reset();
    }}>{children}</form>
  );
}
