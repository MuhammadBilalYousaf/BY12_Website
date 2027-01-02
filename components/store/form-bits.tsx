"use client"

import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react"

type Common = { label: string; hint?: ReactNode; error?: string; optional?: boolean; wrap?: string }

function Shell({ id, label, hint, error, optional, wrap, children }: Common & { id: string; children: ReactNode }) {
  return (
    <div className={wrap}>
      <label htmlFor={id} className="label">{label}{optional && <span className="font-normal text-quiet"> (optional)</span>}</label>
      {children}
      {error ? <p id={`${id}-note`} className="error" role="alert">{error}</p> : hint && <p id={`${id}-note`} className="hint">{hint}</p>}
    </div>
  )
}

export function Field({ label, hint, error, optional, wrap, ...input }: Common & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId(); const id = input.id || auto
  return <Shell {...{ id, label, hint, error, optional, wrap }}><input {...input} id={id} className="field" aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-note` : undefined} /></Shell>
}

export function Area({ label, hint, error, optional, wrap, ...input }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const auto = useId(); const id = input.id || auto
  return <Shell {...{ id, label, hint, error, optional, wrap }}><textarea rows={4} {...input} id={id} className="field" aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-note` : undefined} /></Shell>
}

export function Choice({ label, hint, error, optional, wrap, children, ...input }: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  const auto = useId(); const id = input.id || auto
  return <Shell {...{ id, label, hint, error, optional, wrap }}><select {...input} id={id} className="field" aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-note` : undefined}>{children}</select></Shell>
}

export function Problem({ children }: { children?: ReactNode }) {
  return children ? <p role="alert" className="border-l-4 border-destructive bg-[#fbeeec] p-4">{children}</p> : null
}
