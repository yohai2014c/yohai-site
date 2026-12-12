/**
 * Yohai Is a Dev
 * About page: text comes from the site_content table (key "about") and can be
 * edited by admins in Admin Panel > Settings. Until someone saves text there,
 * or if the table is not set up yet, the page keeps the wording written in
 * index.html.
 */

import { getSupabase } from './supabase-client.js';

const ABOUT_KEY = 'about';

export async function fetchAboutContent() {
  const { data, error } = await getSupabase()
    .from('site_content')
    .select('title, body, updated_at')
    .eq('key', ABOUT_KEY)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export function renderAbout(content) {
  const card = document.getElementById('about-content');
  if (!card) return;

  const title = (content?.title || '').trim();
  const body = (content?.body || '').trim();
  if (!title && !body) return;

  card.replaceChildren();

  const heading = document.createElement('h2');
  heading.textContent = title || 'The Platform';
  heading.dir = 'auto';
  card.appendChild(heading);

  body.split(/\n{2,}/).forEach((block) => {
    const text = block.trim();
    if (!text) return;
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    paragraph.dir = 'auto';
    paragraph.className = 'about-paragraph';
    card.appendChild(paragraph);
  });
}

export async function loadAbout() {
  try {
    renderAbout(await fetchAboutContent());
  } catch (error) {
    // Table missing or offline: keep the text from index.html.
    console.warn('About content not loaded:', error.message || error);
  }
}

export function initializeAbout() {
  loadAbout();
}
