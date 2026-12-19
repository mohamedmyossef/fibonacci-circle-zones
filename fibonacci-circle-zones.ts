// Fibonacci Circle Zones
// Inputs, calculation and drawing.
// Self-contained: no shared files, no chart engine. The drawing function takes the chart's own
// coordinate mapping: yy maps a price to a pixel, xOf maps a bar index to a pixel, bw is the bar width,
// ph is the pane height, and o is { inst: { params, colors, hidden }, res: { g: <the calculation> } }.

export type Bars = { d: number[]; o: number[]; h: number[]; l: number[]; c: number[]; v: number[] };
export type Arr = (number | null)[];

export type ParamSpec = { key: string; label: string; def: number | boolean | string; g?: string; opts?: string[]; kind?: 'date' | 'time'; step?: number };
const PG = (g: string, key: string, label: string, def: number | boolean | string, opts?: string[], step?: number): ParamSpec => ({ key, label, def, g, opts, ...(step ? { step } : {}) });
const PGD = (g: string, key: string, label: string, kind: 'date' | 'time'): ParamSpec => ({ key, label, def: '', g, kind });

export const params: ParamSpec[] = [PGD('Time/Price', 'aDate', 'A date', 'date'), PG('Time/Price', 'aPrice', 'A price (0 = the bar close)', 0),
            PGD('Time/Price', 'bDate', 'B date', 'date'), PG('Time/Price', 'bPrice', 'B price (0 = the bar close)', 0),
            PG('Setup', 'center', 'Center', 'Auto', ['Auto', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'X']),
            PG('Setup', 'radiusCalc', 'Radius Calc', 'Auto', ['Auto', 'Geometric']),
            PG('Setup', 'mode', 'Circle formula', 'Auto', ['Auto', 'eScaled', 'FibCircle', 'GoldenFib', 'GoldenContour', 'PhiDecay', 'PhiSquared', 'PiScaled', 'PlasticNumber', 'SilverFib', 'SilverRatio', 'Unscaled']),
            PG('Setup', 'logScale', 'Logarithmic price', false),
            PG('Setup', 'plotView', 'Plots', 'All', ['Upper', 'All', 'Lower']),
            PG('Setup', 'setup', 'Setup', 'Show', ['Show', 'Hide']),
            PG('Setup', 'labels', 'Labels', 'All', ['All', 'Left', 'Right', 'None']),
            PG('Setup', 'textSize', 'Text Size', 12),
            PG('Setup', 'info', 'Info', 'Show', ['Show', 'Hide']),
            PG('Fib Levels', 'enabled0', '0.236 on', true), PG('Fib Levels', 'level0', 'Level 0', 0.236, undefined, 0.001),
            PG('Fib Levels', 'enabled1', '0.382 on', true), PG('Fib Levels', 'level1', 'Level 1', 0.382, undefined, 0.001),
            PG('Fib Levels', 'enabled2', '0.5 on', true), PG('Fib Levels', 'level2', 'Level 2', 0.5, undefined, 0.001),
            PG('Fib Levels', 'enabled3', '0.618 on', true), PG('Fib Levels', 'level3', 'Level 3', 0.618, undefined, 0.001),
            PG('Fib Levels', 'enabled4', '0.786 on', true), PG('Fib Levels', 'level4', 'Level 4', 0.786, undefined, 0.001),
            PG('Fib Levels', 'enabled5', '1.0 on', true), PG('Fib Levels', 'level5', 'Level 5', 1.0, undefined, 0.001),
            PG('Fib Levels', 'enabled6', '1.236 on', true), PG('Fib Levels', 'level6', 'Level 6', 1.236, undefined, 0.001),
            PG('Fib Levels', 'enabled7', '1.382 on', true), PG('Fib Levels', 'level7', 'Level 7', 1.382, undefined, 0.001),
            PG('Fib Levels', 'enabled8', '1.5 on', true), PG('Fib Levels', 'level8', 'Level 8', 1.5, undefined, 0.001),
            PG('Fib Levels', 'enabled9', '1.618 on', true), PG('Fib Levels', 'level9', 'Level 9', 1.618, undefined, 0.001),
            PG('Fib Levels', 'enabled10', '1.786 on', true), PG('Fib Levels', 'level10', 'Level 10', 1.786, undefined, 0.001),
            PG('Fib Levels', 'enabled11', '2.0 on', true), PG('Fib Levels', 'level11', 'Level 11', 2.0, undefined, 0.001)];

