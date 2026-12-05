import React from "react";
import shared from "./ArtShared.module.css";

const ART_PROMPT_CSS = `
  .art-progress-track { position: relative; overflow: hidden; }
  .art-progress-fill { height: 100%; border-radius: inherit; background: var(--bs-info); }
  .art-progress-fill--determinate { transition: width 0.2s linear; }
  .art-progress-fill--indeterminate { position: absolute; top: 0; left: 0; width: 40%; border-radius: inherit; animation: art-progress-indeterminate 1.1s ease-in-out infinite; }
  @keyframes art-progress-indeterminate { 0% { left: -40%; } 100% { left: 100%; } }
`;

if (typeof document !== "undefined") {
  const id = "art-prompt-styles";
  if (!document.getElementById(id)) { const el = document.createElement("style"); el.id = id; el.textContent = ART_PROMPT_CSS; document.head.appendChild(el); }
}

export type ArtPopup = "settings" | "promptSettings" | "modelOptions" | null;
export type ArtPanel = "lora" | "embeddings" | "savedPrompts" | null;

export function Divider() { return <span className={shared.divider} />; }

export function PromptDivider({ label }: { label: string }) {
  return <div className={shared.promptDivider}><span className={shared.promptDividerLabel}>{label}</span></div>;
}

export function ToolbarIconBtn({
  title, onClick, disabled, active, badge, children,
}: { title: string; onClick?: () => void; disabled?: boolean; active?: boolean; badge?: number; children: React.ReactNode; }) {
  const cls = disabled ? shared.toolbarBtnDisabled : active ? shared.toolbarBtnActive : shared.toolbarBtnInactive;
  return (
    <button type="button" title={title} onClick={onClick} disabled={disabled} className={cls}>
      {children}
      {badge !== undefined && <span className={shared.toolbarBtnBadge} />}
    </button>
  );
}
