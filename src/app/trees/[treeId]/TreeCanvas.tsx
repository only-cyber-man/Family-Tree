"use client";

import { useEffect, useRef, useState } from "react";
import { Node, Relationship } from "@/lib";
import { isDeceased, yearsText } from "@/lib/people";
import { edgeLabel, edgeStyle, GROUPS, GROUP_ORDER } from "@/lib/relationshipStyle";
import { edgePath, Layout, lifeEdgePath, YEAR_PX } from "@/lib/treeLayout";
import { AccountIcon } from "@/components/Icons";
import { PersonAvatar } from "./PersonAvatar";
import { useT } from "@/i18n/client";
import s from "./treeView.module.css";

export interface View {
	tx: number;
	ty: number;
	scale: number;
}

/** Far enough out for any tree to fit; only there so that the scale never reaches zero. */
export const MIN_SCALE = 0.005;
export const MAX_SCALE = 2.5;

export const clampScale = (scale: number) =>
	Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));

/** Zoom by `factor` keeping the point (px, py) of the viewport fixed. */
export const zoomAt = (view: View, factor: number, px: number, py: number): View => {
	const scale = clampScale(view.scale * factor);
	const ratio = scale / view.scale;
	return { scale, tx: px - (px - view.tx) * ratio, ty: py - (py - view.ty) * ratio };
};

interface TreeCanvasProps {
	layout: Layout;
	/** The ages view: bars as long as the lives. */
	lives: boolean;
	nodes: Node[];
	relationships: Relationship[];
	selectedNodeId: string | null;
	selectedEdgeId: string | null;
	onSelectNode: (id: string) => void;
	onSelectEdge: (id: string) => void;
	onClear: () => void;
	view: View;
	setView: (update: (view: View) => View) => void;
	viewportRef: React.RefObject<HTMLDivElement>;
	/** A card got keyboard focus; the view should bring it on screen. */
	onFocusNode: (id: string) => void;
	/** The signed-in account; the person linked to it is marked "you". */
	currentUserId: string;
}

const DRAG_THRESHOLD = 4;
/** Where names stop in the ages view while their bar scrolls on: just under the toolbar, in screen pixels. */
const NAMES_TOP = 64;
/** Size of names in the ages view (.lifeText). */
const NAME_PX = 12.5;
/** Below this size on screen a name turns to run along its bar, which leaves room for a larger one. */
const TOO_SMALL_PX = 8.5;
const FAR_NAME_PX = 13;
/** Width of an average letter, in font sizes. */
const LETTER = 0.58;

/** Seen from afar: the size of a name that runs along its bar, and where it starts. Null while names stand across. */
const farName = (node: Node, box: { w: number; h: number }, scale: number, top: number) => {
	if (NAME_PX * scale >= TOO_SMALL_PX) {
		return null;
	}
	const wanted = Math.min(box.w * 0.72, FAR_NAME_PX / scale);
	const length = node.name.length * LETTER;
	if (length * wanted > box.h * 0.95 && !node.deathDate) {
		// Nothing stands under a bar that reaches today, so a child's name can run on below it.
		return { size: wanted, top: box.h + wanted * 0.35 };
	}
	const size = Math.min(wanted, (box.h * 0.95) / length);
	return { size, top: Math.max(0, Math.min(top, box.h - length * size)) };
};

/** Years between labels at the edge, so that they never touch. */
const axisStep = (scale: number) => [10, 20, 50, 100, 200, 500].find((years) => years * YEAR_PX * scale >= 24) ?? 1000;

