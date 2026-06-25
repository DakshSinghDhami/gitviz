/* ════════════════════════════════════════
   Chart Rendering (Chart.js + custom heatmap)
   ════════════════════════════════════════ */

import Chart from 'chart.js/auto';
import type { GitHubRepo, GitHubEvent } from './api';

Chart.defaults.color = '#8888bb';
Chart.defaults.borderColor = 'rgba(255,255,255,0.06)';
Chart.defaults.font.family = "'Inter', system-ui, sans-serif";

/* ══════════════════════════════════════════════
   LANGUAGE DONUT CHART
   ══════════════════════════════════════════════ */

const LANGUAGE_COLORS: Record<string, string> = {
  JavaScript: '#f7df1e', TypeScript: '#3178c6', Python: '#3572a5',
  Go: '#00add8', Rust: '#dea584', Java: '#b07219',
  'C++': '#f34b7d', C: '#555555', 'C#': '#178600',
  Ruby: '#701516', PHP: '#4f5d95', Swift: '#ffac45',
  Kotlin: '#a97bff', Dart: '#00b4ab', Scala: '#c22d40',
  Shell: '#89e051', HTML: '#e34c26', CSS: '#563d7c',
};

const FALLBACK_COLORS = ['#10b981','#06b6d4','#8b5cf6','#f59e0b','#ef4444','#ec4899','#14b8a6','#f97316'];

function getLangColor(lang: string): string {
  return LANGUAGE_COLORS[lang] ?? FALLBACK_COLORS[lang.length % FALLBACK_COLORS.length];
}

export function renderLanguagesChart(canvas: HTMLCanvasElement, repos: GitHubRepo[]): Chart | null {
  const langMap = new Map<string, number>();
  for (const repo of repos) {
    if (repo.language && !repo.fork) {
      langMap.set(repo.language, (langMap.get(repo.language) ?? 0) + 1);
    }
  }
  const sorted = [...langMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  if (sorted.length === 0) return null;
  const labels = sorted.map(([l]) => l);
  const data = sorted.map(([, c]) => c);
  const colors = sorted.map(([l]) => getLangColor(l));

  return new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data, backgroundColor: colors, borderColor: 'rgba(10,10,26,0.8)',
        borderWidth: 2, hoverOffset: 8,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '60%',
      plugins: {
        legend: { position: 'right', labels: { padding: 12, usePointStyle: true, pointStyle: 'circle', font: { size: 11 } } },
        tooltip: {
          backgroundColor: 'rgba(10,10,26,0.9)', titleColor: '#eeeef5', bodyColor: '#8888bb',
          borderColor: 'rgba(255,255,255,0.06)', borderWidth: 1, cornerRadius: 8,
          callbacks: { label: (ctx) => {
            const total = (ctx.dataset.data as number[]).reduce((a, b) => a + b, 0);
            const pct = ((ctx.parsed / total) * 100).toFixed(1);
            return ` ${ctx.label}: ${ctx.parsed} repos (${pct}%)`;
          }},
        },
      },
    },
  });
}

export function renderReposChart(canvas: HTMLCanvasElement, repos: GitHubRepo[]): Chart | null {
  const top = repos.filter((r) => !r.fork).slice(0, 10).reverse();
  if (top.length === 0) return null;
  const labels = top.map((r) => r.name);
  const stars = top.map((r) => r.stargazers_count);
  const forks = top.map((r) => r.forks_count);
  const colors = top.map((_, i) => `rgba(16, 185, 129, ${0.4 + (i / top.length) * 0.6})`);
  const borderColors = top.map((_, i) => `rgba(16, 185, 129, ${0.6 + (i / top.length) * 0.4})`);

  return new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Stars', data: stars, backgroundColor: colors, borderColor: borderColors, borderWidth: 1, borderRadius: 4 },
        { label: 'Forks', data: forks, backgroundColor: 'rgba(96, 165, 250, 0.5)', borderColor: 'rgba(96, 165, 250, 0.8)', borderWidth: 1, borderRadius: 4 },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false, indexAxis: 'y',
      plugins: {
        legend: { display: true, position: 'top', labels: { usePointStyle: true, font: { size: 11 } } },
        tooltip: { backgroundColor: 'rgba(10,10,26,0.9)', titleColor: '#eeeef5', bodyColor: '#8888bb', borderColor: 'rgba(255,255,255,0.06)', borderWidth: 1, cornerRadius: 8 },
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { font: { size: 10 } } },
        y: { grid: { display: false }, ticks: { font: { size: 10 } } },
      },
    },
  });
}

