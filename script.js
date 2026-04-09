/**
 * 个人提示词管理系统 - 云端版
 * 
 * 云端存储：JSONBin.io (免费额度：10,000次请求/月)
 * 部署平台：GitHub Pages
 * 
 * 功能模块：
 * 1. 登录验证模块 - 处理用户登录、密码验证
 * 2. 云端数据模块 - JSONBin.io API 数据读写
 * 3. 分类管理模块 - 分类的增删改查
 * 4. 提示词管理模块 - 提示词的增删改查、复制、预览
 * 5. 等级管理模块 - 等级筛选、颜色映射
 * 6. 密码修改模块 - 修改登录密码
 * 7. UI交互模块 - 弹窗、Toast提示、响应式处理
 */

// ============================================
// 云端配置（用户需修改此处）
// ============================================

const CLOUD_CONFIG = {
    // JSONBin.io API 密钥（注册后获取）
    // 注册地址：https://jsonbin.io/
    API_KEY: '$2a$10$mJaMsKFlEO6DQAmTYeku7ehw/aNfm12jaCf7ghX4VZqQjcHkt/XL.', // ← 替换为你的 API Key
    
    // Bin ID（创建后自动获取）
    BIN_ID: '69d76aed856a68218914688b', // ← 替换为你的 Bin ID
    
    // API 基础地址
    BASE_URL: 'https://api.jsonbin.io/v3/b'
};

// 管理员密码（用于修改登录密码）
const ADMIN_PASSWORD = '123qwe....';

// 等级配置（颜色映射）
const GRADE_CONFIG = {
    'S': { color: '#ef4444', bgColor: '#fef2f2', name: 'S级' },
    'A': { color: '#f97316', bgColor: '#fff7ed', name: 'A级' },
    'B': { color: '#3b82f6', bgColor: '#eff6ff', name: 'B级' },
    'D': { color: '#6b7280', bgColor: '#f3f4f6', name: 'D级' }
};

// 默认数据
const DEFAULT_DATA = {
    password: 'prompt123',
    categories: [
        { id: '1', name: '分镜提示词' },
        { id: '2', name: '拆剧本' },
        { id: '3', name: '场景四视图' }
    ],
    prompts: [
        {
            id: '1',
            content: '请分析以下剧本片段，提取关键场景元素，包括：场景地点、时间、人物、情绪氛围、视觉风格等，并生成详细的分镜描述。',
            grade: 'S',
            categoryId: '1',
            createdAt: Date.now()
        },
        {
            id: '2',
            content: '将以下剧本段落拆解为独立的场景单元，每个单元包含：场景编号、地点、时间、出场人物、核心动作、对话要点。',
            grade: 'A',
            categoryId: '2',
            createdAt: Date.now() - 100000
        },
        {
            id: '3',
            content: '基于场景描述，生成四个视角的视图：正面全景、侧面轮廓、俯视布局、细节特写。每个视图需包含构图建议、光影方向、色彩基调。',
            grade: 'B',
            categoryId: '3',
            createdAt: Date.now() - 200000
        }
    ]
};

// ============================================
// 云端数据存储模块
// ============================================

