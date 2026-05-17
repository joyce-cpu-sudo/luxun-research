// 主应用逻辑 - 小小历史学家研究平台

let currentArticleId = null;
let uploadedMedia = [];
let currentMediaType = 'image';
let currentMission = 'all';

// 任务名称映射
const MISSION_NAMES = {
    'mission-1': '知人论世',
    'mission-2': '深入文本',
    'mission-3': '比较阅读',
    'mission-4': '研究报告'
};

// 页面初始化
document.addEventListener('DOMContentLoaded', async () => {
    await Storage.init();
    initPage();
});

function initPage() {
    const path = window.location.pathname;

    if (path.includes('upload.html')) {
        initUploadPage();
    } else if (path.includes('detail.html')) {
        initDetailPage();
    } else {
        initHomePage();
    }
}

// ==================== 首页 ====================
async function initHomePage() {
    await renderArticles();
    initSearch();
    initMissionFilter();
    initSampleData();
}

// 渲染文章列表
async function renderArticles(articles = null) {
    const container = document.getElementById('articlesList');
    const emptyState = document.getElementById('emptyState');
    const countEl = document.getElementById('articleCount');

    if (!container) return;

    const allArticles = articles || await Storage.getAllArticles();
    countEl.textContent = allArticles.length;

    // 更新各任务计数
    updateMissionCounts(allArticles);

    if (allArticles.length === 0) {
        container.innerHTML = '';
        emptyState.style.display = 'block';
        return;
    }

    emptyState.style.display = 'none';
    container.innerHTML = allArticles.map(article => createArticleCard(article)).join('');

    // 绑定点击事件
    container.querySelectorAll('.article-card').forEach(card => {
        card.addEventListener('click', () => {
            window.location.href = `detail.html?id=${card.dataset.id}`;
        });
    });
}

// 更新任务计数
function updateMissionCounts(articles) {
    const counts = {
        'mission-1': 0,
        'mission-2': 0,
        'mission-3': 0,
        'mission-4': 0
    };

    articles.forEach(article => {
        if (article.mission && counts[article.mission] !== undefined) {
            counts[article.mission]++;
        }
    });

    Object.keys(counts).forEach(mission => {
        const el = document.querySelector(`.mission-count[data-mission="${mission}"]`);
        if (el) el.textContent = counts[mission];
    });
}

// 创建文章卡片
function createArticleCard(article) {
    const missionName = MISSION_NAMES[article.mission] || article.mission || '其他研究';
    const mediaHtml = article.media && article.media.length > 0
        ? `<div class="card-media"><img src="${article.media[0].data}" alt="${Utils.escapeHtml(article.title)}"></div>`
        : '';

    return `
        <div class="article-card" data-id="${article.id}">
            ${mediaHtml}
            <div class="card-header">
                <span class="mission-tag">${missionName}</span>
            </div>
            <div class="card-body">
                <h4>${Utils.escapeHtml(article.title)}</h4>
                <p>${Utils.escapeHtml(Utils.truncate(article.content, 80))}</p>
            </div>
            <div class="card-footer">
                <span class="author">${Utils.escapeHtml(article.author)}</span>
                <span>${Utils.formatDate(article.createdAt)}</span>
            </div>
        </div>
    `;
}

// 搜索功能
function initSearch() {
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');

    if (!searchInput) return;

    const performSearch = async () => {
        const keyword = searchInput.value.trim();
        if (!keyword) {
            await renderArticles();
            return;
        }
        const results = await Storage.searchArticles(keyword);
        await renderArticles(results);
    };

    searchBtn.addEventListener('click', performSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') performSearch();
    });
}

// 任务筛选
function initMissionFilter() {
    const cards = document.querySelectorAll('.mission-card');

    cards.forEach(card => {
        card.addEventListener('click', async () => {
            cards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');

            const mission = card.dataset.mission;
            currentMission = mission;

            const allArticles = await Storage.getAllArticles();
            const filtered = mission === 'all'
                ? allArticles
                : allArticles.filter(a => a.mission === mission);

            await renderArticles(filtered);
        });
    });
}

// 数据版本号 - 修改此值可触发自动更新
const DATA_VERSION = '2026-05-16-v3';

