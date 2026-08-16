"use client";

import { Children, useEffect, useRef, useState } from "react";
import { GripVertical } from "lucide-react";
import { reorderTakes } from "@/actions/jobs";

export function DraggableTakes({
  jobId,
  ids,
  children,
}: {
  jobId: string;
  ids: string[];
  children: React.ReactNode;
}) {
  const childList = Children.toArray(children);
  const [order, setOrder] = useState(ids);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const orderRef = useRef(order);
  const dragIndexRef = useRef<number | null>(null);
  const indexById = new Map(ids.map((id, i) => [id, i]));

  useEffect(() => {
    setOrder(ids);
    orderRef.current = ids;
  }, [ids]);

  function moveItem(from: number, to: number) {
    if (from === to || from < 0 || to < 0) return;
    setOrder((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      orderRef.current = next;
      return next;
    });
    dragIndexRef.current = to;
    setDragIndex(to);
  }

  async function persistOrder() {
    const nextIds = orderRef.current;
    if (nextIds.join(",") === ids.join(",")) return;
    await reorderTakes(jobId, nextIds);
  }

  return (
    <div className="mt-10 flex flex-col gap-10">
      {order.map((id, index) => (
        <div
          key={id}
          onDragOver={(e) => {
            e.preventDefault();
            const from = dragIndexRef.current;
            if (from == null || from === index) return;
            moveItem(from, index);
          }}
          className={dragIndex === index ? "opacity-50" : ""}
        >
          <div
            draggable
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", id);
              dragIndexRef.current = index;
              setDragIndex(index);
            }}
            onDragEnd={() => {
              dragIndexRef.current = null;
              setDragIndex(null);
              void persistOrder();
            }}
            className="mb-2 flex cursor-grab items-center gap-2 active:cursor-grabbing"
          >
            <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-[#d4b483]">
              <GripVertical size={14} />
              Arrastar
            </span>
          </div>
          {childList[indexById.get(id) ?? index]}
        </div>
      ))}
    </div>
  );
}
