/****************************************************************************
 * Copyright 2026 EPAM Systems
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 ***************************************************************************/
import { fromMultipleBondDeletion } from 'ketcher-core';
import type Editor from '../Editor';
import type { Tool } from './Tool';

const MIN_DRAG_DISTANCE_PX = 8;

/** Drag from a bond to split its fragment while preserving both endpoint atoms. */
export default class FragmentationTool implements Tool {
  private readonly editor: Editor;
  private start: { x: number; y: number } | null = null;
  private bondId: number | null = null;
  private crossed = false;
  private points: Array<{ x: number; y: number }> = [];

  constructor(editor: Editor) {
    this.editor = editor;
    editor.selection(null);
  }

  mousedown(event: PointerEvent): void {
    const item = this.editor.findItem(event, ['bonds']);
    this.bondId = item?.map === 'bonds' ? item.id : null;
    this.start = { x: event.clientX, y: event.clientY };
    this.points = [this.start];
    this.crossed = false;
    this.editor.hover(item ?? null, this, event);
  }

  mousemove(event: PointerEvent): void {
    this.points.push({ x: event.clientX, y: event.clientY });
    if (this.start) {
      this.crossed =
        Math.hypot(
          event.clientX - this.start.x,
          event.clientY - this.start.y,
        ) >= MIN_DRAG_DISTANCE_PX;
    }
    if (this.bondId === null || !this.start) {
      this.editor.hover(this.editor.findItem(event, ['bonds']), this, event);
      return;
    }
    this.editor.hover({ map: 'bonds', id: this.bondId }, this, event);
  }

  mouseup(event?: Event): void {
    if (event instanceof MouseEvent && this.start) {
      this.points.push({ x: event.clientX, y: event.clientY });
      this.crossed =
        Math.hypot(
          event.clientX - this.start.x,
          event.clientY - this.start.y,
        ) >= MIN_DRAG_DISTANCE_PX;
    }
    const bondIds = this.collectBondIds();
    const shouldFragment = this.crossed;
    this.reset();
    if (!shouldFragment || !bondIds.length) return;
    this.editor.update(fromMultipleBondDeletion(this.editor.render.ctab, bondIds, true));
    this.editor.selection(null);
  }

  mouseleave(): void {
    this.reset();
  }

  mouseLeaveClientArea(): void {
    this.reset();
  }

  cancel(): void {
    this.reset();
  }

  private reset(): void {
    this.bondId = null;
    this.start = null;
    this.crossed = false;
    this.points = [];
    this.editor.hover(null, this);
  }

  private collectBondIds(): number[] {
    const ids = new Set<number>();
    if (this.bondId !== null) ids.add(this.bondId);
    for (const point of this.points) {
      const item = this.editor.findItem({ clientX: point.x, clientY: point.y }, ['bonds']);
      if (item?.map === 'bonds') ids.add(item.id);
    }
    return [...ids];
  }
}
