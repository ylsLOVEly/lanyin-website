/**
 * 兰音工作室网站 - 数据管理模块
 * 处理网站数据的获取、管理和展示
 */

(function() {
    'use strict';
    
    // 数据缓存
    const dataCache = {
        works: [],
        stats: {},
        achievements: [],
        collections: []
    };
    
    // 配置
    const config = {
        cacheDuration: 5 * 60 * 1000, // 5分钟缓存
        apiTimeout: 10000, // 10秒超时
        retryAttempts: 3   // 重试次数
    };

    /**
     * 检测当前页面是否通过 file:// 协议打开（origin 为 null）
     * 在直接通过文件系统打开页面时，浏览器不允许发起跨协议的 fetch 请求（会变成 file:///C:/...），
     * 因此在这种情况下直接使用默认数据以避免控制台报错。
     */
    function isLocalFileProtocol() {
        try {
            return window.location && (window.location.protocol === 'file:' || window.location.origin === 'null');
        } catch (e) {
            return false;
        }
    }
    
    /**
     * 初始化数据管理器
     */
    function initDataManager() {
        loadAllData();
        setupDataUpdates();
        
        console.log('数据管理器初始化完成');
    }
    
    /**
     * 加载所有数据
     */
    async function loadAllData() {
        try {
            await Promise.all([
                loadWorksData(),
                loadStatsData(),
                loadAchievementsData(),
                loadCollectionsData(),
                loadRecommended()
            ]);
            // 合并并渲染主展示列表（将所有展示项渲染到 #recommended-list，避免重复）
            refreshMasterDisplay();
            console.log('所有数据加载完成');
            triggerDataLoadedEvent();
        } catch (error) {
            console.error('数据加载失败:', error);
            loadFallbackData();
        }
    }

    // 缓存推荐数据以供过滤使用
    let recommendedCache = [];
    // 由按钮完成的过滤（见 initFilterButtons）
    // 推荐过滤保留在内存中，由按钮筛选时读取 recommendedCache
    
    /**
     * 加载作品数据
     */
    async function loadWorksData() {
        // 如果是直接用 file:// 打开页面，则跳过网络请求，使用默认数据（避免 file:/// 请求导致的错误）
        if (isLocalFileProtocol()) {
            console.info('检测到 file:// 协议，使用默认作品数据（跳过 /api/works 请求）');
            dataCache.works = getDefaultWorksData();
            updateWorksDisplay(dataCache.works);
            return;
        }
        try {
            // 尝试从API获取数据
            const works = await fetchWithRetry('/api/works', config.retryAttempts);
            dataCache.works = works;
            
            // 更新作品展示
            updateWorksDisplay(works);
            
            console.log(`加载了 ${works.length} 个作品`);
        } catch (error) {
            console.warn('使用默认作品数据');
            dataCache.works = getDefaultWorksData();
            updateWorksDisplay(dataCache.works);
        }
    }
    
    /**
     * 加载统计数据
     */
    async function loadStatsData() {
        if (isLocalFileProtocol()) {
            console.info('检测到 file:// 协议，使用默认统计数据（跳过 /api/stats 请求）');
            dataCache.stats = getDefaultStatsData();
            updateStatsDisplay(dataCache.stats);
            return;
        }
        try {
            const stats = await fetchWithRetry('/api/stats', config.retryAttempts);
            dataCache.stats = stats;
            
            // 更新统计展示
            updateStatsDisplay(stats);
            
            console.log('统计数据加载完成');
        } catch (error) {
            console.warn('使用默认统计数据');
            dataCache.stats = getDefaultStatsData();
            updateStatsDisplay(dataCache.stats);
        }
    }
    
    /**
     * 加载成就数据
     */
    async function loadAchievementsData() {
        if (isLocalFileProtocol()) {
            console.info('检测到 file:// 协议，使用默认成就数据（跳过 /api/achievements 请求）');
            dataCache.achievements = getDefaultAchievementsData();
            updateAchievementsDisplay(dataCache.achievements);
            return;
        }
        try {
            const achievements = await fetchWithRetry('/api/achievements', config.retryAttempts);
            dataCache.achievements = achievements;
            
            // 更新成就展示
            updateAchievementsDisplay(achievements);
            
            console.log(`加载了 ${achievements.length} 个成就`);
        } catch (error) {
            console.warn('使用默认成就数据');
            dataCache.achievements = getDefaultAchievementsData();
            updateAchievementsDisplay(dataCache.achievements);
        }
    }

    /**
     * 加载专辑合集（稍后提供链接）
     */
    async function loadCollectionsData() {
        if (isLocalFileProtocol()) {
            console.info('检测到 file:// 协议，使用默认专辑数据（跳过 /api/collections 请求）');
            dataCache.collections = getDefaultCollectionsData();
            updateCollectionsDisplay(dataCache.collections);
            return;
        }
        try {
            const collections = await fetchWithRetry('/api/collections', config.retryAttempts);
            dataCache.collections = collections;
            updateCollectionsDisplay(collections);
            console.log(`加载了 ${collections.length} 个专辑`);
        } catch (error) {
            console.warn('使用默认专辑数据');
            dataCache.collections = getDefaultCollectionsData();
            updateCollectionsDisplay(dataCache.collections);
        }
    }

    /**
     * 加载推荐歌曲列表
     */
    async function loadRecommended() {
        if (isLocalFileProtocol()) {
            console.info('检测到 file:// 协议，使用默认推荐/空推荐列表（跳过 /api/recommended 请求）');
            recommendedCache = [];
            // 当本地打开时，立即渲染页面（作品以默认数据为准）
            refreshMasterDisplay();
            return;
        }
        try {
            const recommended = await fetchWithRetry('/api/recommended', config.retryAttempts);
            recommendedCache = Array.isArray(recommended) ? recommended.slice() : [];
            updateRecommendedDisplay(recommendedCache);
            initFilterButtons(); // 用按钮替代 select 筛选
            console.log(`加载了 ${recommendedCache.length} 条推荐歌曲`);
        } catch (error) {
            console.warn('加载推荐歌曲失败，使用空列表');
            updateRecommendedDisplay([]);
        }
    }
    
    /**
     * 带重试的fetch请求
     */
    async function fetchWithRetry(url, retries) {
        for (let i = 0; i < retries; i++) {
            try {
                const response = await fetch(url, {
                    signal: AbortSignal.timeout(config.apiTimeout)
                });

                // 如果返回 404，尝试访问同路径的 .json 文件（静态服务器回退）
                if (response.status === 404) {
                    const jsonUrl = url.endsWith('.json') ? url : `${url}.json`;
                    console.info(`资源 ${url} 返回 404，尝试回退到 ${jsonUrl}`);
                    const jsonResp = await fetch(jsonUrl, { signal: AbortSignal.timeout(config.apiTimeout) });
                    if (!jsonResp.ok) throw new Error(`回退到 ${jsonUrl} 失败，状态: ${jsonResp.status}`);
                    return await jsonResp.json();
                }

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                return await response.json();
            } catch (error) {
                // 在最后一次重试时抛出错误
                if (i === retries - 1) throw error;
                console.warn(`请求失败，第 ${i + 1} 次重试:`, error);
                await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
            }
        }
    }
    
    /**
     * 获取默认作品数据
     */
        function getDefaultWorksData() {
        return [
            // 戏腔兔 - 翻唱
            { id: 1, title: '探窗', type: 'xq', category: '戏腔兔', description: '绝美戏腔演唱“一句一叹戏里有情痴”', date: '2022-06-16', playCount: 14935000, bvid: 'BV18T411G7xJ', thumbnail: 'images/recommended/tc.png' },
            { id: 2, title: '赐我', type: 'xq', category: '戏腔兔', description: '戏腔演唱“花前又月下是瞬间”', date: '2022-11-18', playCount: 9438000, bvid: 'BV1Cv4y1m7Ub', thumbnail: 'images/recommended/cw.png' },
            { id: 3, title: '盗墓笔记 · 十年人间', type: 'xq', category: '戏腔兔', description: '霸气女声演唱，戏腔高能！', date: '2022-06-17', playCount: 4620000, bvid: 'BV1og411Q7BT', thumbnail: 'images/recommended/snrj.png' },
            { id: 4, title: '关山酒', type: 'xq', category: '戏腔兔', description: '难唱！但是好听！', date: '2022-05-17', playCount: 3480000, bvid: 'BV1dZ4y187n2', thumbnail: 'images/recommended/gsj.png' },

            // 仙兔兔 - 原创
            { id: 10, title: '捞秋月', type: 'xt', category: '仙兔兔', description: '将秋月与花写作一首歌🌙极致BE美学《捞秋月》', date: '2025-10-06', playCount: 209000, bvid: 'BV1PXx5zeEto', thumbnail: 'images/recommended/lqy.png' },
            { id: 11, title: '三万天', type: 'xt', category: '仙兔兔', description: '原创歌曲《三万天》', date: '2025-10-04', playCount: 2110000, bvid: 'BV1A1xJzyEbw', thumbnail: 'images/recommended/swt.png' },
            // 仙兔兔 - 翻唱
            { id: 12, title: '镜中渊', type: 'xt', category: '仙兔兔', description: '梦里水月镜花，空灵翻唱', date: '2022-06-14', playCount: 5202000, bvid: 'BV1y3411g7Ki', thumbnail: 'images/recommended/jzy.png' },
            { id: 13, title: '堕', type: 'xt', category: '仙兔兔', description: '她是踏碎星河落入我梦境的幻想', date: '2022-09-19', playCount: 5930000, bvid: 'BV1DV4y1M7Lt', thumbnail: 'images/recommended/d.png' },
            { id: 14, title: '晚风作酒', type: 'xt', category: '仙兔兔', description: '这一别待何时再相见，绝美古风翻唱', date: '2022-06-10', playCount: 3473000, bvid: 'BV1Na411j7Kn', thumbnail: 'images/recommended/wfzj.png' },
            { id: 15, title: '海市蜃楼', type: 'xt', category: '仙兔兔', description: '空灵仙气嗓音翻唱，开口跪！羽化成仙', date: '2022-02-08', playCount: 3855000, bvid: 'BV1WR4y177cT', thumbnail: 'images/recommended/shsl.png' },
            { id: 16, title: '伪善者', type: 'xt', category: '仙兔兔', description: '听到高潮段，绝对不会让你后悔', date: '2022-05-28', playCount: 4250000, bvid: 'BV1UF411V7TU', thumbnail: 'images/recommended/wsz.png' },
            { id: 17, title: 'Letting Go', type: 'xt', category: '仙兔兔', description: '还能再让你心动一次吗？直击灵魂！！', date: '2022-08-15', playCount: 2873000, bvid: 'BV1wh411T7F2', thumbnail: 'images/recommended/lg.png' },

            // 魅惑兔
            { id: 20, title: '爱如火', type: 'mh', category: '魅惑兔', description: '爱如火💞...好像哪里不对劲⚠️', date: '2023-02-14', playCount: 7092000, bvid: 'BV1aD4y1w7S2', thumbnail: 'images/recommended/arh.png' },
            { id: 21, title: '窃窃', type: 'mh', category: '魅惑兔', description: '今夜，忘掉一切烦闷，与我来一场“窃窃”的暧昧', date: '2023-08-31', playCount: 4132000, bvid: 'BV1np4y1N74z', thumbnail: 'images/recommended/qq.png' },
            { id: 22, title: '不知羞', type: 'mh', category: '魅惑兔', description: '不知羞（国风戏腔原创）', date: '2025-10-01', playCount: 199000, bvid: 'BV1xTHHzCEeD', thumbnail: 'images/recommended/bzx.png' }
        ];
    }
    
    /**
     * 获取默认统计数据
     */
    function getDefaultStatsData() {
        return {
            totalPlayCount: 600000000,
            workCount: 500,
            fanCount: 1500000,
            topPlayCount: 25000000,
            liveStreamCount: 50,
            collaborationCount: 30
        };
    }
    
    /**
     * 获取默认成就数据
     */
    function getDefaultAchievementsData() {
        return [
            {
                year: "2023",
                title: "B站百大UP主",
                description: "荣获2023年度B站百大UP主称号"
            },
            {
                year: "2024",
                title: "B站百大UP主",
                description: "荣获2024年度B站百大UP主称号"
            },
            {
                year: "2022",
                title: "首次线上演唱会",
                description: "成功举办首次个人线上演唱会"
            },
            {
                year: "2025",
                title: "全国巡回演唱会",
                description: "完成三场全国巡回演唱会"
            }
        ];
    }
    
    /**
     * 加载备用数据
     */
    function loadFallbackData() {
        dataCache.works = getDefaultWorksData();
        dataCache.stats = getDefaultStatsData();
        dataCache.achievements = getDefaultAchievementsData();
        dataCache.collections = getDefaultCollectionsData();
        
        // 统一刷新主展示区
        refreshMasterDisplay();
        updateStatsDisplay(dataCache.stats);
        updateAchievementsDisplay(dataCache.achievements);
        updateCollectionsDisplay(dataCache.collections);
        
        console.log('已加载备用数据');
    }
    
    /**
     * 更新作品展示
     */
    function updateWorksDisplay(works) {
        // 当单独加载/更新作品数据时，统一渲染主展示区
        dataCache.works = Array.isArray(works) ? works : dataCache.works;
        refreshMasterDisplay();
    }

    /**
     * 将 works 与 recommended 合并并渲染到 `#recommended-list`，使用统一的卡片格式
     */
    function refreshMasterDisplay() {
        const container = document.getElementById('recommended-list');
        if (!container) return;

        // 合并数据源：优先以 works（site canonical）为主，再补推荐中不存在的项
        const combined = [];
        const seenIds = new Set();

        // 标准化推入函数
        function pushItem(item, source) {
            if (!item || !item.id) return;
            if (seenIds.has(item.id)) return;
            seenIds.add(item.id);
            combined.push(Object.assign({}, item, { _source: source }));
        }

        (dataCache.works || []).forEach(w => pushItem(w, 'works'));
        (recommendedCache || []).forEach(r => pushItem(r, 'recommended'));

        // 渲染为点击卡片（整张卡片可点击）
        // 防止频繁重绘：仅在数据变化时更新 DOM
        const prevHtml = container.__lastRenderedHtml || '';
        const newHtml = combined.map(it => {
            const url = it.url || (it.bvid ? `https://www.bilibili.com/video/${it.bvid}` : '#');
            const imgSrc = it.image || it.thumbnail || 'images/collections/placeholder.jpg';
            const imgWebp = imgSrc.replace(/\.(png|jpg|jpeg)$/i, '.webp');
            // render an img with lazy loading and decoding; aspect-ratio handled by CSS
            return `
            <article class="rec-item clickable" data-id="${it.id}" data-group="${(it.group||it.category)|| ''}" data-type="${it.type || ''}">
                <a class="rec-thumb" href="${url}" target="_blank" rel="noopener noreferrer">
                    <picture>
                        <source srcset="${imgWebp}" type="image/webp">
                        <img src="${imgSrc}" alt="${(it.title||'').replace(/"/g,'') }" loading="lazy" decoding="async">
                    </picture>
                </a>
                <div class="rec-info">
                    <h4 class="rec-title"><a href="${url}" target="_blank" rel="noopener noreferrer">${it.title || ''}</a></h4>
                    ${it.description ? `<p class="rec-desc">${it.description}</p>` : ''}
                    <div class="rec-foot"><span class="rec-date">${formatDate(it.date || '')}</span> · <span class="rec-plays">${formatPlayCount(it.playCount || 0)}</span></div>
                </div>
            </article>
        `}).join('');

        if (newHtml !== prevHtml) {
            container.innerHTML = newHtml;
            container.__lastRenderedHtml = newHtml;
        }

        // 给整张卡片绑定点击（委托）以确保大面积可点击
        container.removeEventListener('click', masterCardClickHandler);
        container.addEventListener('click', masterCardClickHandler);

        if (window.LanyinWebsite && window.LanyinWebsite.utils) {
            window.LanyinWebsite.utils.initScrollAnimations();
        }
    }

    function masterCardClickHandler(e) {
        const a = e.target.closest && e.target.closest('a');
        if (a) return; // 如果点击的是内部链接，让链接自然打开
        const card = e.target.closest && e.target.closest('.rec-item.clickable');
        if (!card) return;
        const anchor = card.querySelector('a');
        if (anchor && anchor.href) {
            window.open(anchor.href, '_blank');
        }
    }
    
    /**
     * 更新统计展示
     */
    function updateStatsDisplay(stats) {
        // 更新统计数字
        updateCounter('total-play-count', stats.totalPlayCount);
        // 其它统计项（如果页面上存在这些元素，则更新它们）
        updateCounter('work-count', stats.workCount || 0);
        updateCounter('fan-count', stats.fanCount || 0);
        updateCounter('top-play-count', stats.topPlayCount || 0);
        updateCounter('live-stream-count', stats.liveStreamCount || 0);
        updateCounter('collaboration-count', stats.collaborationCount || 0);
    }

    /**
     * 更新专辑集合展示
     */
    function updateCollectionsDisplay(collections) {
        const container = document.getElementById('collections-grid');
        if (!container) return;
        // 显示顺序：从数组末尾到开头（四专 -> 一专）
        const items = Array.isArray(collections) ? collections.slice().reverse() : [];
        container.innerHTML = items.map(col => {
            // 构造曲目列表（保留单独链接），但不要求精确点击小文字
            const tracksHtml = (col.tracks && col.tracks.length) ? `
                <ul class="collection-tracks">
                    ${col.tracks.map((t, idx) => `
                        <li>
                            <a class="collection-track-link" href="${t.url}" target="_blank" rel="noopener noreferrer" data-track-index="${idx}">${t.title}</a>
                        </li>
                    `).join('')}
                </ul>
            ` : '';

            // 点击整张卡片：如果 collection.link 存在则打开，否则打开第一首曲目
            // 使用 data-href 保存目标以便事件委托处理（更灵活）
            const cardHref = col.link || (col.tracks && col.tracks.length ? col.tracks[0].url : '');

            return `
            <div class="collection-card horizontal" role="button" tabindex="0" data-href="${cardHref}" aria-label="打开专辑 ${col.title}">
                <div class="collection-media" style="background-image: url('${col.thumbnail || 'images/collections/placeholder.jpg'}')" aria-hidden="true"></div>
                <div class="collection-info">
                    <h4 class="collection-title">${col.title}</h4>
                    <p class="collection-desc">${col.description || ''}</p>
                    ${tracksHtml}
                </div>
            </div>
            `;
        }).join('');

        // 为整张卡片添加点击与键盘支持（事件委托）
        // 解除之前可能绑定的处理（防止重复绑定时的双触发）
        container.removeEventListener('click', collectionGridClickHandler);
        container.removeEventListener('keydown', collectionGridKeydownHandler);
        container.addEventListener('click', collectionGridClickHandler);
        container.addEventListener('keydown', collectionGridKeydownHandler);
    }

    // 事件处理函数：点击整张卡片时打开 data-href
    function collectionGridClickHandler(e) {
        try {
            // 如果点击的是一个内部的真实链接（例如曲目链接），则让链接自然处理
            const target = e.target;
            if (target && (target.closest && target.closest('a'))) {
                return; // 保持默认链接行为
            }

            const card = e.target.closest && e.target.closest('.collection-card');
            if (!card) return;
            const href = card.getAttribute('data-href');
            if (!href) return;
            window.open(href, '_blank');
        } catch (err) {
            console.warn('collectionGridClickHandler 错误', err);
        }
    }

    // 键盘事件支持：Enter / Space 打开卡片
    function collectionGridKeydownHandler(e) {
        try {
            if (!e) return;
            const key = e.key;
            if (key !== 'Enter' && key !== ' ' && key !== 'Spacebar') return;
            const card = e.target && e.target.classList && e.target.classList.contains('collection-card') ? e.target : null;
            if (!card) return;
            e.preventDefault();
            const href = card.getAttribute('data-href');
            if (href) window.open(href, '_blank');
        } catch (err) {
            console.warn('collectionGridKeydownHandler 错误', err);
        }
    }
    
    /**
     * 更新计数器
     */
    function updateCounter(elementId, value) {
        const element = document.getElementById(elementId);
        if (!element) return;
        
        element.textContent = formatNumber(value);
    }
    
    /**
     * 更新图表
     */
    function updateCharts(stats) {
        // 这里可以集成Chart.js或其他图表库
        // 暂时使用控制台日志
        console.log('更新图表数据:', stats);
    }
    
    /**
     * 设置数据更新
     */
    function setupDataUpdates() {
        // 定期更新数据
        setInterval(() => {
            loadAllData().catch(console.error);
        }, config.cacheDuration);
        
        // 监听可见性变化，当页面重新可见时更新数据
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                loadAllData().catch(console.error);
            }
        });
    }
    
    /**
     * 触发数据加载完成事件
     */
    function triggerDataLoadedEvent() {
        const event = new CustomEvent('lanyinDataLoaded', {
            detail: {
                works: dataCache.works,
                stats: dataCache.stats,
                achievements: dataCache.achievements,
                collections: dataCache.collections
            }
        });
        document.dispatchEvent(event);
    }

    // 当页面的区域激活（main.js 切换 class="active"）时，若作品展示区被激活，则确保内容已渲染
    document.addEventListener('click', (e) => {
        try {
            const target = e.target;
            // 如果点击的是导航链接或其他会激活 section 的元素，短延迟后刷新展示
            const maybeSection = document.querySelector('.section.active');
            if (maybeSection && maybeSection.id === 'works') {
                // 确保推荐列表被渲染
                setTimeout(() => refreshMasterDisplay(), 50);
            }
        } catch (err) {
            // 不阻塞页面
        }
    });

    // 监听自定义的数据加载完成事件，确保在 data 到达后刷新展示
    document.addEventListener('lanyinDataLoaded', () => {
        try {
            refreshMasterDisplay();
        } catch (err) {
            console.warn('刷新主展示区时出错', err);
        }
    });

    /**
     * 渲染推荐歌曲列表
     */
    function updateRecommendedDisplay(items) {
        const container = document.getElementById('recommended-list');
        if (!container) return;
        // 为防止同一条目被多次引用，先根据 id 去重
        const unique = [];
        const seen = new Set();
        (items || []).forEach(it => {
            if (!it || !it.id) return;
            if (!seen.has(it.id)) {
                seen.add(it.id);
                unique.push(it);
            }
        });

        container.innerHTML = (unique && unique.length) ? unique.map(it => {
            const url = it.url || (it.bvid ? `https://www.bilibili.com/video/${it.bvid}` : '#');
            const imgSrc = it.image || it.thumbnail || 'images/collections/placeholder.jpg';
            // try a .webp variant by replacing extension
            const imgWebp = imgSrc.replace(/\.(png|jpg|jpeg)$/i, '.webp');
            const title = it.title || '';
            const date = formatDate(it.date || '');
            const plays = formatPlayCount(it.playCount || 0);

            return `
            <article class="rec-item" data-group="${it.group||''}" data-type="${it.type||''}" data-id="${it.id}">
                <a class="rec-thumb" href="${url}" target="_blank" rel="noopener noreferrer">
                    <picture>
                        <source srcset="${imgWebp}" type="image/webp">
                        <img src="${imgSrc}" alt="${title.replace(/"/g,'') }" loading="lazy" decoding="async">
                    </picture>
                </a>
                <div class="rec-info">
                    <h4 class="rec-title"><a href="${url}" target="_blank" rel="noopener noreferrer">${title}</a></h4>
                    <div class="rec-foot"> <span class="rec-date">${date}</span> · <span class="rec-plays">${plays}</span></div>
                </div>
            </article>
        `}).join('') : '<p class="muted">暂无推荐歌曲</p>';
    }

    /**
     * 初始化顶部作品筛选按钮（用按钮替代旧的 select 筛选）
     */
    function initFilterButtons() {
        const buttons = document.querySelectorAll('.filter-btn');
        if (!buttons || !buttons.length) return;

        buttons.forEach(btn => {
            btn.removeEventListener('click', handleFilterButtonClick);
            btn.addEventListener('click', handleFilterButtonClick);
        });
    }

    function handleFilterButtonClick(e) {
        const filter = e.currentTarget && e.currentTarget.getAttribute('data-filter');
        if (!filter) return;

        // 更新按钮样式
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');

        // 过滤作品（data-type字段）
        const works = document.querySelectorAll('.work-item');
        works.forEach(w => {
            const t = w.getAttribute('data-type');
            if (filter === 'all') {
                w.style.display = '';
            } else if (filter === 'original') {
                w.style.display = (t === 'original') ? '' : 'none';
            } else if (filter === 'cover') {
                w.style.display = (t === 'cover') ? '' : 'none';
            } else {
                // 直接按分类（xq/xt/mh）过滤
                w.style.display = (t === filter) ? '' : 'none';
            }
        });

        // 推荐区也按分类/类型过滤（group/type）
        const recs = document.querySelectorAll('#recommended-list .rec-item');
        recs.forEach(r => {
            const g = r.getAttribute('data-group');
            const t = r.getAttribute('data-type');

            // 当按钮是 all/original/cover 时，判断 type 是否匹配
            if (filter === 'all') {
                r.style.display = '';
            } else if (filter === 'original') {
                r.style.display = (t === '原创') ? '' : 'none';
            } else if (filter === 'cover') {
                r.style.display = (t === '翻唱') ? '' : 'none';
            } else {
                // filter 为 group 名称（xq/xt/mh）映射到中文 group
                const map = { xq: '戏腔兔', xt: '仙兔兔', mh: '魅惑兔' };
                const expectedGroup = map[filter] || '';
                r.style.display = (expectedGroup && g === expectedGroup) ? '' : 'none';
            }
        });
    }

    /**
     * 默认专辑（占位），稍后完善
     */
    function getDefaultCollectionsData() {
        return [
            { id: 'col1', title: '一专 - 占位', description: '请提供一专链接', thumbnail: 'images/collections/placeholder.jpg', link: '' },
            { id: 'col2', title: '二专 - 占位', description: '请提供二专链接', thumbnail: 'images/collections/placeholder.jpg', link: '' },
            { id: 'col3', title: '三专 - 占位', description: '请提供三专链接', thumbnail: 'images/collections/placeholder.jpg', link: '' },
            { id: 'col4', title: '四专 - 占位', description: '请提供四专链接', thumbnail: 'images/collections/placeholder.jpg', link: '' }
        ];
    }
    
    /**
     * 格式化播放量
     */
    function formatPlayCount(count) {
        if (count >= 100000000) {
            return (count / 100000000).toFixed(1) + '亿';
        } else if (count >= 10000) {
            return (count / 10000).toFixed(1) + '万';
        }
        return count.toString();
    }
    
    /**
     * 格式化数字
     */
    function formatNumber(num) {
        return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }
    
    /**
     * 格式化日期
     */
    function formatDate(dateString) {
        const date = new Date(dateString);
        return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
    }
    
    /**
     * 打开B站视频
     */
    function openBilibiliVideo(bvid) {
        const url = `https://www.bilibili.com/video/${bvid}`;
        window.open(url, '_blank');
    }
    
    // 公共API
    window.dataManager = {
        init: initDataManager,
        getWorks: () => dataCache.works,
        getStats: () => dataCache.stats,
        getAchievements: () => dataCache.achievements,
        getCollections: () => dataCache.collections,
        refreshData: loadAllData,
        utils: {
            formatPlayCount: formatPlayCount,
            formatNumber: formatNumber,
            formatDate: formatDate
        }
    };
    
    // 自动初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initDataManager);
    } else {
        initDataManager();
    }
    
})();