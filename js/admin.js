
/**
 * Yohai Is a Dev
 * Admin Dashboard
 *
 * Database columns used here match supabase-setup.sql:
 * - projects: id, title, description, url, created_by, created_at
 * - community_posts: id, body, author_id, created_at
 * - site_links: id, title, description, url, created_by, created_at
 * - profiles: id, username, role, is_banned, created_at
 */

import { getSupabase } from './supabase-client.js';
import { getAuthState } from './auth.js';
import { showToast } from './notifications.js';
import { loadProjects } from './projects.js';
import { loadCommunityPosts } from './community.js';
import { fetchAboutContent, loadAbout } from './about.js';

let adminInitialized = false;
let activeRequests = new Set();

function element(id) {
  return document.getElementById(id);
}

function setText(id, value) {
  const target = element(id);
  if (target) target.textContent = String(value ?? '');
}

function showLoading(container, message = 'Loading...') {
  if (!container) return;
  container.replaceChildren();
  const status = document.createElement('p');
  status.className = 'empty-state';
  status.textContent = message;
  container.appendChild(status);
}

function showEmpty(container, message) {
  if (!container) return;
  container.replaceChildren();
  const empty = document.createElement('p');
  empty.className = 'empty-state';
  empty.textContent = message;
  container.appendChild(empty);
}

function makeText(tag, value, className = '') {
  const node = document.createElement(tag);
  node.textContent = String(value ?? '');
  if (className) node.className = className;
  return node;
}

function makeButton(label, onClick, className = '') {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  if (className) button.className = className;
  button.addEventListener('click', onClick);
  return button;
}

/**
 * Turn an admin list row into a small edit form.
 * fields: [{ name, label, value, multiline, max, type }]
 * onSave(values) saves and returns when done; it should throw on failure.
 * onCancel() puts the row back.
 */
function openRowEditor(row, fields, onSave, onCancel) {
  const form = document.createElement('form');
  form.className = 'admin-edit-form';

  const inputs = {};
  fields.forEach((field, index) => {
    const label = document.createElement('label');
    label.className = 'form-label';
    label.textContent = field.label;

    const input = document.createElement(field.multiline ? 'textarea' : 'input');
    input.className = field.multiline ? 'form-textarea' : 'form-input';
    if (!field.multiline) input.type = field.type || 'text';
    if (field.max) input.maxLength = field.max;
    input.value = field.value || '';
    input.required = field.required !== false;
    input.dir = 'auto';
    input.id = `edit-${field.name}-${index}-${Math.random().toString(36).slice(2, 7)}`;
    label.htmlFor = input.id;

    inputs[field.name] = input;
    form.append(label, input);
  });

  const actions = document.createElement('div');
  actions.className = 'admin-edit-actions';

  const save = document.createElement('button');
  save.type = 'submit';
  save.className = 'btn btn-primary btn-sm';
  save.textContent = 'Save';

  const cancel = makeButton('Cancel', onCancel, 'btn btn-ghost btn-sm');

  actions.append(save, cancel);
  form.appendChild(actions);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const values = {};
    Object.entries(inputs).forEach(([name, input]) => {
      values[name] = input.value.trim();
    });

    save.disabled = true;
    save.textContent = 'Saving...';
    try {
      await onSave(values);
    } catch (error) {
      console.error('Admin edit failed:', error);
      showToast(error.message || 'Could not save the change.', 'error');
      save.disabled = false;
      save.textContent = 'Save';
    }
  });

  row.replaceChildren(form);
  Object.values(inputs)[0]?.focus();
}

function requireStaff() {
  const auth = getAuthState();

  if (!auth?.isStaff) {
    showToast('Admin access required.', 'error');
    return false;
  }

  return true;
}

function setBusy(key, busy) {
  if (busy) activeRequests.add(key);
  else activeRequests.delete(key);
}

function isBusy(key) {
  return activeRequests.has(key);
}

