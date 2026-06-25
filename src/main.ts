/* ════════════════════════════════════════
   GitViz — Entry Point
   ════════════════════════════════════════ */

import './style.css';
import { fetchAllUserData } from './api';
import { renderDashboard, showSkeleton, clearDashboard } from './dashboard';

/* ── DOM refs ── */
const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

const searchForm = $('#search-form') as HTMLFormElement;
const usernameInput = $('#username-input') as HTMLInputElement;
const searchBtn = $('#search-btn') as HTMLButtonElement;
const errorMsg = $('#error-message') as HTMLElement;
const loadingOverlay = $('#loading-overlay') as HTMLElement;
const dashboard = $('#dashboard') as HTMLElement;
const hintBtns = document.querySelectorAll('.hint-btn');

/* ── State ── */
let isFetching = false;

/* ── Error display ── */
function showError(msg: string): void {
  errorMsg.textContent = msg;
  errorMsg.classList.remove('hidden');
  setTimeout(() => errorMsg.classList.add('hidden'), 5000);
}

/* ── Loading overlay ── */
function showLoading(show: boolean): void {
  loadingOverlay.classList.toggle('hidden', !show);
}

/* ── Main fetch + render ── */
async function loadProfile(username: string): Promise<void> {
  if (isFetching) return;
  isFetching = true;

  const trimmed = username.trim();
  if (!trimmed) {
    showError('Please enter a GitHub username');
    isFetching = false;
    return;
  }

  // Reset UI
  errorMsg.classList.add('hidden');
  dashboard.classList.add('hidden');
  showLoading(true);
  showSkeleton();

  try {
    const data = await fetchAllUserData(trimmed);
    dashboard.classList.remove('hidden');
    renderDashboard(data.user, data.repos, data.events);
    // Scroll to dashboard
    setTimeout(() => {
      dashboard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  } catch (err) {
    showError(err instanceof Error ? err.message : 'An unexpected error occurred');
    dashboard.classList.add('hidden');
  } finally {
    showLoading(false);
    isFetching = false;
  }
}

/* ── Event listeners ── */

searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  loadProfile(usernameInput.value);
});

hintBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const username = (btn as HTMLElement).dataset.username ?? '';
    usernameInput.value = username;
    loadProfile(username);
  });
});

// Allow Enter key
usernameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    loadProfile(usernameInput.value);
  }
});

/* ── Load default profile on mount ── */
const DEFAULT_USER = 'torvalds';
usernameInput.value = DEFAULT_USER;
loadProfile(DEFAULT_USER);
