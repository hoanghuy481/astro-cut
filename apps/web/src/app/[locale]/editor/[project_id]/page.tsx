"use client";

import { useParams } from "next/navigation";
import { lazy, Suspense, useCallback } from "react";
import {
	ResizablePanelGroup,
	ResizablePanel,
	ResizableHandle,
} from "@/components/ui/resizable";
import { AssetsPanel } from "@/components/editor/panels/assets";
import { AgentPanel } from "@/components/editor/panels/agent";
import { PropertiesPanel } from "@/components/editor/panels/properties";
import { Timeline } from "@/components/editor/panels/timeline";
import { PreviewPanel } from "@/components/editor/panels/preview";
import { EditorHeader } from "@/components/editor/editor-header";
import { EditorProvider } from "@/components/providers/editor-provider";
// import { Onboarding } from "@/components/editor/onboarding";
import { MigrationDialog } from "@/components/editor/dialogs/migration-dialog";
import { usePanelStore } from "@/stores/panel-store";
import { useAgentStore } from "@/stores/agent-store";
import { useIsMobile } from "@/hooks/use-mobile";

const MobileEditorLayout = lazy(() =>
	import("@/components/editor/mobile/mobile-editor-layout").then((m) => ({
		default: m.MobileEditorLayout,
	})),
);

export default function Editor() {
	const params = useParams();
	const projectId = params.project_id as string;

	return (
		<EditorProvider projectId={projectId}>
			<EditorShell />
		</EditorProvider>
	);
}

function EditorShell() {
	const isMobile = useIsMobile();

	return (
		<div className="bg-background flex h-screen w-screen flex-col overflow-hidden">
			{isMobile ? (
				<Suspense
					fallback={
						<div className="flex h-screen items-center justify-center">
							Loading...
						</div>
					}
				>
					<MobileEditorLayout />
				</Suspense>
			) : (
				<>
					<EditorHeader />
					<div className="min-h-0 min-w-0 flex-1 px-3 pb-3">
						<EditorLayout />
					</div>
				</>
			)}
			{/* <Onboarding /> */}
			<MigrationDialog />
		</div>
	);
}

function EditorLayout() {
	const { panels, setPanel } = usePanelStore();
	const isAgentOpen = useAgentStore((s) => s.isOpen);
	const togglePanel = useAgentStore((s) => s.togglePanel);

	const handleToggleAgent = useCallback(() => {
		togglePanel();
	}, [togglePanel]);

	return (
		<div className="relative size-full">
			<ResizablePanelGroup
				direction="horizontal"
				className="size-full gap-[0.19rem]"
				onLayout={(sizes) => {
					if (isAgentOpen && sizes[1] != null) {
						setPanel("agent", sizes[1]);
					}
				}}
			>
				<ResizablePanel
					defaultSize={isAgentOpen ? 100 - panels.agent : 100}
					minSize={50}
					className="min-w-0"
				>
					<ResizablePanelGroup
						direction="vertical"
						className="size-full gap-[0.18rem]"
						onLayout={(sizes) => {
							setPanel("mainContent", sizes[0] ?? panels.mainContent);
							setPanel("timeline", sizes[1] ?? panels.timeline);
						}}
					>
						<ResizablePanel
							defaultSize={panels.mainContent}
							minSize={30}
							maxSize={85}
							className="min-h-0"
						>
							<ResizablePanelGroup
								direction="horizontal"
								className="size-full gap-[0.19rem]"
								onLayout={(sizes) => {
									setPanel("tools", sizes[0] ?? panels.tools);
									setPanel("preview", sizes[1] ?? panels.preview);
									setPanel("properties", sizes[2] ?? panels.properties);
								}}
							>
								<ResizablePanel
									defaultSize={panels.tools}
									minSize={15}
									maxSize={40}
									className="min-w-0"
								>
									<AssetsPanel />
								</ResizablePanel>

								<ResizableHandle withHandle />

								<ResizablePanel
									defaultSize={panels.preview}
									minSize={30}
									className="min-h-0 min-w-0 flex-1"
								>
									<PreviewPanel />
								</ResizablePanel>

								<ResizableHandle withHandle />

								<ResizablePanel
									defaultSize={panels.properties}
									minSize={15}
									maxSize={40}
									className="min-w-0"
								>
									<PropertiesPanel />
								</ResizablePanel>
							</ResizablePanelGroup>
						</ResizablePanel>

						<ResizableHandle withHandle />

						<ResizablePanel
							defaultSize={panels.timeline}
							minSize={15}
							maxSize={70}
							className="min-h-0"
						>
							<Timeline />
						</ResizablePanel>
					</ResizablePanelGroup>
				</ResizablePanel>

				{isAgentOpen && (
					<>
						<ResizableHandle withHandle />
						<ResizablePanel
							defaultSize={panels.agent}
							minSize={15}
							maxSize={35}
							className="min-w-0"
						>
							<AgentPanel onCollapse={handleToggleAgent} />
						</ResizablePanel>
					</>
				)}
			</ResizablePanelGroup>

			{!isAgentOpen && (
				<button
					type="button"
					className="absolute right-1 top-2 z-10 size-7 flex items-center justify-center rounded-sm border bg-background hover:bg-accent text-muted-foreground hover:text-foreground transition-colors shadow-sm"
					onClick={handleToggleAgent}
					aria-label="Expand agent panel"
					onKeyDown={(event) => {
						if (event.key === "Enter" || event.key === " ") {
							handleToggleAgent();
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
						<title>Expand</title>
						<path d="m15 18-6-6 6-6" />
					</svg>
				</button>
			)}
		</div>
	);
}
