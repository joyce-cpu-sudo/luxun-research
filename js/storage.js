// 数据存储模块 - 使用 IndexedDB 存储大文件，localStorage 存储元数据

const Storage = {
    DB_NAME: 'LuxunResearchDB',
    DB_VERSION: 1,
    STORE_ARTICLES: 'articles',
    STORE_MEDIA: 'media',
    db: null,

    // 初始化数据库
    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                resolve();
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // 文章存储
                if (!db.objectStoreNames.contains(this.STORE_ARTICLES)) {
                    db.createObjectStore(this.STORE_ARTICLES, { keyPath: 'id' });
                }

                // 媒体文件存储
                if (!db.objectStoreNames.contains(this.STORE_MEDIA)) {
                    db.createObjectStore(this.STORE_MEDIA, { keyPath: 'id' });
                }
            };
        });
    },

    // 保存文章
    async saveArticle(article) {
        await this.ensureDb();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.STORE_ARTICLES], 'readwrite');
            const store = transaction.objectStore(this.STORE_ARTICLES);
            const request = store.put(article);
            request.onsuccess = () => resolve(article);
            request.onerror = () => reject(request.error);
        });
    },

    // 获取所有文章
    async getAllArticles() {
        await this.ensureDb();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.STORE_ARTICLES], 'readonly');
            const store = transaction.objectStore(this.STORE_ARTICLES);
            const request = store.getAll();
            request.onsuccess = () => {
                const articles = request.result.sort((a, b) => b.createdAt - a.createdAt);
                resolve(articles);
            };
            request.onerror = () => reject(request.error);
        });
    },

    // 获取单篇文章
    async getArticle(id) {
        await this.ensureDb();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.STORE_ARTICLES], 'readonly');
            const store = transaction.objectStore(this.STORE_ARTICLES);
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    // 删除文章
    async deleteArticle(id) {
        await this.ensureDb();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.STORE_ARTICLES], 'readwrite');
            const store = transaction.objectStore(this.STORE_ARTICLES);
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    },

    // 保存媒体文件
    async saveMedia(mediaItem) {
        await this.ensureDb();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.STORE_MEDIA], 'readwrite');
            const store = transaction.objectStore(this.STORE_MEDIA);
            const request = store.put(mediaItem);
            request.onsuccess = () => resolve(mediaItem);
            request.onerror = () => reject(request.error);
        });
    },

    // 获取媒体文件
    async getMedia(id) {
        await this.ensureDb();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.STORE_MEDIA], 'readonly');
            const store = transaction.objectStore(this.STORE_MEDIA);
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    // 删除媒体文件
    async deleteMedia(id) {
        await this.ensureDb();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.STORE_MEDIA], 'readwrite');
            const store = transaction.objectStore(this.STORE_MEDIA);
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    },

    // 确保数据库已初始化
    async ensureDb() {
        if (!this.db) {
            await this.init();
        }
    },

    // 搜索文章
    async searchArticles(keyword) {
        const articles = await this.getAllArticles();
        const lowerKeyword = keyword.toLowerCase();
        return articles.filter(article =>
            article.title.toLowerCase().includes(lowerKeyword) ||
            article.content.toLowerCase().includes(lowerKeyword) ||
            article.author.toLowerCase().includes(lowerKeyword) ||
            (article.tags && article.tags.some(tag => tag.toLowerCase().includes(lowerKeyword)))
        );
    },

    // 按分类筛选
    async filterByCategory(category) {
        const articles = await this.getAllArticles();
        if (category === 'all') return articles;
        return articles.filter(article => article.category === category);
    },

    // 导出数据
    async exportData() {
        const articles = await this.getAllArticles();
        const data = JSON.stringify(articles, null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `luxun-research-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    },

    // 导入数据
    async importData(jsonData) {
        try {
            const articles = JSON.parse(jsonData);
            for (const article of articles) {
                await this.saveArticle(article);
            }
            return true;
        } catch (e) {
            console.error('Import failed:', e);
            return false;
        }
    },

    // 清除所有数据
    async clearAll() {
        await this.ensureDb();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.STORE_ARTICLES, this.STORE_MEDIA], 'readwrite');
            const articlesStore = transaction.objectStore(this.STORE_ARTICLES);
            const mediaStore = transaction.objectStore(this.STORE_MEDIA);

            articlesStore.clear();
            mediaStore.clear();

            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
        });
    }
};