// 初始化示例数据
async function initSampleData() {
    // 检查数据版本
    const savedVersion = localStorage.getItem('luxun_data_version');

    if (savedVersion !== DATA_VERSION) {
        // 版本不同，需要检查是否有旧内容
        const existing = await Storage.getAllArticles();

        // 检查是否有旧的文章标题
        const hasOldContent = existing.some(a =>
            a.title.includes('许广平') ||
            a.title.includes('狂人日记') ||
            a.title.includes('看客形象') ||
            a.title.includes('民族魂')
        );

        if (hasOldContent || existing.length === 0) {
            // 清除旧数据
            await Storage.clearAll();
            localStorage.setItem('luxun_data_version', DATA_VERSION);
            // 继续加载新数据
        } else {
            // 没有旧内容，只更新版本号
            localStorage.setItem('luxun_data_version', DATA_VERSION);
            return;
        }
    } else {
        // 版本相同，检查是否已有数据
        const existing = await Storage.getAllArticles();
        if (existing.length > 0) return;
    }

    const sampleArticles = [
        {
            id: Utils.generateId(),
            mission: 'mission-1',
            title: '鲁迅先生的生平与启蒙精神',
            author: '张小明',
            class: '六年级一班',
            content: '鲁迅先生原名周树人，1881年出生于浙江绍兴。他的一生可以分为几个重要阶段。\n\n【童年与求学】\n鲁迅的童年并不顺遂。12岁时，祖父入狱，父亲又长期生病，家道中落。少年鲁迅经常奔走于当铺和药铺之间，这段经历让他深切体会到了人情冷暖，也埋下了他对弱者同情的种子。\n\n18岁时，鲁迅离开家乡去南京求学，后来又获得了去日本留学的机会。他最初选择学医，是因为父亲被庸医耽误，他希望能用现代医学救治像父亲一样的病人。\n\n【弃医从文】\n在日本留学期间，鲁迅看了一部幻灯片，画面是中国人被杀头，围观的中国人却麻木不仁。这件事深深刺痛了鲁迅，他认识到：一个民族如果没有健全的精神，身体再强壮也无济于事。于是他决定弃医从文，用笔来医治国民的灵魂。\n\n【启蒙精神】\n鲁迅一生都在践行启蒙的理想。他在《新青年》杂志上发表《狂人日记》，这是中国第一篇现代白话小说，揭露了封建礼教"吃人"的本质。他写《阿Q正传》，批判了当时国民的麻木和自欺欺人。他写《药》，揭示了民众的愚昧。\n\n鲁迅说："愿中国青年都摆脱冷气，只是向上走，不必听自暴自弃者流的话。能做事的做事，能发声的发声。有一分热，发一分光。"这正是他启蒙精神的写照。',
            tags: ['生平', '启蒙精神', '弃医从文'],
            media: [],
            createdAt: Date.now() - 86400000 * 5,
            updatedAt: Date.now() - 86400000 * 5,
            comments: []
        },
        {
            id: Utils.generateId(),
            mission: 'mission-1',
            title: '鲁迅先生的朋友与他的理想',
            author: '李小红',
            class: '六年级二班',
            content: '鲁迅先生一生结交了许多志同道合的朋友，这些友谊深刻地影响了他的人生道路和文学创作。\n\n【与许寿裳的终生友谊】\n许寿裳是鲁迅在日本留学时的同学，两人志趣相投，成为了终生好友。他们一起讨论国民性问题，一起筹划创办杂志。许寿裳曾说，鲁迅最关心的就是"怎样才是最理想的人性"，这种对国民精神的关注贯穿了鲁迅的一生。\n\n【与瞿秋白的革命友谊】\n瞿秋白是中国共产党的早期领导人之一，也是一位才华横溢的作家。鲁迅与瞿秋白虽然见面次数不多，但心灵相通。瞿秋白曾评价鲁迅是"从绅士阶级的逆子贰臣进到无产阶级和劳动群众的真正的友人"。鲁迅也为瞿秋白的文学才华深深折服，瞿秋白牺牲后，鲁迅悲痛不已，亲自整理出版了他的遗著《海上述林》。\n\n【对青年的关爱】\n鲁迅特别关爱青年。他家中常年住着来自各地的青年学生，他为他们修改稿子、推荐工作、甚至资助生活费。萧红、萧军等青年作家都得到过鲁迅的帮助。鲁迅说："我向来不惮以最坏的恶意来推测中国人的，但我还不料，也不信竟会下劣凶残到这地步。"但他对青年却始终抱有希望，愿意做青年的引路人。\n\n【共同的理想】\n鲁迅和朋友们的友谊建立在共同的理想之上——那就是改造中国社会，唤醒沉睡的民众。正如鲁迅所说："其实地上本没有路，走的人多了，也便成了路。"他和朋友们一起，在黑暗中为中国人民探索出一条光明之路。',
            tags: ['友谊', '理想', '青年'],
            media: [],
            createdAt: Date.now() - 86400000 * 4,
            updatedAt: Date.now() - 86400000 * 4,
            comments: []
        },
        {
            id: Utils.generateId(),
            mission: 'mission-2',
            title: '《孔乙己》：一个被时代抛弃的读书人',
            author: '王小龙',
            class: '六年级一班',
            content: '《孔乙己》是鲁迅先生最著名的短篇小说之一，通过一个落魄读书人的悲剧命运，深刻揭示了封建科举制度对人的毒害。\n\n【人物形象】\n孔乙己是咸亨酒店里"唯一站着喝酒而穿长衫的人"。这个细节非常耐人寻味："站着喝酒"说明他没有钱，是底层劳动者；"穿长衫"却说明他放不下读书人的架子。他是一个夹缝中的人物——考不上功名，又不屑于做体力劳动，最终只能沦落到偷书、被打断腿的悲惨境地。\n\n【悲剧根源】\n孔乙己的悲剧，根源在于封建科举制度。他一生只知道"回字有四种写法"这样的无用知识，却没有一技之长可以谋生。当科举制度被废除，像孔乙己这样的读书人就彻底失去了出路。他代表了一个时代的终结，也代表了无数被科举制度毁掉的人。\n\n【看客的冷漠】\n小说中最令人心寒的，是周围人对孔乙己的态度。人们嘲笑他脸上的伤疤，嘲笑他被打断的腿，把他的痛苦当作笑料。酒店掌柜只记得孔乙己"还欠十九个钱呢"，却完全不关心他的死活。这种冷漠，正是鲁迅所要批判的国民劣根性。\n\n【艺术手法】\n鲁迅用第一人称"我"——一个酒店小伙计的视角来叙述故事。这个视角的选择非常巧妙：通过一个孩子的眼睛，读者既能看到孔乙己的可笑，又能感受到隐隐的心酸。小说结尾写道："大约孔乙己的确死了。"这个矛盾的表述，既暗示了孔乙己的必然结局，又表现出人们对他的漠不关心。',
            tags: ['孔乙己', '科举制度', '看客'],
            media: [],
            createdAt: Date.now() - 86400000 * 2,
            updatedAt: Date.now() - 86400000 * 2,
            comments: []
        },
        {
            id: Utils.generateId(),
            mission: 'mission-2',
            title: '《药》：人血馒头背后的深思',
            author: '陈小芳',
            class: '六年级三班',
            content: '《药》是鲁迅先生的一篇重要小说，通过"人血馒头"这一惊心动魄的意象，深刻揭示了旧中国社会的愚昧与黑暗。\n\n【故事梗概】\n小说讲述了华老栓为了治儿子的痨病，花钱买了一个蘸着革命者鲜血的馒头。他相信这个"人血馒头"能治好儿子的病，但最终儿子还是死了。而被杀害的革命者夏瑜，他的鲜血不仅没有救人，反而被愚昧的民众当作了治病的"药"。\n\n【双重悲剧】\n小说中有两个悲剧：一个是华小栓死于愚昧，一个是夏瑜死于民众的不理解。华老栓一家代表了愚昧的民众，他们不理解革命，只相信荒唐的迷信。夏瑜则代表了为民众牺牲的革命者，但他为之牺牲的人们，却把他的血当成了治病的东西。这是何等的悲哀！\n\n【人血馒头的象征】\n"人血馒头"是小说的核心意象，象征着旧中国社会的愚昧和麻木。民众不理解革命者的牺牲，反而消费革命者的血。鲁迅用这个意象批判了当时社会的冷漠无知，也揭示了启蒙民众的重要性。\n\n【华与夏的深意】\n小说中"华""夏"两家的命名大有深意。"华"代表华夏民族，"夏"也指向中国。华家吃夏家的血，暗示着中国人吃中国人的血，这是一个民族的自我吞噬。鲁迅借此表达了对国民性的深刻忧虑。\n\n【明暗两条线】\n小说有明暗两条线索：明线是华家的故事，暗线是夏瑜的故事。夏瑜在小说中从未正面出现，但他的命运却牵动着整个故事。这种写作手法让读者在关注华家悲剧的同时，也思考着革命者的命运和意义。',
            tags: ['药', '人血馒头', '革命者'],
            media: [],
            createdAt: Date.now() - 86400000,
            updatedAt: Date.now() - 86400000,
            comments: []
        }
    ];

    for (const article of sampleArticles) {
        await Storage.saveArticle(article);
    }

    await renderArticles();
}