export const TreeCanvas = ({
	layout,
	lives,
	nodes,
	relationships,
	selectedNodeId,
	selectedEdgeId,
	onSelectNode,
	onSelectEdge,
	onClear,
	view,
	setView,
	viewportRef,
	onFocusNode,
	currentUserId,
}: TreeCanvasProps) => {
	const t = useT();
	const pathOf = lives ? lifeEdgePath : edgePath;
	const namesTop = (NAMES_TOP - view.ty) / view.scale;
	const genderOf = new Map(nodes.map((node) => [node.id, node.gender]));
	const pointers = useRef(new Map<number, { x: number; y: number }>());
	const moved = useRef(0);
	const pinchDistance = useRef<number | null>(null);
	const [dragging, setDragging] = useState(false);

	// Wheel has to be non-passive to stop the page from zooming/scrolling.
	useEffect(() => {
		const el = viewportRef.current;
		if (!el) {
			return;
		}
		const onWheel = (e: WheelEvent) => {
			e.preventDefault();
			const rect = el.getBoundingClientRect();
			const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
			setView((v) => zoomAt(v, factor, e.clientX - rect.left, e.clientY - rect.top));
		};
		el.addEventListener("wheel", onWheel, { passive: false });
		return () => el.removeEventListener("wheel", onWheel);
	}, [viewportRef, setView]);

	const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
		if (e.pointerType === "mouse" && e.button !== 0) {
			return;
		}
		pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
		if (pointers.current.size === 1) {
			moved.current = 0;
		}
		pinchDistance.current = null;
	};

	const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
		const previous = pointers.current.get(e.pointerId);
		if (!previous) {
			return;
		}
		const current = { x: e.clientX, y: e.clientY };
		pointers.current.set(e.pointerId, current);
		if (pointers.current.size >= 2) {
			const [a, b] = Array.from(pointers.current.values());
			const distance = Math.hypot(a.x - b.x, a.y - b.y);
			if (pinchDistance.current) {
				const rect = e.currentTarget.getBoundingClientRect();
				const factor = distance / pinchDistance.current;
				setView((v) =>
					zoomAt(v, factor, (a.x + b.x) / 2 - rect.left, (a.y + b.y) / 2 - rect.top)
				);
			}
			pinchDistance.current = distance;
			moved.current += DRAG_THRESHOLD + 1;
			return;
		}
		const dx = current.x - previous.x;
		const dy = current.y - previous.y;
		moved.current += Math.abs(dx) + Math.abs(dy);
		if (moved.current > DRAG_THRESHOLD) {
			if (!dragging) {
				setDragging(true);
				// Capture only once it is a drag, so plain clicks still reach nodes.
				e.currentTarget.setPointerCapture(e.pointerId);
			}
			setView((v) => ({ ...v, tx: v.tx + dx, ty: v.ty + dy }));
		}
	};

	const endPointer = (e: React.PointerEvent<HTMLDivElement>) => {
		const wasTap = pointers.current.size === 1 && moved.current <= DRAG_THRESHOLD;
		pointers.current.delete(e.pointerId);
		pinchDistance.current = null;
		if (pointers.current.size === 0) {
			setDragging(false);
		}
		const onBackground = !(e.target as Element).closest?.("button, path");
		if (wasTap && e.type === "pointerup" && onBackground) {
			onClear();
		}
	};

	// A keyboard "click" (detail 0) is never the end of a drag.
	const tapped = (e: React.MouseEvent) => e.detail === 0 || moved.current <= DRAG_THRESHOLD;

	return (
		<div
			ref={viewportRef}
			className={`${s.viewport} ${dragging ? s.dragging : ""}`}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={endPointer}
			onPointerCancel={endPointer}
			// overflow:hidden still scrolls to a focused child; panning is done
			// with the transform, so undo any native scroll straight away.
			onScroll={(e) => {
				e.currentTarget.scrollTop = 0;
				e.currentTarget.scrollLeft = 0;
			}}
			tabIndex={-1}
			aria-label={t.tree.canvas}
			role="application"
		>
			<div
				className={s.world}
				style={{
					width: layout.width,
					height: layout.height,
					transform: `translate(${view.tx}px, ${view.ty}px) scale(${view.scale})`,
				}}
			>
				{layout.bands.map((band) => (
					<div
						key={band.label}
						className={s.band}
						style={{
							top: band.y,
							height: band.h,
							background: band.shaded ? "var(--band)" : "transparent",
						}}
					>
						{lives ? null : <span className={s.bandLabel}>{t.tree.band(band.year, band.span)}</span>}
					</div>
				))}
				<svg
					className={s.edges}
					width={layout.width}
					height={layout.height}
					aria-hidden
				>
					<defs>
						{GROUP_ORDER.map((group) => (
							<marker
								key={group}
								id={`ar-${group}`}
								viewBox="0 0 10 10"
								refX="9"
								refY="5"
								markerWidth="7"
								markerHeight="7"
								orient="auto-start-reverse"
							>
								<path d="M0 0L10 5L0 10z" style={{ fill: GROUPS[group].color }} />
							</marker>
						))}
						<marker
							id="ar-sel"
							viewBox="0 0 10 10"
							refX="9"
							refY="5"
							markerWidth="7"
							markerHeight="7"
							orient="auto-start-reverse"
						>
							<path d="M0 0L10 5L0 10z" style={{ fill: "var(--accent)" }} />
						</marker>
					</defs>
					{relationships.map((r) => {
						const geometry = pathOf(r, layout.positions);
						if (!geometry) {
							return null;
						}
						const style = edgeStyle(r.relationshipName);
						// Never thinner than a hair on screen, however far out.
						const width = Math.max(style.width, 0.8 / view.scale);
						const selected = r.id === selectedEdgeId;
						const group = r.relationshipName?.group ?? "IRRELEVANT";
						// Many long lines: with somebody chosen, only theirs stay bright.
						const faded = lives && selectedNodeId && r.sourceNodeId !== selectedNodeId && r.targetNodeId !== selectedNodeId;
						return (
							<g key={r.id} opacity={faded ? 0.2 : undefined}>
								<path
									d={geometry.d}
									fill="none"
									stroke="transparent"
									strokeWidth={16}
									className={s.edgeHit}
									onClick={(e) => {
										e.stopPropagation();
										if (tapped(e)) {
											onSelectEdge(r.id);
										}
									}}
								/>
								<path
									d={geometry.d}
									fill="none"
									strokeWidth={selected ? width * 1.4 : width}
									strokeDasharray={style.dash || undefined}
									strokeLinecap="round"
									markerEnd={
										r.isBidirectional
											? undefined
											: `url(#${selected ? "ar-sel" : `ar-${group}`})`
									}
									style={{
										stroke: selected ? "var(--accent)" : style.color,
										pointerEvents: "none",
									}}
								/>
							</g>
						);
					})}
				</svg>
				{relationships.map((r) => {
					const geometry = pathOf(r, layout.positions);
					// Between bars there is no room for them all.
					if (!geometry || (lives && r.id !== selectedEdgeId)) {
						return null;
					}
					return (
						<div
							key={`label-${r.id}`}
							className={s.edgeLabel}
							style={{
								left: geometry.mid.x,
								top: geometry.mid.y,
								fontWeight: edgeStyle(r.relationshipName).labelWeight,
							}}
						>
							{edgeLabel(t, r.relationshipName, genderOf.get(r.sourceNodeId))}
						</div>
					);
				})}
				{nodes.map((node) => {
					const position = layout.positions.get(node.id);
					if (!position) {
						return null;
					}
					const selected = node.id === selectedNodeId;
					const along = lives ? farName(node, position, view.scale, namesTop - position.y) : null;
					const link = node.userId
						? node.userId === currentUserId
							? "you"
							: "linked"
						: null;
					return (
						<button
							key={node.id}
							type="button"
							className={`${lives ? (position.h > 0 ? s.life : `${s.life} ${s.newborn}`) : s.node} ${node.gender === "male" ? s.male : s.female} ${
								selected ? s.selected : ""
							} ${link === "you" ? s.isYou : ""}`}
							style={{ left: position.x, top: position.y, width: position.w, height: lives ? Math.max(position.h, YEAR_PX) : position.h }}
							aria-pressed={selected}
							onFocus={(e) => {
								// Keyboard focus only; a click already shows what was clicked.
								if (e.currentTarget.matches(":focus-visible")) {
									onFocusNode(node.id);
								}
							}}
							aria-label={t.tree.nodeLabel(node.name, yearsText(node), isDeceased(node), link)}
							onClick={(e) => {
								e.stopPropagation();
								if (tapped(e)) {
									onSelectNode(node.id);
								}
							}}
						>
							{lives ? (
								<span
									className={along ? `${s.lifeText} ${s.lifeAlong}` : s.lifeText}
									// A long life keeps its name in sight for as long as any of it is.
									style={{
										top: along ? along.top : Math.max(0, Math.min(namesTop - position.y, position.h - 2 * YEAR_PX)) || undefined,
										fontSize: along?.size,
									}}
								>
									{node.name}
									{position.h >= 2 * YEAR_PX && !along ? <small>{yearsText(node)}</small> : null}
								</span>
							) : (
								<>
									<PersonAvatar node={node} size={40} fontSize={13} />
									<span className={s.nodeText}>
										<span className={s.nodeName}>{node.name}</span>
										<span className={s.nodeYears}>{yearsText(node)}</span>
									</span>
									<span className={s.glyph} aria-hidden>
										{node.gender === "male" ? "♂" : "♀"}
									</span>
								</>
							)}
							{lives ? null : link === "you" ? (
								<span className={s.youPill} aria-hidden>
									{t.tree.youPill}
								</span>
							) : link === "linked" ? (
								<span className={s.linkedGlyph} aria-hidden>
									<AccountIcon size={11} />
								</span>
							) : null}
						</button>
					);
				})}
			</div>
			{lives ? (
				<div className={s.axis} aria-hidden>
					{layout.bands
						.filter((band) => band.year % axisStep(view.scale) === 0)
						.map((band) => (
							<span key={band.label} style={{ top: band.y * view.scale + view.ty }}>
								{band.year}
							</span>
						))}
				</div>
			) : null}
		</div>
	);
};
