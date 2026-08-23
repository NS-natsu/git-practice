"use strict";

function enableDragSort() {
  document.addEventListener("pointerdown", onDragStart, { capture: true });
}

function disableDragSort() {
  document.removeEventListener("pointerdown", onDragStart, { capture: true });
}

/**
 * ドラッグ開始時のイベントハンドラ
 * @param {PointerEvent} event
 */
function onDragStart(event) {
  const container = event.target.closest(".sortable");
  if (!container || !event.target?.matches?.(".drag-handle")) {
    return;
  }

  // placeholderがないと置換できないため先にチェック
  const placeholder = container.querySelector(".placeholder");
  if (!placeholder) {
    return;
  }

  // ドラッグ中は多重発火防止のためハンドラを無効化する
  disableDragSort();
  event.stopPropagation();

  const dragTarget = event.target.closest(".draggable");
  const insertAnchor = container.querySelector("[data-anchor]");

  // ドラッグ対象を除いた並びで再配置するため、先に元の位置を取得してから除外する
  const otherDraggables = Array.from(container.querySelectorAll(".draggable"));
  let insertOrder = otherDraggables.indexOf(dragTarget);
  otherDraggables.splice(insertOrder, 1);

  // 移動可能なことがわかるように少しずらす
  dragTarget.style.left = `${dragTarget.offsetLeft - 5}px`;
  dragTarget.style.top = `${dragTarget.offsetTop - 5}px`;
  dragTarget.toggleAttribute('data-dragging', true);

  otherDraggables.forEach((element, index) => {
    element.style.order = index;
  });
  placeholder.style.order = insertOrder;
  if (insertAnchor) {
    insertAnchor.style.order = otherDraggables.length;
  }

  // offsetTop / offsetLeftによる丸め誤差の蓄積を抑える
  const dragOffset = {
    top: dragTarget.offsetTop - event.clientY - window.scrollY,
    left: dragTarget.offsetLeft - event.clientX - window.scrollX,
  };

  /**
   * @typedef {{clientX: number, clientY: number}} PointerPosition
   * @type {PointerPosition}
   */
  let pointerPos = {
    clientX: event.clientX,
    clientY: event.clientY,
  };

  /** @param {PointerEvent | PointerPosition} */
  const onPointerMove = ({ clientX, clientY }) => {
    pointerPos = { clientX, clientY };
    dragTarget.style.top = `${dragOffset.top + clientY + window.scrollY}px`;
    dragTarget.style.left = `${dragOffset.left + clientX + window.scrollX}px`;

    const orderDelta = getOrderDelta(dragTarget, placeholder, container);
    insertOrder = clampNumber(insertOrder + orderDelta, 0, otherDraggables.length);

    placeholder.style.order = insertOrder;
  };

  const controller = new AbortController();
  /** @param {PointerEvent} */
  const onDragEnd = ({ type: eventType }) => {
    controller.abort();

    if (eventType === "pointerup") {
      container.insertBefore(dragTarget, otherDraggables[insertOrder] ?? insertAnchor);
    }

    for (const element of container.children) {
      element.removeAttribute("style");
    }
    dragTarget.toggleAttribute('data-dragging', false);
    dragTarget.focus({ focusVisible: true });

    enableDragSort();
  }

  // ドラッグ終了時のイベント定義
  document.addEventListener("pointerup", onDragEnd, { signal: controller.signal });
  document.addEventListener("pointercancel", onDragEnd, { signal: controller.signal });
  document.addEventListener("pointermove", onPointerMove, { signal: controller.signal });
  document.addEventListener("scroll", () => onPointerMove(pointerPos), { signal: controller.signal });
}

/**
 * ドラッグ要素と基準要素の位置差から、移動すべきスロット数を算出する
 * @param {HTMLElement} dragItem
 * @param {HTMLElement} referenceItem
 * @param {HTMLElement} gridContainer
 * @returns {number}
 */
function getOrderDelta(dragItem, referenceItem, gridContainer) {
  const containerStyle = getComputedStyle(gridContainer);

  const rowGap = parseFloat(containerStyle.rowGap) || 0;
  const columnGap = parseFloat(containerStyle.columnGap) || 0;

  const trackWidth = referenceItem.offsetWidth + columnGap;
  const trackHeight = referenceItem.offsetHeight + rowGap;

  const maxColumns = containerStyle.gridTemplateColumns.split(' ').length;
  const maxRows = containerStyle.gridTemplateRows.split(' ').length;

  const baseRow = Math.floor(referenceItem.offsetTop / trackHeight);
  const baseColumn = Math.floor(referenceItem.offsetLeft / trackWidth);

  const columnDelta = clampNumber(
    Math.round((dragItem.offsetLeft - referenceItem.offsetLeft) / trackWidth),
    -baseColumn,
    maxColumns - baseColumn - 1
  );
  const rowDelta = clampNumber(
    Math.round((dragItem.offsetTop - referenceItem.offsetTop) / trackHeight),
    -baseRow,
    maxRows - baseRow - 1
  );

  return maxColumns * rowDelta + columnDelta;
}

/**
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
function clampNumber(value, min = -Infinity, max = Infinity) {
  return Math.min(max, Math.max(min, value));
}
