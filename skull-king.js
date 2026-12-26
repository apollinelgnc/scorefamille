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

export function createEmptyRoundBets(rounds = SKULL_KING_ROUNDS) {
  const bets = {};
  for (let r = 1; r <= rounds; r++) {
    bets[r] = "";
  }
  return bets;
}

export function getDeclaredBetsCount(round, players, grid, roundBets = {}) {
  const manual = roundBets?.[round];
  if (manual !== "" && manual !== null && manual !== undefined) {
    return Number(manual) || 0;
  }
  return players.reduce((sum, p) => {
    const val = grid?.[round]?.[p.id]?.bid;
    return val === "" || val === null || val === undefined ? sum : sum + (Number(val) || 0);
  }, 0);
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

function getBetBalanceBadge(round, totalBets, hasAnyBetInput) {
  if (!hasAnyBetInput) {
    return `<span data-sk-bet-badge="${round}" class="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-cream text-ink/50">0/${round}</span>`;
  }
  if (totalBets === round) {
    return `<span data-sk-bet-badge="${round}" class="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">=${round}</span>`;
  }
  const cls = totalBets < round ? "bg-amber-100 text-amber-800" : "bg-rose-100 text-rose-800";
  return `<span data-sk-bet-badge="${round}" class="text-[10px] font-bold px-1.5 py-0.5 rounded-full ${cls}">${totalBets}/${round}</span>`;
}

export function renderSkullKingGridHtml(players, grid, roundBets = {}, rounds = SKULL_KING_ROUNDS) {
  let html = `
    <div class="overflow-x-auto rounded-2xl border border-wood bg-white">
      <table id="skull-king-table" class="w-full text-xs border-collapse">
        <thead>
          <tr class="bg-wood/70">
            <th class="p-2 text-left sticky left-0 bg-wood z-10">Tour</th>
            <th class="p-2 text-center border-l border-wood bg-wood/90">Bets début</th>
            ${players.map(p => `
              <th class="p-2 text-center border-l border-wood" colspan="2">
                <span class="font-extrabold">${escapeAttr(p.emoji \vert{}\vert{} "☠️")} ${escapeAttr(p.name)}</span>
              </th>
            `).join("")}
          </tr>
          <tr class="bg-cream text-[10px] uppercase text-ink/60">
            <th class="p-1 sticky left-0 bg-cream z-10"></th>
            <th class="p-1 text-center border-l border-wood/70">Total / Cible</th>
            ${players.map(() => `
              <th class="p-1 text-center border-l border-wood/70">Pari / Plis</th>
              <th class="p-1 text-center">Bonus / Pts</th>
            `).join("")}
          </tr>
        </thead>
        <tbody>
  `;

  for (let r = 1; r <= rounds; r++) {
    const manualBet = roundBets?.[r] ?? "";
    const sumPlayerBids = players.reduce((sum, p) => {
      const val = grid?.[r]?.[p.id]?.bid;
      return val === "" || val === null || val === undefined ? sum : sum + (Number(val) || 0);
    }, 0);
    const hasAnyBet = manualBet !== "" || players.some(p => {
      const val = grid?.[r]?.[p.id]?.bid;
      return val !== "" && val !== null && val !== undefined;
    });
    const totalBets = manualBet !== "" ? (Number(manualBet) || 0) : sumPlayerBids;

    html += `<tr class="border-t border-wood/70">
      <td class="p-2 font-extrabold sticky left-0 bg-white z-10">M${r}</td>
      <td class="p-1.5 border-l border-wood/70 bg-cream/40 min-w-[106px]">
        <div class="flex items-center justify-center gap-1">
          <input type="number" min="0" placeholder="Auto" value="${escapeAttr(manualBet)}"
            data-sk-bet-round="${r}"
            title="Laisse vide pour utiliser la somme des paris joueurs, ou saisis le total de bets en début de manche"
            class="sk-bet-inp w-14 text-center rounded-lg border border-wood bg-white py-1 font-bold focus:outline-none focus:ring-2 focus:ring-teal">
          ${getBetBalanceBadge(r, totalBets, hasAnyBet)}
        </div>
      </td>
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

export function updateSkullKingBadgesDom(container, players, grid, roundBets = {}, rounds = SKULL_KING_ROUNDS) {
  if (!container) return;
  for (let r = 1; r <= rounds; r++) {
    const manualBet = roundBets?.[r] ?? "";
    const sumPlayerBids = players.reduce((sum, p) => {
      const val = grid?.[r]?.[p.id]?.bid;
      return val === "" || val === null || val === undefined ? sum : sum + (Number(val) || 0);
    }, 0);
    const hasAnyBet = manualBet !== "" || players.some(p => {
      const val = grid?.[r]?.[p.id]?.bid;
      return val !== "" && val !== null && val !== undefined;
    });
    const totalBets = manualBet !== "" ? (Number(manualBet) || 0) : sumPlayerBids;

    const betBadge = container.querySelector(`[data-sk-bet-badge="${r}"]`);
    if (betBadge) {
      const temp = document.createElement("div");
      temp.innerHTML = getBetBalanceBadge(r, totalBets, hasAnyBet);
      betBadge.replaceWith(temp.firstElementChild);
    }

    for (const p of players) {
      const badge = container.querySelector(`[data-sk-badge="${r}-${CSS.escape(p.id)}"]`);
      if (!badge) continue;
      const res = computeSkullKingRound(r, grid?.[r]?.[p.id]);
      badge.textContent = res.label;
      badge.className = `px-1.5 py-1 rounded-lg font-extrabold tabular-nums text-[11px] ${getSkullKingBadgeClass(res.status)}`;
    }
  }
}