export function switchAdminTab(tabName) {
  if (!requireStaff()) return;

  document.querySelectorAll('[data-admin-tab]').forEach((button) => {
    const active = button.dataset.adminTab === tabName;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
  });

  document.querySelectorAll('.admin-tab-panel').forEach((panel) => {
    const active = panel.id === `admin-tab-${tabName}`;
    panel.hidden = !active;
    panel.classList.toggle('active', active);
  });

  if (tabName === 'overview') refreshAdminDashboard();
  if (tabName === 'projects') loadAdminProjects();
  if (tabName === 'users') loadAdminUsers();
  if (tabName === 'posts') loadAdminPosts();
  if (tabName === 'messages') loadContactMessages();
  if (tabName === 'settings') loadGlobalSiteSettings();
}

export async function refreshAdminDashboard() {
  if (!requireStaff()) return;

  try {
    const supabase = getSupabase();
    const [users, projects, posts] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('projects').select('id', { count: 'exact', head: true }),
      supabase.from('community_posts').select('id', { count: 'exact', head: true })
    ]);

    const firstError = users.error || projects.error || posts.error;
    if (firstError) throw firstError;

    setText('admin-total-users', users.count ?? 0);
    setText('admin-total-projects', projects.count ?? 0);
    setText('admin-total-posts', posts.count ?? 0);
  } catch (error) {
    console.error('Admin dashboard error:', error);
    showToast(error.message || 'Could not load dashboard statistics.', 'error');
  }
}

