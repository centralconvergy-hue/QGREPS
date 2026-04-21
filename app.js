/* ═══════════════════════════════════════════════════════
   APP.JS — Convergy Rep Command Center
   Main Router, State Management & Utilities
   ═══════════════════════════════════════════════════════ */

const app = {
  currentPage: 'dashboard',
  sidebarCollapsed: false,

  // ─── Module Registry ─────────────────────────────
  modules: {
    dashboard: { module: () => DashboardModule, title: 'Dashboard' },
    map: { module: () => MapModule, title: 'Mapa de Cobertura' },
    finance: { module: () => FinanceModule, title: 'Gestão Financeira', adminOnly: true },
    training: { module: () => TrainingModule, title: 'Formação' },
    ranking: { module: () => RankingModule, title: 'Ranking' },
    login: { module: () => AuthModule, title: 'Acesso', hideSidebar: true },
  },
  
  user: null,

  // ─── Initialize ──────────────────────────────────
  init() {
    initializeData();
    
    // Check session
    const savedUser = localStorage.getItem('convergy_current_user');
    if (savedUser) {
      this.user = JSON.parse(savedUser);
      this.initUI();
    }

    const hash = window.location.hash.replace('#', '') || 'dashboard';
    this.navigate(hash);
    this.updateNotifBadge();

    // ... event listeners ...
    window.addEventListener('hashchange', () => {
      const page = window.location.hash.replace('#', '') || 'dashboard';
      if (this.modules[page] && page !== this.currentPage) {
        this.navigate(page, false);
      }
    });

    // Check hash on load
    const hash = window.location.hash.replace('#', '');
    if (hash && this.modules[hash]) {
      this.navigate(hash, false);
    }

    console.log('🚀 Convergy Rep Command Center initialized');
  },

  // ─── Navigation ──────────────────────────────────
  navigate(page, updateHash = true) {
    if (!this.modules[page]) page = 'dashboard';

    // Auth Guard
    if (!this.user && page !== 'login') {
      page = 'login';
    }

    // Role Guard
    if (this.user && this.user.role !== 'admin' && this.modules[page].adminOnly) {
      this.showToast('Acesso restrito ao administrador.', 'warning');
      page = 'dashboard';
    }

    this.currentPage = page;
    if (updateHash) window.location.hash = page;

    const config = this.modules[page];
    const sidebar = document.getElementById('sidebar');
    const main = document.getElementById('mainContent');
    
    if (config.hideSidebar) {
      sidebar.style.display = 'none';
      main.style.marginLeft = '0';
      document.getElementById('topbar').style.display = 'none';
    } else {
      sidebar.style.display = 'flex';
      main.style.marginLeft = '';
      document.getElementById('topbar').style.display = 'flex';
    }

    // Update sidebar active
    document.querySelectorAll('.sidebar__link').forEach(link => {
      link.classList.toggle('active', link.dataset.page === page);
    });

    document.getElementById('pageTitle').textContent = config.title;

    const mod = config.module();
    const content = document.getElementById('pageContent');
    content.innerHTML = mod.render();

    if (mod.afterRender) {
      requestAnimationFrame(() => mod.afterRender());
    }
  },

  // Role Swapping for Admins
  switchView(repId) {
    if (!this.user || this.user.role !== 'admin') return;
    const rep = DataStore.getRep(repId);
    this.user = { 
      id: rep.id, 
      name: rep.name, 
      role: 'rep', 
      isAdminShadow: true // Internal flag to show return to admin button
    };
    this.initUI();
    this.navigate('dashboard');
    this.showToast(`Simulando visão de ${rep.name}`, 'info');
  },

  exitShadowView() {
    this.user = JSON.parse(localStorage.getItem('convergy_current_user'));
    this.initUI();
    this.navigate('dashboard');
    this.showToast('Voltando para visão Admin', 'success');
  },

  initUI() {
    if (!this.user) return;

    // Update Topbar
    document.getElementById('userName').textContent = this.user.name;
    document.getElementById('userRole').textContent = this.user.role === 'admin' ? 'Administrador' : 'Representante';
    const avatar = document.getElementById('userAvatar');
    avatar.textContent = this.user.name.split(' ').map(n => n[0]).join('').slice(0, 2);
    avatar.className = `avatar avatar--sm ${this.user.role === 'admin' ? 'avatar--admin' : ''}`;

    // Update Sidebar Navigation
    const nav = document.getElementById('sidebarNav');
    const links = [
      { id: 'dashboard', icon: '📊', label: 'Dashboard' },
      { id: 'map', icon: '🗺️', label: 'Mapa' },
      { id: 'reps', icon: '👥', label: 'Representantes', adminOnly: true },
      { id: 'pipeline', icon: '📈', label: 'Pipeline' },
      { id: 'leads', icon: '📋', label: 'Leads', adminOnly: true },
      { id: 'commissions', icon: '💰', label: 'Comissões' },
      { id: 'finance', icon: '🏛️', label: 'Finanças', adminOnly: true },
      { id: 'training', icon: '🎓', label: 'Formação' },
      { id: 'ranking', icon: '🏆', label: 'Ranking' },
    ];

    nav.innerHTML = links
      .filter(l => !l.adminOnly || this.user.role === 'admin')
      .map(l => `
        <a href="#${l.id}" class="sidebar__link ${this.currentPage === l.id ? 'active' : ''}" data-page="${l.id}" onclick="app.navigate('${l.id}'); return false;">
          <span class="sidebar__icon">${l.icon}</span>
          <span class="sidebar__label">${l.label}</span>
        </a>
      `).join('');

    // Add Exit Shadow button if simulation is active
    if (this.user.isAdminShadow) {
      nav.innerHTML += `
        <div style="padding: var(--sp-4);">
          <button class="btn btn--secondary btn--sm w-full" onclick="app.exitShadowView()">
            ⬅️ Voltar ao Admin
          </button>
        </div>
      `;
    }
  },

  // ─── Sidebar ─────────────────────────────────────
  toggleSidebar() {
    const sidebar = document.getElementById('sidebar');

    if (window.innerWidth <= 768) {
      sidebar.classList.toggle('mobile-open');
    } else {
      this.sidebarCollapsed = !this.sidebarCollapsed;
      sidebar.classList.toggle('collapsed', this.sidebarCollapsed);
    }
  },

  // ─── Modal ───────────────────────────────────────
  openModal() {
    document.getElementById('modalOverlay').classList.add('active');
    document.body.style.overflow = 'hidden';
  },

  closeModal() {
    document.getElementById('modalOverlay').classList.remove('active');
    document.body.style.overflow = '';
  },

  // ─── Toast Notifications ─────────────────────────
  showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;

    const icon = type === 'success' ? '✅' : type === 'warning' ? '⚠️' : type === 'error' ? '❌' : 'ℹ️';
    toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('hide');
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  },

  // ─── Notifications ───────────────────────────────
  updateNotifBadge() {
    const leads = DataStore.getLeads();
    const staleLeads = leads.filter(l => {
      if (!l.lastContact || l.stage === 'cliente_ativado' || l.stage === 'perdido') return false;
      const days = Math.floor((Date.now() - new Date(l.lastContact).getTime()) / 86400000);
      return days > 7;
    });

    const badge = document.getElementById('notifBadge');
    if (badge) {
      badge.textContent = staleLeads.length;
      badge.style.display = staleLeads.length > 0 ? 'flex' : 'none';
    }
  },

  toggleNotifications() {
    const leads = DataStore.getLeads();
    const staleLeads = leads.filter(l => {
      if (!l.lastContact || l.stage === 'cliente_ativado' || l.stage === 'perdido') return false;
      const days = Math.floor((Date.now() - new Date(l.lastContact).getTime()) / 86400000);
      return days > 7;
    });

    if (staleLeads.length === 0) {
      this.showToast('Nenhuma notificação pendente.', 'info');
      return;
    }

    document.getElementById('modalHeader').innerHTML = `<h2>🔔 Notificações</h2><button class="btn btn--ghost" onclick="app.closeModal()">✕</button>`;
    document.getElementById('modalBody').innerHTML = `
      <div style="display: flex; flex-direction: column; gap: var(--sp-3);">
        ${staleLeads.map(l => {
          const days = Math.floor((Date.now() - new Date(l.lastContact).getTime()) / 86400000);
          const rep = DataStore.getRep(l.repId);
          return `
            <div class="alert-card alert-card--warning">
              <span>⏰</span>
              <div style="flex:1;">
                <strong>${l.company}</strong> sem contacto há ${days} dias
                ${rep ? ` · Rep: ${rep.name}` : ''}
              </div>
              <button class="btn btn--ghost btn--sm" onclick="PipelineModule.openLeadDetail('${l.id}'); app.closeModal();">Ver →</button>
            </div>
          `;
        }).join('')}
      </div>
    `;
    document.getElementById('modalFooter').innerHTML = `<button class="btn btn--secondary" onclick="app.closeModal()">Fechar</button>`;
    this.openModal();
  },

  // ─── Global Search ───────────────────────────────
  globalSearch(query) {
    if (!query || query.length < 2) return;

    const q = query.toLowerCase();
    const reps = DataStore.getReps().filter(r => r.name.toLowerCase().includes(q));
    const leads = DataStore.getLeads().filter(l =>
      l.company.toLowerCase().includes(q) || (l.contact || '').toLowerCase().includes(q)
    );

    if (reps.length === 0 && leads.length === 0) return;

    document.getElementById('modalHeader').innerHTML = `<h2>🔍 Resultados: "${query}"</h2><button class="btn btn--ghost" onclick="app.closeModal()">✕</button>`;
    document.getElementById('modalBody').innerHTML = `
      ${reps.length > 0 ? `
        <h4 style="font-size: var(--text-sm); font-weight: 700; color: var(--text-muted); margin-bottom: var(--sp-3);">👥 REPRESENTANTES (${reps.length})</h4>
        <div style="display: flex; flex-direction: column; gap: var(--sp-2); margin-bottom: var(--sp-6);">
          ${reps.map(r => `
            <div style="display: flex; align-items: center; gap: var(--sp-3); padding: var(--sp-3); border: 1px solid var(--border-light); border-radius: var(--radius-md); cursor: pointer;"
              onclick="app.closeModal(); RepsModule.viewRepProfile('${r.id}');">
              <div class="avatar avatar--sm">${r.name.split(' ').map(n => n[0]).join('').slice(0, 2)}</div>
              <div style="flex: 1;"><strong>${r.name}</strong> · ${REGIONS.pt.find(reg => reg.id === r.region)?.name || ''}</div>
            </div>
          `).join('')}
        </div>
      ` : ''}
      ${leads.length > 0 ? `
        <h4 style="font-size: var(--text-sm); font-weight: 700; color: var(--text-muted); margin-bottom: var(--sp-3);">📋 LEADS (${leads.length})</h4>
        <div style="display: flex; flex-direction: column; gap: var(--sp-2);">
          ${leads.slice(0, 10).map(l => `
            <div style="display: flex; align-items: center; gap: var(--sp-3); padding: var(--sp-3); border: 1px solid var(--border-light); border-radius: var(--radius-md); cursor: pointer;"
              onclick="app.closeModal(); PipelineModule.openLeadDetail('${l.id}');">
              <span style="font-size: 1.2rem;">🏢</span>
              <div style="flex: 1;"><strong>${l.company}</strong> · ${l.contact || 'Sem contacto'}</div>
              <span class="badge badge--gray">${PIPELINE_STAGES.find(s => s.id === l.stage)?.name || ''}</span>
            </div>
          `).join('')}
          ${leads.length > 10 ? `<p style="color: var(--text-muted); font-size: var(--text-sm); text-align: center;">... e mais ${leads.length - 10} resultados</p>` : ''}
        </div>
      ` : ''}
    `;
    document.getElementById('modalFooter').innerHTML = `<button class="btn btn--secondary" onclick="app.closeModal()">Fechar</button>`;
    this.openModal();
  },

  // ─── Keyboard Shortcuts ──────────────────────────
  handleKeyboard(event) {
    // Escape to close modal
    if (event.key === 'Escape') {
      this.closeModal();
    }
    // Ctrl+K for search focus
    if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
      event.preventDefault();
      document.getElementById('globalSearch')?.focus();
    }
  },

  // ─── Data Backup & Restore ───────────────────────
  backupData() {
    const backup = {
      version: '1.0',
      date: new Date().toISOString(),
      reps: DataStore.getReps(),
      leads: DataStore.getLeads(),
      activities: DataStore.getActivities(),
      training: DataStore.getTraining(),
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `convergy_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast('💾 Backup guardado com sucesso!', 'success');
  },

  restoreData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const backup = JSON.parse(ev.target.result);
          if (!backup.version || !backup.reps) {
            this.showToast('Ficheiro de backup inválido.', 'error');
            return;
          }
          if (!confirm(`Restaurar backup de ${new Date(backup.date).toLocaleDateString('pt-PT')}?\n\nIsto vai substituir TODOS os dados atuais.\n\n${backup.reps.length} reps, ${backup.leads.length} leads.`)) return;

          localStorage.setItem('convergy_reps', JSON.stringify(backup.reps));
          localStorage.setItem('convergy_leads', JSON.stringify(backup.leads));
          localStorage.setItem('convergy_activities', JSON.stringify(backup.activities || []));
          localStorage.setItem('convergy_training', JSON.stringify(backup.training || []));

          this.showToast(`✅ Backup restaurado! ${backup.reps.length} reps, ${backup.leads.length} leads.`, 'success');
          this.navigate('dashboard');
        } catch {
          this.showToast('Erro ao ler ficheiro de backup.', 'error');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  },

  openSettingsModal() {
    document.getElementById('modalHeader').innerHTML = `<h2>⚙️ Configurações</h2><button class="btn btn--ghost" onclick="app.closeModal()">✕</button>`;
    document.getElementById('modalBody').innerHTML = `
      <div style="display: flex; flex-direction: column; gap: var(--sp-6);">
        <!-- Backup -->
        <div style="padding: var(--sp-5); background: var(--bg-body); border-radius: var(--radius-lg);">
          <h3 style="font-size: var(--text-base); font-weight: 700; margin-bottom: var(--sp-2);">💾 Backup de Dados</h3>
          <p style="font-size: var(--text-sm); color: var(--text-muted); margin-bottom: var(--sp-4);">
            Faça download de todos os seus dados num ficheiro JSON. Guarde numa pen drive, Google Drive, ou pasta segura.
          </p>
          <button class="btn btn--primary" onclick="app.backupData(); app.closeModal();">⬇️ Fazer Backup Agora</button>
        </div>

        <!-- Restore -->
        <div style="padding: var(--sp-5); background: var(--bg-body); border-radius: var(--radius-lg);">
          <h3 style="font-size: var(--text-base); font-weight: 700; margin-bottom: var(--sp-2);">📂 Restaurar Backup</h3>
          <p style="font-size: var(--text-sm); color: var(--text-muted); margin-bottom: var(--sp-4);">
            Carregue um ficheiro de backup anterior para restaurar os seus dados.
          </p>
          <button class="btn btn--secondary" onclick="app.restoreData(); app.closeModal();">⬆️ Restaurar de Ficheiro</button>
        </div>

        <!-- Data Stats -->
        <div style="padding: var(--sp-5); background: var(--bg-body); border-radius: var(--radius-lg);">
          <h3 style="font-size: var(--text-base); font-weight: 700; margin-bottom: var(--sp-3);">📊 Dados Armazenados</h3>
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: var(--sp-3);">
            <div style="font-size: var(--text-sm);"><strong>${DataStore.getReps().length}</strong> representantes</div>
            <div style="font-size: var(--text-sm);"><strong>${DataStore.getLeads().length}</strong> leads</div>
            <div style="font-size: var(--text-sm);"><strong>${DataStore.getActivities().length}</strong> atividades</div>
            <div style="font-size: var(--text-sm);"><strong>${DataStore.getTraining().length}</strong> materiais</div>
          </div>
        </div>

        <!-- Reset -->
        <div style="padding: var(--sp-5); background: var(--bg-body); border-radius: var(--radius-lg); border: 1px solid var(--danger)20;">
          <h3 style="font-size: var(--text-base); font-weight: 700; margin-bottom: var(--sp-2); color: var(--danger);">⚠️ Reset Completo</h3>
          <p style="font-size: var(--text-sm); color: var(--text-muted); margin-bottom: var(--sp-4);">
            Apaga TODOS os dados e recarrega com dados de demonstração. <strong>Faça backup antes!</strong>
          </p>
          <button class="btn btn--danger btn--sm" onclick="if(confirm('Tem certeza? Todos os dados serão eliminados!')) { DataStore.resetAll(); app.closeModal(); app.navigate('dashboard'); app.showToast('Dados resetados.', 'warning'); }">🗑️ Resetar Dados</button>
        </div>
      </div>
    `;
    document.getElementById('modalFooter').innerHTML = `<button class="btn btn--secondary" onclick="app.closeModal()">Fechar</button>`;
    this.openModal();
  }
};

// ─── Initialize on DOM ready ──────────────────────
document.addEventListener('DOMContentLoaded', () => app.init());
document.addEventListener('keydown', (e) => app.handleKeyboard(e));

// ─── Utility: Format currency ─────────────────────
function formatCurrency(value, currency = 'EUR') {
  return new Intl.NumberFormat('pt-PT', { style: 'currency', currency }).format(value);
}
