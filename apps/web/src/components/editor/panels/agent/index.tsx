"use client";

import { AgentView } from "../assets/views/agent/agent-view";

export function AgentPanel({ onCollapse }: { onCollapse?: () => void }) {
	return (
		<div
			className="panel bg-background flex h-full flex-col overflow-hidden rounded-sm border select-text relative"
			data-keybinding-free
		>
			<button
				type="button"
				className="absolute top-2 right-2 z-10 size-6 flex items-center justify-center rounded-sm bg-accent hover:bg-accent/80 text-muted-foreground hover:text-foreground transition-colors"
				onClick={onCollapse}
				aria-label="Collapse agent panel"
				onKeyDown={(event) => {
					if (event.key === "Enter" || event.key === " ") {
						onCollapse?.();
					}
				}}
			>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					strokeLinejoin="round"
					aria-hidden="true"
				>
					<title>Collapse</title>
					<path d="m9 18 6-6-6-6" />
				</svg>
			</button>
			<AgentView />
		</div>
	);
}