// ==================== 上传页面 ====================
function initUploadPage() {
    initMissionSelect();
    initMediaUpload();
    initUploadForm();
}

// 任务选择
function initMissionSelect() {
    const options = document.querySelectorAll('.mission-option');

    options.forEach(option => {
        option.addEventListener('click', () => {
            options.forEach(o => o.classList.remove('selected'));
            option.classList.add('selected');
        });
    });
}

// 媒体上传
function initMediaUpload() {
    const tabs = document.querySelectorAll('.upload-tab');
    const mediaInput = document.getElementById('mediaInput');
    const preview = document.getElementById('mediaPreview');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentMediaType = tab.dataset.type;

            const acceptTypes = {
                image: 'image/*',
                video: 'video/*',
                audio: 'audio/*'
            };
            mediaInput.accept = acceptTypes[currentMediaType];
        });
    });

    mediaInput.addEventListener('change', async (e) => {
        const files = Array.from(e.target.files);

        for (const file of files) {
            if (uploadedMedia.length >= 10) {
                Utils.showToast('最多上传10个媒体文件', 'error');
                break;
            }

            const type = Utils.getMediaType(file);
            if (type === 'other') {
                Utils.showToast('不支持的文件格式', 'error');
                continue;
            }

            try {
                const base64 = await Utils.fileToBase64(file);
                uploadedMedia.push({
                    id: Utils.generateId(),
                    type: type,
                    data: base64,
                    name: file.name
                });
                renderMediaPreview();
            } catch (err) {
                Utils.showToast('文件读取失败', 'error');
            }
        }

        mediaInput.value = '';
    });
}