const CloudStorage = {
    // 本地缓存（减少API调用）
    cache: null,
    lastSync: 0,
    
    /**
     * 检查配置是否已设置
     * @returns {boolean}
     */
    isConfigured() {
        return !CLOUD_CONFIG.API_KEY.includes('YOUR_API_KEY') && 
               !CLOUD_CONFIG.BIN_ID.includes('your_bin_id');
    },

    /**
     * 获取请求头
     * @returns {Object}
     */
    getHeaders() {
        return {
            'Content-Type': 'application/json',
            'X-Master-Key': CLOUD_CONFIG.API_KEY,
            'X-Bin-Meta': 'false'
        };
    },

    /**
     * 从云端获取数据
     * @returns {Promise<Object>}
     */
    async fetchData() {
        // 缓存5秒内不重复请求
        if (this.cache && Date.now() - this.lastSync < 5000) {
            return this.cache;
        }

        try {
            const response = await fetch(`${CLOUD_CONFIG.BASE_URL}/${CLOUD_CONFIG.BIN_ID}`, {
                method: 'GET',
                headers: this.getHeaders()
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const result = await response.json();
            this.cache = result.record;
            this.lastSync = Date.now();
            return result.record;
        } catch (error) {
            console.error('获取云端数据失败:', error);
            // 返回缓存或默认数据
            return this.cache || DEFAULT_DATA;
        }
    },

    /**
     * 保存数据到云端
     * @param {Object} data - 要保存的数据
     * @returns {Promise<boolean>}
     */
    async saveData(data) {
        try {
            const response = await fetch(`${CLOUD_CONFIG.BASE_URL}/${CLOUD_CONFIG.BIN_ID}`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(data)
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            this.cache = data;
            this.lastSync = Date.now();
            return true;
        } catch (error) {
            console.error('保存到云端失败:', error);
            return false;
        }
    },

    /**
     * 初始化云端数据（首次使用）
     * @returns {Promise<boolean>}
     */
    async initCloudData() {
        try {
            const success = await this.saveData(DEFAULT_DATA);
            return success;
        } catch (error) {
            console.error('初始化云端数据失败:', error);
            return false;
        }
    },

    // 数据操作方法（兼容原有接口）
    async getPassword() {
        const data = await this.fetchData();
        return data.password || DEFAULT_DATA.password;
    },

    async setPassword(password) {
        const data = await this.fetchData();
        data.password = password;
        return await this.saveData(data);
    },

    async getCategories() {
        const data = await this.fetchData();
        return data.categories || DEFAULT_DATA.categories;
    },

    async setCategories(categories) {
        const data = await this.fetchData();
        data.categories = categories;
        return await this.saveData(data);
    },

    async getPrompts() {
        const data = await this.fetchData();
        return data.prompts || DEFAULT_DATA.prompts;
    },

    async setPrompts(prompts) {
        const data = await this.fetchData();
        data.prompts = prompts;
        return await this.saveData(data);
    }
};

// ============================================
// 本地会话存储（仅用于登录状态）
// ============================================

const SessionStorage = {
    KEYS: {
        SESSION: 'prompt_manager_session'
    },

    setSession(isLoggedIn) {
        if (isLoggedIn) {
            localStorage.setItem(this.KEYS.SESSION, 'true');
        } else {
            localStorage.removeItem(this.KEYS.SESSION);
        }
    },

    isLoggedIn() {
        return localStorage.getItem(this.KEYS.SESSION) === 'true';
    }
};

// ============================================
// 状态管理
// ============================================

const State = {
    currentCategoryId: 'all',
    currentFilterGrade: 'all',
    editingPromptId: null,
    editingCategoryId: null,
    sidebarOpen: false,
    isLoading: false
};

// ============================================
// DOM 元素引用
// ============================================

const Elements = {
    loginPage: document.getElementById('loginPage'),
    mainPage: document.getElementById('mainPage'),
    loginForm: document.getElementById('loginForm'),
    passwordInput: document.getElementById('passwordInput'),
    togglePassword: document.getElementById('togglePassword'),
    loginError: document.getElementById('loginError'),
    sidebarToggle: document.getElementById('sidebarToggle'),
    changePasswordBtn: document.getElementById('changePasswordBtn'),
    logoutBtn: document.getElementById('logoutBtn'),
    sidebar: document.getElementById('sidebar'),
    addCategoryBtn: document.getElementById('addCategoryBtn'),
    categoryList: document.getElementById('categoryList'),
    currentCategoryTitle: document.getElementById('currentCategoryTitle'),
    addPromptBtn: document.getElementById('addPromptBtn'),
    promptList: document.getElementById('promptList'),
    filterTags: document.querySelectorAll('.filter-tag'),
    promptModal: document.getElementById('promptModal'),
    promptModalTitle: document.getElementById('promptModalTitle'),
    closePromptModal: document.getElementById('closePromptModal'),
    promptForm: document.getElementById('promptForm'),
    promptId: document.getElementById('promptId'),
    promptContent: document.getElementById('promptContent'),
    cancelPromptBtn: document.getElementById('cancelPromptBtn'),
    savePromptBtn: document.getElementById('savePromptBtn'),
    saveAsNewBtn: document.getElementById('saveAsNewBtn'),
    categoryModal: document.getElementById('categoryModal'),
    categoryModalTitle: document.getElementById('categoryModalTitle'),
    closeCategoryModal: document.getElementById('closeCategoryModal'),
    categoryForm: document.getElementById('categoryForm'),
    categoryId: document.getElementById('categoryId'),
    categoryName: document.getElementById('categoryName'),
    cancelCategoryBtn: document.getElementById('cancelCategoryBtn'),
    saveCategoryBtn: document.getElementById('saveCategoryBtn'),
    passwordModal: document.getElementById('passwordModal'),
    closePasswordModal: document.getElementById('closePasswordModal'),
    passwordForm: document.getElementById('passwordForm'),
    adminPassword: document.getElementById('adminPassword'),
    newPassword: document.getElementById('newPassword'),
    confirmPassword: document.getElementById('confirmPassword'),
    passwordError: document.getElementById('passwordError'),
    cancelPasswordBtn: document.getElementById('cancelPasswordBtn'),
    savePasswordBtn: document.getElementById('savePasswordBtn'),
    previewModal: document.getElementById('previewModal'),
    closePreviewModal: document.getElementById('closePreviewModal'),
    previewGrade: document.getElementById('previewGrade'),
    previewBody: document.getElementById('previewBody'),
    previewText: document.getElementById('previewText'),
    previewCloseBtn: document.getElementById('previewCloseBtn'),
    previewCopyBtn: document.getElementById('previewCopyBtn'),
    toast: document.getElementById('toast'),
    toastIcon: document.getElementById('toastIcon'),
    toastMessage: document.getElementById('toastMessage'),
    loadingOverlay: null
};

// ============================================
// UI 工具函数
// ============================================

const UI = {
    showToast(message, type = 'success', duration = 2500) {
        const { toast, toastIcon, toastMessage } = Elements;
        
        toast.className = 'toast';
        toast.classList.add(`toast-${type}`);
        
        const iconSvg = type === 'success' 
            ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>'
            : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
        
        toastIcon.innerHTML = iconSvg;
        toastMessage.textContent = message;
        
        toast.classList.remove('hidden');
        
        setTimeout(() => {
            toast.classList.add('hidden');
        }, duration);
    },

    openModal(modal) {
        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    },

    closeModal(modal) {
        modal.classList.add('hidden');
        document.body.style.overflow = '';
    },

    togglePasswordVisibility(input) {
        input.type = input.type === 'password' ? 'text' : 'password';
    },

    // 显示加载状态
    showLoading(message = '同步中...') {
        State.isLoading = true;
        let overlay = document.getElementById('loadingOverlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'loadingOverlay';
            overlay.className = 'loading-overlay';
            overlay.innerHTML = `
                <div class="loading-spinner">
                    <svg viewBox="0 0 50 50">
                        <circle cx="25" cy="25" r="20" fill="none" stroke="currentColor" stroke-width="4"/>
                    </svg>
                    <span>${message}</span>
                </div>
            `;
            document.body.appendChild(overlay);
        }
        overlay.classList.remove('hidden');
    },

    // 隐藏加载状态
    hideLoading() {
        State.isLoading = false;
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) {
            overlay.classList.add('hidden');
        }
    }
};

// ============================================
// 登录验证模块
// ============================================

const Auth = {
    init() {
        if (SessionStorage.isLoggedIn()) {
            this.showMainPage();
        }

        Elements.loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        Elements.togglePassword.addEventListener('click', () => {
            UI.togglePasswordVisibility(Elements.passwordInput);
        });
        Elements.logoutBtn.addEventListener('click', () => this.logout());
    },

    async handleLogin(e) {
        e.preventDefault();
        
        const inputPassword = Elements.passwordInput.value.trim();
        
        // 检查云端配置
        if (!CloudStorage.isConfigured()) {
            UI.showToast('请先配置云端存储（查看部署文档）', 'error', 5000);
            return;
        }
        
        UI.showLoading('验证中...');
        const storedPassword = await CloudStorage.getPassword();
        UI.hideLoading();
        
        if (inputPassword === storedPassword) {
            SessionStorage.setSession(true);
            Elements.loginError.classList.add('hidden');
            Elements.passwordInput.value = '';
            this.showMainPage();
            UI.showToast('登录成功，欢迎回来！');
        } else {
            Elements.loginError.classList.remove('hidden');
            Elements.passwordInput.value = '';
            Elements.passwordInput.focus();
        }
    },

    async showMainPage() {
        Elements.loginPage.classList.add('hidden');
        Elements.mainPage.classList.remove('hidden');
        await App.init();
    },

    logout() {
        SessionStorage.setSession(false);
        Elements.mainPage.classList.add('hidden');
        Elements.loginPage.classList.remove('hidden');
        State.currentCategoryId = 'all';
        State.currentFilterGrade = 'all';
        UI.showToast('已安全退出登录');
    }
};

// ============================================
// 分类管理模块
// ============================================

const CategoryManager = {
    init() {
        Elements.addCategoryBtn.addEventListener('click', () => this.openAddModal());
        Elements.closeCategoryModal.addEventListener('click', () => UI.closeModal(Elements.categoryModal));
        Elements.cancelCategoryBtn.addEventListener('click', () => UI.closeModal(Elements.categoryModal));
        Elements.saveCategoryBtn.addEventListener('click', () => this.saveCategory());
        
        Elements.categoryModal.querySelector('.modal-overlay').addEventListener('click', () => {
            UI.closeModal(Elements.categoryModal);
        });

        this.renderCategoryList();
    },

    async getAll() {
        return await CloudStorage.getCategories();
    },

    async getById(id) {
        const categories = await this.getAll();
        return categories.find(cat => cat.id === id) || null;
    },

    async renderCategoryList() {
        UI.showLoading('同步数据...');
        const categories = await this.getAll();
        const prompts = await PromptManager.getAll();
        UI.hideLoading();
        
        let html = `
            <li class="category-item ${State.currentCategoryId === 'all' ? 'active' : ''}" data-id="all">
                <div class="category-item-content">
                    <svg class="category-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="3" width="7" height="7"/>
                        <rect x="14" y="3" width="7" height="7"/>
                        <rect x="14" y="14" width="7" height="7"/>
                        <rect x="3" y="14" width="7" height="7"/>
                    </svg>
                    <span class="category-name">全部分类</span>
                </div>
                <span class="category-count">${prompts.length}</span>
            </li>
        `;
        
        categories.forEach(category => {
            const count = prompts.filter(p => p.categoryId === category.id).length;
            html += `
                <li class="category-item ${State.currentCategoryId === category.id ? 'active' : ''}" data-id="${category.id}">
                    <div class="category-item-content">
                        <svg class="category-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                        </svg>
                        <span class="category-name">${this.escapeHtml(category.name)}</span>
                    </div>
                    <div class="category-actions">
                        <span class="category-count">${count}</span>
                        <button class="category-action-btn edit-category" data-id="${category.id}" title="编辑">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                        </button>
                    </div>
                </li>
            `;
        });
        
        Elements.categoryList.innerHTML = html;
        
        Elements.categoryList.querySelectorAll('.category-item').forEach(item => {
            item.addEventListener('click', (e) => {
                if (e.target.closest('.edit-category')) return;
                const categoryId = item.dataset.id;
                this.selectCategory(categoryId);
            });
        });
        
        Elements.categoryList.querySelectorAll('.edit-category').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const categoryId = btn.dataset.id;
                this.openEditModal(categoryId);
            });
        });
    },

    async selectCategory(categoryId) {
        State.currentCategoryId = categoryId;
        await this.renderCategoryList();
        await PromptManager.renderPromptList();
        
        if (window.innerWidth <= 768) {
            Elements.sidebar.classList.remove('open');
        }
    },

    openAddModal() {
        State.editingCategoryId = null;
        Elements.categoryModalTitle.textContent = '新增分类';
        Elements.categoryId.value = '';
        Elements.categoryName.value = '';
        UI.openModal(Elements.categoryModal);
        Elements.categoryName.focus();
    },

    async openEditModal(categoryId) {
        const category = await this.getById(categoryId);
        if (!category) return;
        
        State.editingCategoryId = categoryId;
        Elements.categoryModalTitle.textContent = '编辑分类';
        Elements.categoryId.value = categoryId;
        Elements.categoryName.value = category.name;
        UI.openModal(Elements.categoryModal);
        Elements.categoryName.focus();
    },

    async saveCategory() {
        const name = Elements.categoryName.value.trim();
        
        if (!name) {
            UI.showToast('请输入分类名称', 'error');
            return;
        }
        
        UI.showLoading('保存中...');
        const categories = await this.getAll();
        
        if (State.editingCategoryId) {
            const index = categories.findIndex(c => c.id === State.editingCategoryId);
            if (index !== -1) {
                categories[index].name = name;
                UI.showToast('分类修改成功');
            }
        } else {
            const newCategory = {
                id: Date.now().toString(),
                name: name
            };
            categories.push(newCategory);
            UI.showToast('分类添加成功');
        }
        
        await CloudStorage.setCategories(categories);
        UI.hideLoading();
        await this.renderCategoryList();
        UI.closeModal(Elements.categoryModal);
    },

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