export function renderActivityChart(canvas: HTMLCanvasElement, events: GitHubEvent[]): Chart | null {
  if (events.length === 0) return null;
  const now = new Date();
  const dayMap = new Map<string, number>();
  for (let i = 0; i < 30; i++) {
    const d = new Date(now); d.setDate(d.getDate() - i);
    dayMap.set(d.toISOString().slice(0, 10), 0);
  }
  for (const ev of events) {
    const key = ev.created_at.slice(0, 10);
    if (dayMap.has(key)) dayMap.set(key, (dayMap.get(key) ?? 0) + 1);
  }
  const entries = [...dayMap.entries()].reverse();
  const labels = entries.map(([d]) => { const p = d.split('-'); return `${p[1]}/${p[2]}`; });
  const data = entries.map(([, c]) => c);

  return new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Events', data,
        borderColor: '#10b981',
        backgroundColor: (ctx) => {
          if (!ctx.chart.chartArea) return 'rgba(16,185,129,0.05)';
          const c = ctx.chart.ctx; const ca = ctx.chart.chartArea;
          const g = c.createLinearGradient(0, ca.top, 0, ca.bottom);
          g.addColorStop(0, 'rgba(16,185,129,0.25)'); g.addColorStop(1, 'rgba(16,185,129,0.01)');
          return g;
        },
        fill: true, tension: 0.35, pointRadius: 3, pointHoverRadius: 6,
        pointBackgroundColor: '#10b981', pointBorderColor: '#06060f', pointBorderWidth: 2, borderWidth: 2,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { backgroundColor: 'rgba(10,10,26,0.9)', titleColor: '#eeeef5', bodyColor: '#8888bb', borderColor: 'rgba(255,255,255,0.06)', borderWidth: 1, cornerRadius: 8 } },
      scales: {
        x: { grid: { display: false }, ticks: { font: { size: 9 }, maxTicksLimit: 10, color: '#555577' } },
        y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { font: { size: 9 }, precision: 0, color: '#555577' } },
      },
      interaction: { intersect: false, mode: 'index' },
    },
  });
}

export interface DayData {
  date: string;
  count: number;
}

export function buildHeatmapGrid(container: HTMLElement, events: GitHubEvent[]): void {
  const dayCount = new Map<string, number>();
  for (const ev of events) {
    const key = ev.created_at.slice(0, 10);
    dayCount.set(key, (dayCount.get(key) ?? 0) + 1);
  }
  const now = new Date();
  const cells: { date: string; count: number; dayOfWeek: number }[] = [];
  const start = new Date(now); start.setDate(start.getDate() - 140);
  start.setDate(start.getDate() - start.getDay());
  const maxCount = Math.max(1, ...Array.from(dayCount.values()));
  const cursor = new Date(start);
  while (cursor <= now) {
    const key = cursor.toISOString().slice(0, 10);
    cells.push({ date: key, count: dayCount.get(key) ?? 0, dayOfWeek: cursor.getDay() });
    cursor.setDate(cursor.getDate() + 1);
  }
  const weeks: typeof cells[] = [];
  let currentWeek: typeof cells = [];
  for (const cell of cells) {
    currentWeek.push(cell);
    if (cell.dayOfWeek === 6) { weeks.push(currentWeek); currentWeek = []; }
  }
  if (currentWeek.length > 0) weeks.push(currentWeek);
  const wrapper = document.createElement('div');
  wrapper.className = 'heatmap-wrapper';
  const monthLabels = document.createElement('div');
  monthLabels.className = 'heatmap-labels';
  const months: string[] = [];
  let lastMonth = '';
  for (let w = 0; w < weeks.length; w++) {
    const firstDay = weeks[w][0]?.date;
    if (firstDay) {
      const month = new Date(firstDay).toLocaleString('en-US', { month: 'short' });
      month !== lastMonth ? (months.push(month), lastMonth = month) : months.push('');
    }
  }
  monthLabels.textContent = months.join('  ');
  wrapper.appendChild(monthLabels);
  const grid = document.createElement('div');
  grid.className = 'heatmap-grid';
  for (const week of weeks) {
    for (let d = 0; d < 7; d++) {
      const cell = week.find((c) => c.dayOfWeek === d);
      if (cell) {
        const div = document.createElement('div'); div.className = 'heatmap-cell';
        const intensity = cell.count / maxCount;
        if (cell.count === 0) div.style.background = 'rgba(255,255,255,0.04)';
        else {
          const r = Math.round(16 + intensity * 6);
          const g = Math.round(185 - (1 - intensity) * 80);
          const b = Math.round(129 - (1 - intensity) * 40);
          div.style.background = `rgba(${r}, ${g}, ${b}, ${0.2 + intensity * 0.8})`;
        }
        div.title = `${cell.date}: ${cell.count} events`;
        grid.appendChild(div);
      } else {
        const empty = document.createElement('div'); empty.className = 'heatmap-cell';
        empty.style.background = 'transparent'; grid.appendChild(empty);
      }
    }
  }
  wrapper.appendChild(grid);
  const legend = document.createElement('div');
  legend.className = 'heatmap-legend';
  legend.innerHTML = `Less <span class="legend-cell" style="background:rgba(255,255,255,0.04)"></span><span class="legend-cell" style="background:rgba(16,185,129,0.25)"></span><span class="legend-cell" style="background:rgba(16,185,129,0.5)"></span><span class="legend-cell" style="background:rgba(16,185,129,0.75)"></span><span class="legend-cell" style="background:rgba(16,185,129,1)"></span> More`;
  wrapper.appendChild(legend);
  container.innerHTML = '';
  container.appendChild(wrapper);
}