// 渲染媒体预览
function renderMediaPreview() {
    const preview = document.getElementById('mediaPreview');
    if (!preview) return;

    preview.innerHTML = uploadedMedia.map((media, index) => {
        let content;
        if (media.type === 'image') {
            content = `<img src="${media.data}" alt="${media.name}">`;
        } else if (media.type === 'video') {
            content = `<video src="${media.data}"></video>`;
        } else {
            content = `<div style="display:flex;align-items:center;justify-content:center;height:100%;background:#e8e4dd;font-size:1.5rem;">🎵</div>`;
        }

        return `
            <div class="preview-item">
                ${content}
                <button type="button" class="remove-btn" onclick="removeMedia(${index})">×</button>
            </div>
        `;
    }).join('');
}

// 移除媒体
function removeMedia(index) {
    uploadedMedia.splice(index, 1);
    renderMediaPreview();
}

// 上传表单
function initUploadForm() {
    const form = document.getElementById('uploadForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const missionInput = document.querySelector('input[name="mission"]:checked');
        const title = document.getElementById('title').value.trim();
        const author = document.getElementById('author').value.trim();
        const articleClass = document.getElementById('class').value.trim();
        const content = document.getElementById('content').value.trim();
        const tagsInput = document.getElementById('tags').value.trim();

        if (!missionInput) {
            Utils.showToast('请选择研究任务', 'error');
            return;
        }

        if (!title || !author || !content) {
            Utils.showToast('请填写所有必填项', 'error');
            return;
        }

        const article = {
            id: Utils.generateId(),
            mission: missionInput.value,
            title,
            author,
            class: articleClass,
            content,
            tags: tagsInput ? tagsInput.split(',').map(t => t.trim()).filter(t => t) : [],
            media: uploadedMedia,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            comments: []
        };

        await Storage.saveArticle(article);
        Utils.showToast('研究发布成功！', 'success');

        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    });
}

// ==================== 详情页面 ====================
async function initDetailPage() {
    const articleId = Utils.getUrlParam('id');
    if (!articleId) {
        window.location.href = 'index.html';
        return;
    }

    currentArticleId = articleId;
    await renderArticleDetail(articleId);
    initCommentForm();
}