// ============================================
// 提示词管理模块
// ============================================

const PromptManager = {
    init() {
        Elements.addPromptBtn.addEventListener('click', () => this.openAddModal());
        Elements.closePromptModal.addEventListener('click', () => UI.closeModal(Elements.promptModal));
        Elements.cancelPromptBtn.addEventListener('click', () => UI.closeModal(Elements.promptModal));
        Elements.savePromptBtn.addEventListener('click', () => this.savePrompt());
        Elements.saveAsNewBtn.addEventListener('click', () => this.saveAsNew());
        
        Elements.promptModal.querySelector('.modal-overlay').addEventListener('click', () => {
            UI.closeModal(Elements.promptModal);
        });

        Elements.closePreviewModal.addEventListener('click', () => UI.closeModal(Elements.previewModal));
        Elements.previewCloseBtn.addEventListener('click', () => UI.closeModal(Elements.previewModal));
        Elements.previewCopyBtn.addEventListener('click', () => {
            const content = Elements.previewText.textContent;
            this.copyToClipboard(content);
        });
        Elements.previewModal.querySelector('.modal-overlay').addEventListener('click', () => {
            UI.closeModal(Elements.previewModal);
        });

        this.renderPromptList();
    },

    async getAll() {
        return await CloudStorage.getPrompts();
    },

    async getById(id) {
        const prompts = await this.getAll();
        return prompts.find(p => p.id === id) || null;
    },

    async getFiltered() {
        let prompts = await this.getAll();
        
        if (State.currentCategoryId !== 'all') {
            prompts = prompts.filter(p => p.categoryId === State.currentCategoryId);
        }
        
        if (State.currentFilterGrade !== 'all') {
            prompts = prompts.filter(p => p.grade === State.currentFilterGrade);
        }
        
        return prompts.sort((a, b) => b.createdAt - a.createdAt);
    },

    async renderPromptList() {
        UI.showLoading('加载中...');
        const prompts = await this.getFiltered();
        const categories = await CategoryManager.getAll();
        UI.hideLoading();
        
        if (State.currentCategoryId === 'all') {
            Elements.currentCategoryTitle.textContent = '全部分类';
        } else {
            const category = categories.find(c => c.id === State.currentCategoryId);
            Elements.currentCategoryTitle.textContent = category ? category.name : '未知分类';
        }
        
        if (prompts.length === 0) {
            Elements.promptList.innerHTML = `
                <div class="empty-state">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2z"/>
                    </svg>
                    <h3>暂无提示词</h3>
                    <p>该分类下还没有提示词，点击上方按钮添加</p>
                </div>
            `;
            return;
        }
        
        let html = '';
        prompts.forEach(prompt => {
            const category = categories.find(c => c.id === prompt.categoryId);
            const categoryName = category ? category.name : '未分类';
            const gradeConfig = GRADE_CONFIG[prompt.grade];
            const shortContent = prompt.content.length > 150 
                ? prompt.content.substring(0, 150) + '...' 
                : prompt.content;
            
            html += `
                <div class="prompt-item" data-id="${prompt.id}">
                    <div class="prompt-header">
                        <span class="prompt-grade grade-${prompt.grade.toLowerCase()}">${gradeConfig.name}</span>
                        <div class="prompt-actions">
                            <button class="prompt-action-btn copy-btn" data-id="${prompt.id}" title="复制">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                                </svg>
                            </button>
                            <button class="prompt-action-btn edit-btn" data-id="${prompt.id}" title="编辑">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                                </svg>
                            </button>
                            <button class="prompt-action-btn delete-btn" data-id="${prompt.id}" title="删除">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <polyline points="3 6 5 6 21 6"/>
                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                                </svg>
                            </button>
                        </div>
                    </div>
                    <div class="prompt-content">${this.escapeHtml(shortContent)}</div>
                    <div class="prompt-meta">
                        <span class="prompt-category">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                            </svg>
                            ${CategoryManager.escapeHtml(categoryName)}
                        </span>
                        <span>${this.formatDate(prompt.createdAt)}</span>
                    </div>
                </div>
            `;
        });
        
        Elements.promptList.innerHTML = html;
        
        Elements.promptList.querySelectorAll('.prompt-item').forEach(item => {
            item.addEventListener('click', (e) => {
                if (e.target.closest('.prompt-action-btn')) return;
                const promptId = item.dataset.id;
                this.openPreview(promptId);
            });
        });
        
        Elements.promptList.querySelectorAll('.copy-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const promptId = btn.dataset.id;
                this.getById(promptId).then(prompt => {
                    if (prompt) this.copyToClipboard(prompt.content);
                });
            });
        });
        
        Elements.promptList.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const promptId = btn.dataset.id;
                this.openEditModal(promptId);
            });
        });
        
        Elements.promptList.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const promptId = btn.dataset.id;
                this.deletePrompt(promptId);
            });
        });
    },

    openAddModal() {
        State.editingPromptId = null;
        Elements.promptModalTitle.textContent = '新增提示词';
        Elements.promptId.value = '';
        Elements.promptContent.value = '';
        
        const gradeInputs = Elements.promptForm.querySelectorAll('input[name="grade"]');
        gradeInputs.forEach(input => input.checked = false);
        
        Elements.saveAsNewBtn.classList.add('hidden');
        
        UI.openModal(Elements.promptModal);
        Elements.promptContent.focus();
    },

    async openEditModal(promptId) {
        const prompt = await this.getById(promptId);
        if (!prompt) return;
        
        State.editingPromptId = promptId;
        Elements.promptModalTitle.textContent = '编辑提示词';
        Elements.promptId.value = promptId;
        Elements.promptContent.value = prompt.content;
        
        const gradeInput = Elements.promptForm.querySelector(`input[name="grade"][value="${prompt.grade}"]`);
        if (gradeInput) gradeInput.checked = true;
        
        Elements.saveAsNewBtn.classList.remove('hidden');
        
        UI.openModal(Elements.promptModal);
        Elements.promptContent.focus();
    },

    async savePrompt() {
        const content = Elements.promptContent.value.trim();
        const gradeInput = Elements.promptForm.querySelector('input[name="grade"]:checked');
        
        if (!content) {
            UI.showToast('请输入提示词内容', 'error');
            return;
        }
        
        if (!gradeInput) {
            UI.showToast('请选择等级', 'error');
            return;
        }
        
        const grade = gradeInput.value;
        
        UI.showLoading('保存中...');
        const prompts = await this.getAll();
        
        if (State.editingPromptId) {
            const index = prompts.findIndex(p => p.id === State.editingPromptId);
            if (index !== -1) {
                prompts[index].content = content;
                prompts[index].grade = grade;
                UI.showToast('提示词修改成功');
            }
        } else {
            const newPrompt = {
                id: Date.now().toString(),
                content: content,
                grade: grade,
                categoryId: State.currentCategoryId === 'all' ? '1' : State.currentCategoryId,
                createdAt: Date.now()
            };
            prompts.push(newPrompt);
            UI.showToast('提示词添加成功');
        }
        
        await CloudStorage.setPrompts(prompts);
        UI.hideLoading();
        await this.renderPromptList();
        await CategoryManager.renderCategoryList();
        UI.closeModal(Elements.promptModal);
    },

    async saveAsNew() {
        const content = Elements.promptContent.value.trim();
        const gradeInput = Elements.promptForm.querySelector('input[name="grade"]:checked');
        
        if (!content) {
            UI.showToast('请输入提示词内容', 'error');
            return;
        }
        
        if (!gradeInput) {
            UI.showToast('请选择等级', 'error');
            return;
        }
        
        const grade = gradeInput.value;
        
        UI.showLoading('保存中...');
        const prompts = await this.getAll();
        
        const newPrompt = {
            id: Date.now().toString(),
            content: content,
            grade: grade,
            categoryId: State.currentCategoryId === 'all' ? '1' : State.currentCategoryId,
            createdAt: Date.now()
        };
        
        prompts.push(newPrompt);
        await CloudStorage.setPrompts(prompts);
        UI.hideLoading();
        await this.renderPromptList();
        await CategoryManager.renderCategoryList();
        UI.closeModal(Elements.promptModal);
        UI.showToast('已另存为新提示词');
    },

    async deletePrompt(promptId) {
        if (!confirm('确定要删除这个提示词吗？此操作不可恢复。')) {
            return;
        }
        
        UI.showLoading('删除中...');
        let prompts = await this.getAll();
        prompts = prompts.filter(p => p.id !== promptId);
        await CloudStorage.setPrompts(prompts);
        UI.hideLoading();
        await this.renderPromptList();
        await CategoryManager.renderCategoryList();
        UI.showToast('提示词已删除');
    },

    async openPreview(promptId) {
        const prompt = await this.getById(promptId);
        if (!prompt) return;
        
        const gradeConfig = GRADE_CONFIG[prompt.grade];
        
        Elements.previewGrade.textContent = gradeConfig.name;
        Elements.previewGrade.style.background = gradeConfig.color;
        Elements.previewBody.style.background = gradeConfig.color;
        Elements.previewText.textContent = prompt.content;
        
        UI.openModal(Elements.previewModal);
    },

    async copyToClipboard(content) {
        try {
            await navigator.clipboard.writeText(content);
            UI.showToast('复制成功！');
        } catch (err) {
            const textarea = document.createElement('textarea');
            textarea.value = content;
            textarea.style.position = 'fixed';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.select();
            
            try {
                document.execCommand('copy');
                UI.showToast('复制成功！');
            } catch (e) {
                UI.showToast('复制失败，请手动复制', 'error');
            }
            
            document.body.removeChild(textarea);
        }
    },

    formatDate(timestamp) {
        const date = new Date(timestamp);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    },

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

