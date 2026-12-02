import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import type { ReactNode } from "react";

export function SortList<T extends { id: string; title: string }>({
  rows,
  onReorder,
  render,
}: {
  rows: T[];
  onReorder: (rows: T[]) => void;
  render: (row: T, index: number) => ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 7 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  function move(from: number, to: number) {
    if (to >= 0 && to < rows.length && from >= 0 && from !== to)
      onReorder(arrayMove(rows, from, to));
  }
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={(event) => {
        if (event.over)
          move(
            rows.findIndex((r) => r.id === event.active.id),
            rows.findIndex((r) => r.id === event.over?.id),
          );
      }}
    >
      <SortableContext
        items={rows.map((r) => r.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="sort-list">
          {rows.map((row, i) => (
            <SortRow
              key={row.id}
              id={row.id}
              label={row.title}
              up={i > 0 ? () => move(i, i - 1) : undefined}
              down={i < rows.length - 1 ? () => move(i, i + 1) : undefined}
            >
              {render(row, i)}
            </SortRow>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
function SortRow({
  id,
  label,
  up,
  down,
  children,
}: {
  id: string;
  label: string;
  up?: () => void;
  down?: () => void;
  children: ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      className={"sort-row " + (isDragging ? "dragging" : "")}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <div className="sort-controls">
        <button
          className="icon-btn drag-handle"
          type="button"
          {...attributes}
          {...listeners}
          aria-label={"Drag " + label}
        >
          <GripVertical size={18} />
        </button>
        <button
          className="icon-btn"
          type="button"
          disabled={!up}
          onClick={up}
          aria-label={"Move " + label + " up"}
        >
          <ArrowUp size={16} />
        </button>
        <button
          className="icon-btn"
          type="button"
          disabled={!down}
          onClick={down}
          aria-label={"Move " + label + " down"}
        >
          <ArrowDown size={16} />
        </button>
      </div>
      {children}
    </div>
  );
}
