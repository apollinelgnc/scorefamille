export const SKULL_KING_ROUNDS = 10;

export function isSkullKingGame(game) {
  return Boolean(game?.name && game.name.toLowerCase().includes("skull king"));
}

export function createEmptySkullKingGrid(players, rounds = SKULL_KING_ROUNDS) {
  const grid = {};
  for (let r = 1; r <= rounds; r++) {
    grid[r] = {};
    for (const p of players) {
      grid[r][p.id] = { bid: "", tricks: "", bonus: "" };
    }
  }
  return grid;
}

export function computeSkullKingRound(round, cell = {}) {
  const hasBid = cell.bid !== "" && cell.bid !== null && cell.bid !== undefined;
  const hasTricks = cell.tricks !== "" && cell.tricks !== null && cell.tricks !== undefined;
  if (!hasBid && !hasTricks) {
    return { pts: 0, status: "idle", label: "—" };
  }

  const bid = Number(cell.bid) || 0;
  const tricks = Number(cell.tricks) || 0;
  const bonus = Number(cell.bonus) || 0;

  if (bid === 0) {
    if (tricks === 0) {
      const pts = round * 10 + bonus;
      return { pts, status: "ok", label: `+${pts}` };
    }
    const pts = -round * 10;
    return { pts, status: "ko", label: `${pts}` };
  }

  if (tricks === bid) {
    const pts = tricks * 20 + bonus;
    return { pts, status: "ok", label: `+${pts}` };
  }

  const pts = -Math.abs(tricks - bid) * 10;
  return { pts, status: "ko", label: `${pts}` };
}

export function computeSkullKingTotals(players, grid, rounds = SKULL_KING_ROUNDS) {
  const totals = {};
  const series = {};

  for (const p of players) {
    totals[p.id] = 0;
    series[p.id] = [0];
  }

  for (let r = 1; r <= rounds; r++) {
    for (const p of players) {
      const { pts } = computeSkullKingRound(r, grid?.[r]?.[p.id]);
      totals[p.id] += pts;
      series[p.id].push(totals[p.id]);
    }
  }

  return { totals, series };
}

export function getSkullKingBadgeClass(status) {
  if (status === "ok") return "bg-emerald-100 text-emerald-800";
  if (status === "ko") return "bg-rose-100 text-rose-800";
  return "bg-cream text-ink/50";
}

function escapeAttr(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function renderSkullKingGridHtml(players, grid, rounds = SKULL_KING_ROUNDS) {
  let html = `
    <div class="overflow-x-auto rounded-2xl border border-wood bg-white">
      <table id="skull-king-table" class="w-full text-xs border-collapse">
        <thead>
          <tr class="bg-wood/70">
            <th class="p-2 text-left sticky left-0 bg-wood z-10">Tour</th>
            ${players.map(p => `
              <th class="p-2 text-center border-l border-wood" colspan="2">
                <span class="font-extrabold">${escapeAttr(p.emoji || "☠️")} ${escapeAttr(p.name)}</span>
              </th>
            `).join("")}
          </tr>
          <tr class="bg-cream text-[10px] uppercase text-ink/60">
            <th class="p-1 sticky left-0 bg-cream z-10"></th>
            ${players.map(() => `
              <th class="p-1 text-center border-l border-wood/70">Pari / Plis</th>
              <th class="p-1 text-center">Bonus / Pts</th>
            `).join("")}
          </tr>
        </thead>
        <tbody>
  `;

  for (let r = 1; r <= rounds; r++) {
    html += `<tr class="border-t border-wood/70">
      <td class="p-2 font-extrabold sticky left-0 bg-white z-10">M${r}</td>
    `;

    for (const p of players) {
      const cell = grid?.[r]?.[p.id] || { bid: "", tricks: "", bonus: "" };
      const res = computeSkullKingRound(r, cell);

      html += `
        <td class="p-1.5 border-l border-wood/70 min-w-[108px]">
          <div class="flex items-center gap-1">
            <input type="number" min="0" max="${r}" placeholder="P" value="${escapeAttr(cell.bid)}"
              data-sk-r="${r}" data-sk-p="${escapeAttr(p.id)}" data-sk-k="bid"
              class="sk-cell-inp w-11 text-center rounded-lg border border-wood py-1 font-semibold focus:outline-none focus:ring-2 focus:ring-teal">
            <input type="number" min="0" max="${r}" placeholder="F" value="${escapeAttr(cell.tricks)}"
              data-sk-r="${r}" data-sk-p="${escapeAttr(p.id)}" data-sk-k="tricks"
              class="sk-cell-inp w-11 text-center rounded-lg border border-wood py-1 font-semibold focus:outline-none focus:ring-2 focus:ring-teal">
          </div>
        </td>
        <td class="p-1.5 min-w-[100px]">
          <div class="flex items-center gap-1">
            <input type="number" step="10" placeholder="+B" value="${escapeAttr(cell.bonus)}"
              data-sk-r="${r}" data-sk-p="${escapeAttr(p.id)}" data-sk-k="bonus"
              class="sk-cell-inp w-12 text-center rounded-lg border border-wood py-1 font-semibold focus:outline-none focus:ring-2 focus:ring-teal">
            <span data-sk-badge="${r}-${escapeAttr(p.id)}"
              class="px-1.5 py-1 rounded-lg font-extrabold tabular-nums text-[11px] ${getSkullKingBadgeClass(res.status)}">
              ${res.label}
            </span>
          </div>
        </td>
      `;
    }

    html += `</tr>`;
  }

  html += `</tbody></table></div>`;
  return html;
}

export function updateSkullKingBadgesDom(container, players, grid, rounds = SKULL_KING_ROUNDS) {
  if (!container) return;
  for (let r = 1; r <= rounds; r++) {
    for (const p of players) {
      const badge = container.querySelector(`[data-sk-badge="${r}-${CSS.escape(p.id)}"]`);
      if (!badge) continue;
      const res = computeSkullKingRound(r, grid?.[r]?.[p.id]);
      badge.textContent = res.label;
      badge.className = `px-1.5 py-1 rounded-lg font-extrabold tabular-nums text-[11px] ${getSkullKingBadgeClass(res.status)}`;
    }
  }
}

export function fillSkullKingDemoGrid(players, rounds = SKULL_KING_ROUNDS) {
  const grid = createEmptySkullKingGrid(players, rounds);
  const sample = [
    [1, 1, 0,  1, 0, 0,  0, 0, 20, 1, 1, 0],
    [2, 2, 20, 1, 2, 0,  2, 1, 0,  0, 0, 0],
    [2, 2, 0,  3, 2, 0,  1, 1, 30, 2, 3, 0],
    [3, 4, 0,  2, 2, 40, 2, 2, 0,  1, 1, 0],
  ];

  sample.forEach((row, rIdx) => {
    const r = rIdx + 1;
    players.forEach((p, pIdx) => {
      grid[r][p.id] = {
        bid: row[pIdx * 3] ?? "",
        tricks: row[pIdx * 3 + 1] ?? "",
        bonus: row[pIdx * 3 + 2] || "",
      };
    });
  });

  return grid;
}
