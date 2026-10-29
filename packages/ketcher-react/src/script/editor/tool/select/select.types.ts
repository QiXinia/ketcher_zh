import {
  type Action,
  type getItemsToFuse,
  type ImageReferencePositionInfo,
  type Vec2,
  IMAGE_KEY,
} from 'ketcher-core';
import type { ClosestItemWithMap } from '../../shared/closest.types';
import type {
  CommonArrowDragContext,
  MultitailArrowClosestItem,
  ReactionArrowClosestItem,
} from '../arrow/arrow.types';

export type SelectMode = 'lasso' | 'fragment' | 'rectangle' | 'curve-edit';

type MergeItems = ReturnType<typeof getItemsToFuse>;

type SharedDragContext = {
  copyAction?: Action;
  mergeItems?: MergeItems;
  stopTapping?: () => void;
};

export type SelectionMoveDragContext = SharedDragContext & {
  action?: Action | null;
  item: ClosestItemWithMap<unknown>;
  xy0: Vec2;
  tlcSpotMove?: {
    id: number;
    spotIndex: number;
    laneIndex?: number;
    baseSpots: Array<{ x: number; y: number; radius?: number; rf?: number }>;
    baseLanes?: Array<{ x: number; label?: string; spots?: Array<{ x?: number; y: number; radius?: number; rf?: number }> }>;
    left: number;
    top: number;
    width: number;
    height: number;
  };
  tlcGuideMove?: {
    id: number;
    guide: 'origin' | 'solventFront';
    left: number;
    top: number;
    width: number;
    height: number;
  };
  chromatogramPeakMove?: {
    id: number;
    peakIndex: number;
    basePeaks: Array<{ x: number; height: number; width?: number; label?: string }>;
    left: number;
    top: number;
    width: number;
    height: number;
    baseline: number;
  };
  chromatogramBaselineMove?: {
    id: number;
    baseBaseline: number;
    left: number;
    top: number;
    width: number;
    height: number;
  };
  gelBandMove?: {
    id: number;
    bandIndex: number;
    baseBands: Array<{ lane: number; y: number; width?: number; height?: number; label?: string }>;
    left: number;
    top: number;
    width: number;
    height: number;
  };
  gelLaneMove?: {
    id: number;
    laneIndex: number;
    baseLanes: Array<{ x: number; label?: string }>;
    left: number;
    top: number;
    width: number;
    height: number;
  };
};

export type SimpleObjectSelectionDragContext = SelectionMoveDragContext & {
  item: ClosestItemWithMap<Vec2, 'simpleObjects'> & {
    ref: Vec2;
  };
};

export type ImageSelectionDragContext = SelectionMoveDragContext & {
  item: ClosestItemWithMap<ImageReferencePositionInfo, typeof IMAGE_KEY> & {
    ref: ImageReferencePositionInfo;
  };
};

export type ArrowDragContext = CommonArrowDragContext<
  ReactionArrowClosestItem | MultitailArrowClosestItem
> &
  SharedDragContext;

export type DragContext = SelectionMoveDragContext | ArrowDragContext | null;

export function isSelectionMoveDragContext(
  dragCtx: DragContext,
): dragCtx is SelectionMoveDragContext {
  return !!dragCtx && 'item' in dragCtx && 'xy0' in dragCtx;
}

export function isArrowDragContext(
  dragCtx: DragContext,
): dragCtx is ArrowDragContext {
  return !!dragCtx && 'closestItem' in dragCtx && 'originalPosition' in dragCtx;
}

export function isImageSelectionDragContext(
  dragCtx: SelectionMoveDragContext,
): dragCtx is ImageSelectionDragContext {
  return dragCtx.item.map === IMAGE_KEY && !!dragCtx.item.ref;
}

export function isSimpleObjectSelectionDragContext(
  dragCtx: SelectionMoveDragContext,
): dragCtx is SimpleObjectSelectionDragContext {
  return dragCtx.item.map === 'simpleObjects' && !!dragCtx.item.ref;
}
