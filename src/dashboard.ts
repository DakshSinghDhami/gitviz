/* ════════════════════════════════════════
   Dashboard Rendering
   ════════════════════════════════════════ */

import type { GitHubUser, GitHubRepo, GitHubEvent } from './api';
import {
  renderLanguagesChart,
  renderReposChart,
  renderActivityChart,
  buildHeatmapGrid,
} from './charts';

/* ── DOM refs ── */
const $ = (sel: string) => document.querySelector(sel);
const profileHeader = $('#profile-header') as HTMLElement;
const statRepos = $('#stat-repos') as HTMLElement;
const statStars = $('#stat-stars') as HTMLElement;
const statForks = $('#stat-forks') as HTMLElement;
const statFollowers = $('#stat-followers') as HTMLElement;
const languagesCanvas = $('#languages-chart') as HTMLCanvasElement;
const reposCanvas = $('#repos-chart') as HTMLCanvasElement;
const activityCanvas = $('#activity-chart') as HTMLCanvasElement;
const heatmapContainer = $('#heatmap-container') as HTMLElement;

/* ── Animated counter ── */
function animateCounter(el: HTMLElement, target: number, duration = 1200): void {
  const start = performance.now();
  const initial = 0;

  function update(now: number) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    // Ease-out cubic
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.floor(initial + (target - initial) * eased);
    el.textContent = current.toLocaleString();
    if (progress < 1) {
      requestAnimationFrame(update);
    } else {
      el.textContent = target.toLocaleString();
    }
  }

  requestAnimationFrame(update);
}

/* ── Profile header ── */
function renderProfileHeader(user: GitHubUser): void {
  const joined = new Date(user.created_at).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
  });

  const meta: string[] = [];
  if (user.location) meta.push(`📍 ${user.location}`);
  if (user.company) meta.push(`💼 ${user.company}`);
  meta.push(`📅 Joined ${joined}`);

  profileHeader.innerHTML = `
    <img class="profile-avatar" src="${user.avatar_url}" alt="${user.login}" loading="lazy" />
    <div class="profile-info">
      <div class="profile-name">${user.name ?? user.login}</div>
      <div class="profile-username">
        <a href="${user.html_url}" target="_blank" rel="noopener">@${user.login}</a>
      </div>
      ${user.bio ? `<div class="profile-bio">${user.bio}</div>` : ''}
      <div class="profile-meta">
        ${meta.map((m) => `<span>${m}</span>`).join('')}
      </div>
    </div>
  `;
}

/* ── Stats update ── */
function renderStats(
  repos: GitHubRepo[],
  user: GitHubUser
): void {
  const totalStars = repos.reduce((sum, r) => sum + r.stargazers_count, 0);
  const totalForks = repos.reduce((sum, r) => sum + r.forks_count, 0);

  animateCounter(statRepos, user.public_repos);
  animateCounter(statStars, totalStars);
  animateCounter(statForks, totalForks);
  animateCounter(statFollowers, user.followers);
}

/* ── Full dashboard render ── */
let chartInstances: { destroy?: () => void }[] = [];

export function renderDashboard(
  user: GitHubUser,
  repos: GitHubRepo[],
  events: GitHubEvent[]
): void {
  // Cleanup old charts
  for (const c of chartInstances) {
    c.destroy?.();
  }
  chartInstances = [];

  renderProfileHeader(user);
  renderStats(repos, user);

  // Languages donut
  const langChart = renderLanguagesChart(languagesCanvas, repos);
  if (langChart) chartInstances.push(langChart);

  // Top repos bar
  const reposChart = renderReposChart(reposCanvas, repos);
  if (reposChart) chartInstances.push(reposChart);

  // Activity timeline
  const activityChart = renderActivityChart(activityCanvas, events);
  if (activityChart) chartInstances.push(activityChart);

  // Heatmap
  buildHeatmapGrid(heatmapContainer, events);
}

/* ── Show skeleton / loading ── */
export function showSkeleton(): void {
  profileHeader.innerHTML = `
    <div class="skeleton skeleton-avatar"></div>
    <div style="flex:1">
      <div class="skeleton skeleton-text" style="width:40%"></div>
      <div class="skeleton skeleton-text-sm" style="width:30%"></div>
      <div class="skeleton skeleton-text-sm" style="width:60%"></div>
    </div>
  `;

  const statCards = document.querySelectorAll('.stat-card');
  statCards.forEach((card) => {
    const val = card.querySelector('.stat-value')!;
    val.innerHTML = `<span class="skeleton" style="display:inline-block;width:60px;height:32px"></span>`;
  });
}

/* ── Clear dashboard ── */
export function clearDashboard(): void {
  for (const c of chartInstances) {
    c.destroy?.();
  }
  chartInstances = [];
  profileHeader.innerHTML = '';
  statRepos.textContent = '0';
  statStars.textContent = '0';
  statForks.textContent = '0';
  statFollowers.textContent = '0';
  heatmapContainer.innerHTML = '';
}