export async function loadAdminProjects() {
  if (!requireStaff()) return;

  const container = element('admin-projects-list');
  if (!container) return;

  showLoading(container);

  try {
    const { data, error } = await getSupabase()
      .from('projects')
      .select('id, title, description, url, created_by, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;

    if (!data?.length) {
      showEmpty(container, 'No projects have been published yet.');
      return;
    }

    container.replaceChildren();

    data.forEach((project) => {
      const row = document.createElement('div');
      row.className = 'admin-list-row';

      const details = document.createElement('div');
      details.append(
        makeText('strong', project.title || 'Untitled project'),
        makeText('span', project.description || 'No description provided.')
      );

      if (project.url) {
        const link = document.createElement('a');
        link.href = project.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Open project';
        details.appendChild(link);
      }

      const deleteButton = makeButton('Delete', async () => {
        const confirmed = window.confirm(
          `Delete "${project.title || 'this project'}"? This cannot be undone.`
        );
        if (!confirmed) return;

        deleteButton.disabled = true;
        try {
          const { error: deleteError } = await getSupabase()
            .from('projects')
            .delete()
            .eq('id', project.id);

          if (deleteError) throw deleteError;

          showToast('Project deleted.', 'success');
          await Promise.all([
            loadAdminProjects(),
            loadProjects(),
            refreshAdminDashboard()
          ]);
        } catch (error) {
          console.error('Project deletion failed:', error);
          showToast(error.message || 'Could not delete project.', 'error');
          deleteButton.disabled = false;
        }
      });

      const editButton = makeButton('Edit', () => {
        openRowEditor(
          row,
          [
            { name: 'title', label: 'Title', value: project.title, max: 120 },
            { name: 'description', label: 'Description', value: project.description, multiline: true, max: 1000 },
            { name: 'url', label: 'Address', value: project.url, type: 'url', max: 500 }
          ],
          async (values) => {
            if (!/^https?:\/\//i.test(values.url)) {
              throw new Error('The address must start with http:// or https://');
            }
            const { error: updateError } = await getSupabase()
              .from('projects')
              .update(values)
              .eq('id', project.id);
            if (updateError) throw updateError;

            showToast('Project updated.', 'success');
            await Promise.all([loadAdminProjects(), loadProjects()]);
          },
          () => loadAdminProjects()
        );
      });

      const buttons = document.createElement('div');
      buttons.className = 'admin-row-actions';
      buttons.append(editButton, deleteButton);

      row.append(details, buttons);
      container.appendChild(row);
    });
  } catch (error) {
    console.error('Admin projects error:', error);
    showEmpty(container, error.message || 'Could not load admin projects.');
    showToast(error.message || 'Could not load admin projects.', 'error');
  }
}

export async function loadAdminUsers() {
  if (!requireStaff()) return;

  const container = element('admin-users-list');
  if (!container) return;

  showLoading(container);

  try {
    const { data, error } = await getSupabase()
      .from('profiles')
      .select('id, username, role, is_banned, created_at')
      .order('username', { ascending: true });

    if (error) throw error;

    if (!data?.length) {
      showEmpty(container, 'No users found.');
      return;
    }

    container.replaceChildren();

    data.forEach((user) => {
      const row = document.createElement('div');
      row.className = 'admin-list-row';

      const details = document.createElement('div');
      details.append(
        makeText('strong', user.username || 'Unnamed user'),
        makeText(
          'span',
          `${user.role || 'user'}${user.is_banned ? ' · Banned' : ''}`
        )
      );
      row.appendChild(details);

      const auth = getAuthState();

      // The owner manages everyone except the owner. An admin can promote and
      // ban regular users; admins and the owner are out of an admin's reach.
      // The database enforces the same rules (supabase/07_admin_permissions.sql).
      const canManage =
        user.role !== 'owner' &&
        user.id !== auth.user?.id &&
        (auth.isOwner || user.role === 'user');

      if (canManage) {
        const roleButton = makeButton(
          user.role === 'admin' ? 'Remove admin' : 'Make admin',
          async () => {
            if (user.role === 'user' && !window.confirm(
              `Make ${user.username || 'this user'} an admin? Admins can edit and delete content and ban users.`
            )) return;

            const changed = await callManageAdmin(
              user.id,
              user.role !== 'admin'
            );
            if (changed) await loadAdminUsers();
          }
        );
        row.appendChild(roleButton);

        const banButton = makeButton(
          user.is_banned ? 'Unban user' : 'Ban user',
          async () => {
            const action = user.is_banned ? 'unban' : 'ban';
            const confirmed = window.confirm(
              `${action === 'ban' ? 'Ban' : 'Unban'} ${user.username || 'this user'}?`
            );
            if (!confirmed) return;

            const changed = await callManageBan(user.id, !user.is_banned);
            if (changed) await loadAdminUsers();
          }
        );
        row.appendChild(banButton);
      }

      container.appendChild(row);
    });
  } catch (error) {
    console.error('Admin users error:', error);
    showEmpty(container, error.message || 'Could not load users.');
    showToast(error.message || 'Could not load users.', 'error');
  }
}

export async function callManageAdmin(targetUserId, makeAdmin) {
  if (!requireStaff()) return false;

  if (isBusy(`role:${targetUserId}`)) return false;
  setBusy(`role:${targetUserId}`, true);

  try {
    const { error } = await getSupabase().rpc('manage_admin', {
      target_user: targetUserId,
      make_admin: Boolean(makeAdmin)
    });

    if (error) throw error;

    showToast(
      makeAdmin ? 'Administrator added.' : 'Administrator removed.',
      'success'
    );
    return true;
  } catch (error) {
    console.error('Admin role update failed:', error);
    showToast(error.message || 'Could not update user role.', 'error');
    return false;
  } finally {
    setBusy(`role:${targetUserId}`, false);
  }
}

export async function callManageBan(targetUserId, ban) {
  if (!requireStaff()) return false;

  if (isBusy(`ban:${targetUserId}`)) return false;
  setBusy(`ban:${targetUserId}`, true);

  try {
    const { error } = await getSupabase().rpc('manage_ban', {
      target_user: targetUserId,
      ban: Boolean(ban)
    });

    if (error) throw error;

    showToast(ban ? 'User banned.' : 'User unbanned.', 'success');
    return true;
  } catch (error) {
    console.error('User ban update failed:', error);
    showToast(error.message || 'Could not update user status.', 'error');
    return false;
  } finally {
    setBusy(`ban:${targetUserId}`, false);
  }
}

export async function loadAdminPosts() {
  if (!requireStaff()) return;

  const container = element('admin-posts-list');
  if (!container) return;

  showLoading(container);

  try {
    const { data, error } = await getSupabase()
      .from('community_posts')
      .select('id, body, author_id, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;

    if (!data?.length) {
      showEmpty(container, 'No community posts yet.');
      return;
    }

    container.replaceChildren();

    data.forEach((post) => {
      const row = document.createElement('div');
      row.className = 'admin-list-row';

      const details = document.createElement('div');
      details.append(
        makeText('p', post.body || ''),
        makeText(
          'small',
          post.created_at
            ? new Date(post.created_at).toLocaleString()
            : ''
        )
      );

      const deleteButton = makeButton('Delete', async () => {
        if (!window.confirm('Delete this community post?')) return;

        deleteButton.disabled = true;
        try {
          const { error: deleteError } = await getSupabase()
            .from('community_posts')
            .delete()
            .eq('id', post.id);

          if (deleteError) throw deleteError;

          showToast('Post deleted.', 'success');
          await Promise.all([
            loadAdminPosts(),
            loadCommunityPosts(),
            refreshAdminDashboard()
          ]);
        } catch (error) {
          console.error('Post deletion failed:', error);
          showToast(error.message || 'Could not delete post.', 'error');
          deleteButton.disabled = false;
        }
      });

      const editButton = makeButton('Edit', () => {
        openRowEditor(
          row,
          [{ name: 'body', label: 'Post text', value: post.body, multiline: true, max: 1000 }],
          async (values) => {
            const { error: updateError } = await getSupabase()
              .from('community_posts')
              .update({ body: values.body })
              .eq('id', post.id);
            if (updateError) throw updateError;

            showToast('Post updated.', 'success');
            await Promise.all([loadAdminPosts(), loadCommunityPosts()]);
          },
          () => loadAdminPosts()
        );
      });

      const buttons = document.createElement('div');
      buttons.className = 'admin-row-actions';
      buttons.append(editButton, deleteButton);

      row.append(details, buttons);
      container.appendChild(row);
    });
  } catch (error) {
    console.error('Admin posts error:', error);
    showEmpty(container, error.message || 'Could not load admin posts.');
    showToast(error.message || 'Could not load admin posts.', 'error');
  }
}

export async function loadGlobalSiteSettings() {
  if (!requireStaff()) return;

  try {
    const { data, error } = await getSupabase()
      .from('site_links')
      .select('id, title, description')
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    // Keep the existing form IDs, but map them to the real DB column names.
    const titleInput = element('site-title-input');
    const descriptionInput = element('site-description-input');

    if (titleInput) titleInput.value = data?.title || '';
    if (descriptionInput) descriptionInput.value = data?.description || '';
  } catch (error) {
    console.error('Site settings loading failed:', error);
    showToast(error.message || 'Could not load site settings.', 'error');
  }

  await loadAboutEditor();
}

async function loadAboutEditor() {
  const titleInput = element('about-title-input');
  const bodyInput = element('about-body-input');
  if (!titleInput || !bodyInput) return;

  try {
    const content = await fetchAboutContent();
    titleInput.value = content?.title || '';
    bodyInput.value = content?.body || '';
  } catch (error) {
    // Usually: supabase/07_admin_permissions.sql has not been run yet.
    console.warn('About editor could not load:', error.message || error);
    showToast('About page editor needs supabase/07_admin_permissions.sql to be run.', 'warning', 6000);
  }
}

async function saveAboutContent(event) {
  event.preventDefault();
  if (!requireStaff()) return;

  const title = element('about-title-input')?.value.trim() || '';
  const body = element('about-body-input')?.value.trim() || '';

  if (!title || !body) {
    showToast('Give the About page a heading and some text.', 'warning');
    return;
  }

  const button = element('save-about-btn');
  if (button) button.disabled = true;

  try {
    const { error } = await getSupabase()
      .from('site_content')
      .upsert(
        {
          key: 'about',
          title,
          body,
          updated_by: getAuthState().user?.id ?? null,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'key' }
      );

    if (error) throw error;

    showToast('About page saved.', 'success');
    await loadAbout();
  } catch (error) {
    console.error('About page save failed:', error);
    showToast(error.message || 'Could not save the About page.', 'error');
  } finally {
    if (button) button.disabled = false;
  }
}

async function saveGlobalSiteSettings(event) {
  event.preventDefault();
  if (!requireStaff()) return;

  const title = element('site-title-input')?.value.trim() || '';
  const description =
    element('site-description-input')?.value.trim() || '';

  if (!title) {
    showToast('Site title cannot be empty.', 'warning');
    return;
  }

  try {
    const supabase = getSupabase();
    const { data: existing, error: readError } = await supabase
      .from('site_links')
      .select('id')
      .limit(1)
      .maybeSingle();

    if (readError) throw readError;

    const values = { title, description };
    const result = existing
      ? await supabase.from('site_links').update(values).eq('id', existing.id)
      : await supabase.from('site_links').insert(values);

    if (result.error) throw result.error;

    showToast('Site settings saved.', 'success');
  } catch (error) {
    console.error('Site settings save failed:', error);
    showToast(error.message || 'Could not save site settings.', 'error');
  }
}

export function initializeAdmin() {
  if (adminInitialized) return;
  adminInitialized = true;

  document.querySelectorAll('[data-admin-tab]').forEach((button) => {
    button.addEventListener('click', () => {
      switchAdminTab(button.dataset.adminTab);
    });
  });

  element('site-settings-form')
    ?.addEventListener('submit', saveGlobalSiteSettings);

  element('about-settings-form')
    ?.addEventListener('submit', saveAboutContent);

  element('refresh-contact-messages-btn')
    ?.addEventListener('click', loadContactMessages);

  if (getAuthState()?.isStaff) {
    refreshAdminDashboard();
  }
}


export async function loadContactMessages() {
  if (!requireStaff()) return;

  const container = element('admin-contact-messages-list');
  if (!container) return;
  showLoading(container, 'Loading contact messages...');

  try {
    const { data, error } = await getSupabase()
      .from('contact_messages')
      .select('id, name, email, message, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;
    if (!data?.length) {
      showEmpty(container, 'No contact messages yet.');
      return;
    }

    container.replaceChildren();
    data.forEach((message) => {
      const row = document.createElement('article');
      row.className = 'admin-list-row contact-message-row';

      const details = document.createElement('div');
      details.className = 'contact-message-details';
      details.append(
        makeText('strong', message.name || 'Anonymous'),
        makeText('a', message.email || '', 'contact-message-email'),
        makeText('p', message.message || ''),
        makeText('small', message.created_at ? new Date(message.created_at).toLocaleString() : '')
      );

      const emailLink = details.querySelector('a');
      if (emailLink) {
        emailLink.href = `mailto:${encodeURIComponent(message.email || '')}`;
      }

      const deleteButton = makeButton('Delete', async () => {
        if (!window.confirm('Delete this contact message?')) return;
        deleteButton.disabled = true;
        try {
          const { error: deleteError } = await getSupabase()
            .from('contact_messages')
            .delete()
            .eq('id', message.id);
          if (deleteError) throw deleteError;
          showToast('Message deleted.', 'success');
          await loadContactMessages();
        } catch (error) {
          console.error('Contact message deletion failed:', error);
          showToast(error.message || 'Could not delete message.', 'error');
          deleteButton.disabled = false;
        }
      }, 'btn btn-danger btn-sm');

      row.append(details, deleteButton);
      container.appendChild(row);
    });
  } catch (error) {
    console.error('Contact messages loading failed:', error);
    showEmpty(container, error.message || 'Could not load contact messages.');
    showToast(error.message || 'Could not load contact messages.', 'error');
  }
}