// ============================================
// 等级筛选模块
// ============================================

const GradeFilter = {
    init() {
        Elements.filterTags.forEach(tag => {
            tag.addEventListener('click', () => {
                const grade = tag.dataset.grade;
                this.setFilter(grade);
            });
        });
    },

    async setFilter(grade) {
        State.currentFilterGrade = grade;
        
        Elements.filterTags.forEach(tag => {
            tag.classList.toggle('active', tag.dataset.grade === grade);
        });
        
        await PromptManager.renderPromptList();
    }
};

// ============================================
// 密码修改模块
// ============================================

const PasswordManager = {
    init() {
        Elements.changePasswordBtn.addEventListener('click', () => this.openModal());
        Elements.closePasswordModal.addEventListener('click', () => UI.closeModal(Elements.passwordModal));
        Elements.cancelPasswordBtn.addEventListener('click', () => UI.closeModal(Elements.passwordModal));
        Elements.savePasswordBtn.addEventListener('click', () => this.savePassword());
        
        Elements.passwordModal.querySelector('.modal-overlay').addEventListener('click', () => {
            UI.closeModal(Elements.passwordModal);
        });
    },

    openModal() {
        Elements.adminPassword.value = '';
        Elements.newPassword.value = '';
        Elements.confirmPassword.value = '';
        Elements.passwordError.classList.add('hidden');
        UI.openModal(Elements.passwordModal);
        Elements.adminPassword.focus();
    },

    async savePassword() {
        const adminPass = Elements.adminPassword.value;
        const newPass = Elements.newPassword.value;
        const confirmPass = Elements.confirmPassword.value;
        
        if (adminPass !== ADMIN_PASSWORD) {
            this.showError('管理员密码错误');
            return;
        }
        
        if (!newPass) {
            this.showError('请输入新密码');
            return;
        }
        
        if (newPass.length < 6) {
            this.showError('新密码长度至少为6位');
            return;
        }
        
        if (newPass !== confirmPass) {
            this.showError('两次输入的新密码不一致');
            return;
        }
        
        UI.showLoading('保存中...');
        await CloudStorage.setPassword(newPass);
        UI.hideLoading();
        UI.closeModal(Elements.passwordModal);
        UI.showToast('密码修改成功，请使用新密码登录');
    },

    showError(message) {
        Elements.passwordError.textContent = message;
        Elements.passwordError.classList.remove('hidden');
    }
};

// ============================================
// 响应式处理模块
// ============================================

const Responsive = {
    init() {
        Elements.sidebarToggle.addEventListener('click', () => {
            Elements.sidebar.classList.toggle('open');
        });
        
        window.addEventListener('resize', () => {
            if (window.innerWidth > 768) {
                Elements.sidebar.classList.remove('open');
            }
        });
        
        document.querySelector('.content').addEventListener('click', () => {
            if (Elements.sidebar.classList.contains('open')) {
                Elements.sidebar.classList.remove('open');
            }
        });
    }
};

// ============================================
// 应用主模块
// ============================================

const App = {
    async init() {
        // 检查云端配置
        if (!CloudStorage.isConfigured()) {
            UI.showToast('请先配置云端存储（查看部署文档）', 'error', 5000);
        }
        
        CategoryManager.init();
        PromptManager.init();
        GradeFilter.init();
        PasswordManager.init();
        Responsive.init();
    }
};

// ============================================
// 启动应用
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    Auth.init();
});
