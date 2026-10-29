/**
 * Join selected line drawing objects into one polyline.
 *
 * ChemDraw treats Join as a curve operation. Ketcher already serializes
 * polyline simple objects, so the action only needs to replace the selected
 * line objects with one polyline while keeping a single undoable operation.
 */
import type { ReStruct } from 'application/render';
import type { ObjectAnnotation } from 'domain/entities/BaseMicromoleculeEntity';
import {
  SimpleObjectArrow,
  SimpleObjectFill,
  SimpleObjectMode,
  SimpleObjectStyle,
  SimpleObjectBracketType,
} from 'domain/entities/simpleObject';
import { Vec2 } from 'domain/entities/vec2';
import type { EditorSelection } from '../editor.types';
import { Action } from './action';
import { SimpleObjectAdd, SimpleObjectDelete } from '../operations';

type JoinSelection = EditorSelection & { simpleObjects?: number[] };
type JoinLine = {
  id: number;
  pos: Vec2[];
  style?: SimpleObjectStyle;
  startArrow?: SimpleObjectArrow;
  endArrow?: SimpleObjectArrow;
  doubled?: boolean;
  closed?: boolean;
  fill?: SimpleObjectFill;
  faded?: boolean;
  lineWidth?: number;
  doubleLineSpacing?: number;
  color?: string;
  bracketType?: SimpleObjectBracketType;
  cornerRadius?: number;
  shadow?: boolean;
  groupId?: string;
  zIndex?: number;
  annotations?: ObjectAnnotation[];
};

function distance(a: Vec2, b: Vec2): number {
  return Vec2.dist(a, b);
}

const JOIN_ENDPOINT_TOLERANCE = 0.2;

function connectLines(lines: JoinLine[]): Vec2[] | null {
  if (lines.length < 2) return null;
  const remaining = lines.slice(1);
  let points = lines[0].pos.map(point => new Vec2(point));

  while (remaining.length) {
    const tail = points[points.length - 1];
    const head = points[0];
    let bestIndex = -1;
    let bestSide: 'head' | 'tail' | null = null;
    let bestReverse = false;
    let bestDistance = Number.POSITIVE_INFINITY;

    remaining.forEach((line, index) => {
      const start = line.pos[0];
      const end = line.pos[line.pos.length - 1];
      const candidates: Array<[
        number,
        'head' | 'tail',
        boolean,
      ]> = [
        [distance(tail, start), 'tail', false],
        [distance(tail, end), 'tail', true],
        [distance(head, end), 'head', false],
        [distance(head, start), 'head', true],
      ];
      candidates.forEach(([candidateDistance, side, reverse]) => {
        if (candidateDistance < bestDistance) {
          bestDistance = candidateDistance;
          bestIndex = index;
          bestSide = side;
          bestReverse = reverse;
        }
      });
    });

    if (bestIndex < 0 || !bestSide || bestDistance > JOIN_ENDPOINT_TOLERANCE) {
      return null;
    }

    const next = remaining.splice(bestIndex, 1)[0];
    const nextPoints = next.pos.map(point => new Vec2(point));
    if (bestReverse) nextPoints.reverse();
    if (bestSide === 'tail') {
      points = points.concat(nextPoints.slice(1));
    } else {
      points = nextPoints.slice(0, -1).concat(points);
    }
  }

  return points;
}

function arrowAt(line: JoinLine, point: Vec2): SimpleObjectArrow {
  if (distance(line.pos[0], point) <= JOIN_ENDPOINT_TOLERANCE) {
    return line.startArrow ?? SimpleObjectArrow.none;
  }
  if (distance(line.pos[line.pos.length - 1], point) <= JOIN_ENDPOINT_TOLERANCE) {
    return line.endArrow ?? SimpleObjectArrow.none;
  }
  return SimpleObjectArrow.none;
}

/** Join two or more selected line curves into one KET polyline. */
export function fromJoin(restruct: ReStruct, selection: JoinSelection | null) {
  const struct = restruct.molecule;
  const selectedIds = selection?.simpleObjects ?? [];
  const lines = selectedIds
    .map(id => ({ id, item: struct.simpleObjects.get(id) }))
    .filter(({ item }) => item?.mode === SimpleObjectMode.line);
  if (lines.some(({ item }) => item?.locked)) {
    throw new Error('已锁定的图形无法 Join，请先解锁');
  }
  const joinLines = lines.map(({ id, item }) => ({
    id,
    pos: item!.pos,
    style: item!.style,
    startArrow: item!.startArrow,
    endArrow: item!.endArrow,
    doubled: item!.doubled,
    closed: item!.closed,
    fill: item!.fill,
    faded: item!.faded,
    lineWidth: item!.lineWidth,
    doubleLineSpacing: item!.doubleLineSpacing,
    color: item!.color,
    bracketType: item!.bracketType,
    cornerRadius: item!.cornerRadius,
    shadow: item!.shadow,
    groupId: item!.groupId,
    zIndex: item!.zIndex,
    annotations: item!.annotations,
  }));

  if (joinLines.length < 2) {
    throw new Error('Join 至少需要选择两条直线曲线');
  }

  const points = connectLines(joinLines);
  if (!points || points.length < 3) {
    throw new Error('所选曲线无法连接');
  }

  const action = new Action();
  joinLines.forEach(({ id }) => action.addOp(new SimpleObjectDelete(id)));
  const startLine = joinLines.find((line) =>
    line.pos.some((point) => distance(point, points[0]) <= JOIN_ENDPOINT_TOLERANCE),
  );
  const endPoint = points[points.length - 1];
  const endLine = joinLines.find((line) =>
    line.pos.some((point) => distance(point, endPoint) <= JOIN_ENDPOINT_TOLERANCE),
  );
  action.addOp(
    new SimpleObjectAdd(
      points,
      SimpleObjectMode.polyline,
      false,
      undefined,
      joinLines[0].style ?? SimpleObjectStyle.plain,
      startLine ? arrowAt(startLine, points[0]) : SimpleObjectArrow.none,
      endLine ? arrowAt(endLine, endPoint) : SimpleObjectArrow.none,
      joinLines[0].doubled,
      joinLines[0].closed,
      joinLines[0].fill,
      joinLines[0].faded,
      joinLines[0].bracketType,
      joinLines[0].color,
      joinLines[0].lineWidth,
      joinLines[0].doubleLineSpacing,
      undefined,
      undefined,
      undefined,
      undefined,
      joinLines[0].annotations,
      undefined,
      {},
      joinLines[0].cornerRadius,
      joinLines[0].shadow,
      joinLines[0].groupId,
      false,
      joinLines[0].zIndex,
    ),
  );
  return action.perform(restruct);
}