export function fibCircDraw(ctx: CanvasRenderingContext2D, o: any, yy: (v: number) => number, pw: number, i0: number, i1: number, xOf: (i: number) => number, bw: number, ph: number) {
    // fibcz computes straight into o.res (no { g } wrapper like the Gann boxes), so read it there
    const g = o.res; if (!g || !g.ok || !g.meta) return;
    const m = g.meta, p = o.inst.params || {};
    const ts = Math.max(8, Math.round(Number(p.textSize) || 12));
    const setup = String(p.setup || 'Show') !== 'Hide';
    const lab = String(p.labels || 'All');
    const LFT = lab === 'Left' || lab === 'All', RGT = lab === 'Right' || lab === 'All';
    const AQUA = '#00FFFF', YEL = '#FFEB3B';
    const DCOL = ['#87CEEB', '#4682B4', '#32CD32', '#FFD700', '#FF8C00', '#DC143C', '#87CEEB', '#4682B4', '#32CD32', '#FFD700', '#FF8C00', '#DC143C'];
    const seg = (x1: number, y1: number, x2: number, y2: number, col: string, dash: number[], w: number, alpha = 1) => {
        const a = xOf(x1), b2 = xOf(x2), c = yy(y1), d = yy(y2);
        if (![a, b2, c, d].every(isFinite)) return;
        ctx.globalAlpha = alpha; ctx.setLineDash(dash); ctx.strokeStyle = col; ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(a, c); ctx.lineTo(b2, d); ctx.stroke();
        ctx.setLineDash([]); ctx.globalAlpha = 1;
    };
    const txt = (bar: number, v: number, str: string, col: string, size: number, align: 'center' | 'right') => {
        const x = xOf(bar), y = yy(v); if (!isFinite(x) || !isFinite(y) || x < -120 || x > pw + 120) return;
        ctx.font = size + 'px ui-sans-serif,system-ui,sans-serif'; ctx.textAlign = align; ctx.textBaseline = 'middle';
        ctx.fillStyle = col; ctx.fillText(str, x, y);
    };
    if (setup) {
        seg(m.aI, m.aP, m.bI, m.bP, AQUA, [2, 3], 3, 0.9);
        txt(m.aI, m.aP, 'A', AQUA, ts, 'center');
        txt(m.bI, m.bP, 'B', AQUA, ts, 'center');
        seg(m.aI, m.aP, m.cI, m.cP, AQUA, [2, 3], 2, 0.6);
        seg(m.bI, m.bP, m.cI, m.cP, AQUA, [2, 3], 2, 0.6);
    }
    {
        const x = xOf(m.cI), y = yy(m.cP);
        if (isFinite(x) && isFinite(y)) {
            ctx.strokeStyle = AQUA; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, ts * 0.62, 0, Math.PI * 2); ctx.stroke();
            ctx.font = ts + 'px ui-sans-serif,system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = YEL; ctx.fillText(String(m.cen), x, y);
        }
    }
    const fmt = (v: number) => { const r = Math.round(v * 1000) / 1000; return r % 1 === 0 ? r.toFixed(2) : String(r); };
    for (let i = 0; i < m.levels.length; i++) {
        if (!m.on[i]) continue;
        const col = (o.inst.colors && o.inst.colors['u' + i]) || DCOL[i] || '#87CEEB';
        const up = (g['u' + i] || [])[m.bI], lo = (g['l' + i] || [])[m.bI];
        if (LFT && up != null && lo != null && up !== lo) { txt(m.bI, up, fmt(m.levels[i]), col, ts, 'right'); txt(m.bI, lo, fmt(m.levels[i]), col, ts, 'right'); }
        if (RGT && up == null && lo == null) txt(m.bI, m.cP, fmt(m.levels[i]), col, ts, 'center');
    }
    // where a circle closes the source drops one label at the centre price, on the bar where the value turns na
    if (lab !== 'None') {
        for (let i = 0; i < m.levels.length; i++) {
            if (!m.on[i]) continue;
            const u = g['u' + i] || [];
            for (let k = m.aI + 1; k < u.length; k++) {
                if (u[k] == null && u[k - 1] != null) {
                    const col = (o.inst.colors && o.inst.colors['u' + i]) || DCOL[i] || '#87CEEB';
                    txt(k, m.cP, '  ' + fmt(m.levels[i]), col, ts, 'center');
                    break;
                }
            }
        }
    }
    // its Info table: two cells top right, the centre letter and the resolved formula
    if (String(p.info || 'Show') !== 'Hide') {
        const c1 = String(m.cen), c2 = String(m.modeName || '');
        ctx.font = ts + 'px ui-sans-serif,system-ui,sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
        const w1 = ctx.measureText(c1).width + 16, w2 = ctx.measureText(c2).width + 16, h = ts + 8;
        const x2 = pw - 8, x1 = x2 - w2, x0 = x1 - w1, y0 = 8;
        ctx.fillStyle = 'rgba(0,0,255,0.35)'; ctx.fillRect(x0, y0, w1 + w2, h);
        ctx.strokeStyle = 'rgba(192,192,192,0.15)'; ctx.lineWidth = 1; ctx.strokeRect(x0 + 0.5, y0 + 0.5, w1 + w2 - 1, h - 1);
        ctx.fillStyle = '#FFFFFF'; ctx.fillText(c1, x0 + w1 / 2, y0 + h / 2); ctx.fillText(c2, x1 + w2 / 2, y0 + h / 2);
    }
}