// 渲染文章详情
async function renderArticleDetail(id) {
    const article = await Storage.getArticle(id);
    if (!article) {
        window.location.href = 'index.html';
        return;
    }

    const container = document.getElementById('articleDetail');
    document.title = `${article.title} - 走进鲁迅`;

    const missionName = MISSION_NAMES[article.mission] || '其他研究';
    const formattedContent = article.content
        .split('\n')
        .filter(p => p.trim())
        .map(p => `<p>${Utils.escapeHtml(p)}</p>`)
        .join('');

    const mediaHtml = article.media && article.media.length > 0
        ? `<div class="article-media">${article.media.map(m => {
            if (m.type === 'image') {
                return `<img src="${m.data}" alt="研究图片">`;
            } else if (m.type === 'video') {
                return `<video src="${m.data}" controls></video>`;
            } else if (m.type === 'audio') {
                return `<audio src="${m.data}" controls></audio>`;
            }
            return '';
        }).join('')}</div>`
        : '';

    const tagsHtml = article.tags && article.tags.length > 0
        ? `<div class="article-tags">${article.tags.map(tag =>
            `<span class="tag">#${Utils.escapeHtml(tag)}</span>`
        ).join('')}</div>`
        : '';

    const classInfo = article.class ? `<span>${article.class}</span>` : '';

    container.innerHTML = `
        <div class="article-header">
            <span class="mission-tag">${missionName}</span>
            <h1>${Utils.escapeHtml(article.title)}</h1>
            <div class="article-meta">
                <span>研究者：${Utils.escapeHtml(article.author)}</span>
                ${classInfo}
                <span>发布时间：${Utils.formatDate(article.createdAt)}</span>
            </div>
        </div>
        <div class="article-content">
            ${formattedContent}
        </div>
        ${mediaHtml}
        ${tagsHtml}
        <div class="article-actions">
            <button class="btn btn-secondary" onclick="window.location.href='index.html'">返回广场</button>
            <button class="btn btn-secondary" onclick="deleteCurrentArticle()">删除研究</button>
        </div>
    `;

    renderComments(article.comments);
}

// 渲染评论
function renderComments(comments) {
    const container = document.getElementById('commentsList');
    if (!container || !comments) {
        if (container) {
            container.innerHTML = '<p style="color:#999;text-align:center;padding:24px;">暂无评论，来发表你的看法吧！</p>';
        }
        return;
    }

    if (comments.length === 0) {
        container.innerHTML = '<p style="color:#999;text-align:center;padding:24px;">暂无评论，来发表你的看法吧！</p>';
        return;
    }

    container.innerHTML = comments.map(comment => `
        <div class="comment-item">
            <div class="comment-header">
                <span class="comment-author">${Utils.escapeHtml(comment.author)}</span>
                <span class="comment-time">${Utils.formatDate(comment.createdAt)}</span>
            </div>
            <div class="comment-text">${Utils.escapeHtml(comment.content)}</div>
        </div>
    `).join('');
}

// 评论表单
function initCommentForm() {
    const form = document.getElementById('commentForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const author = document.getElementById('commentAuthor').value.trim();
        const content = document.getElementById('commentContent').value.trim();

        if (!author || !content) {
            Utils.showToast('请填写完整', 'error');
            return;
        }

        const article = await Storage.getArticle(currentArticleId);
        if (!article) return;

        const comment = {
            id: Utils.generateId(),
            author,
            content,
            createdAt: Date.now()
        };

        article.comments = article.comments || [];
        article.comments.unshift(comment);
        article.updatedAt = Date.now();

        await Storage.saveArticle(article);
        Utils.showToast('评论成功！', 'success');

        document.getElementById('commentContent').value = '';
        renderComments(article.comments);
    });
}

// 删除文章
async function deleteCurrentArticle() {
    if (!confirm('确定要删除这份研究吗？此操作不可恢复。')) return;

    await Storage.deleteArticle(currentArticleId);
    Utils.showToast('研究已删除', 'success');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 1000);
}

// 重置示例数据
async function resetSampleData() {
    if (!confirm('确定要重置示例文章吗？这将清除所有已有内容。')) return;

    await Storage.clearAll();
    Utils.showToast('已重置，正在加载示例文章...', 'success');

    setTimeout(() => {
        window.location.reload();
    }, 1000);
}
