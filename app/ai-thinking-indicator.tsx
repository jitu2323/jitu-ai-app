import Image from "next/image";

export default function AiThinkingIndicator({ label }: { label: string }) {
  return (
    <div className="ai-thinking-indicator" role="status" aria-live="polite">
      <Image className="ai-thinking-mark" src="/icon.svg" alt="" width={30} height={30} />
      <span>{label}</span>
      <span className="ai-thinking-dots" aria-hidden="true" />
    </div>
  );
}
