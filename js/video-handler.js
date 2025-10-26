/**
 * 兰音工作室网站 - 视频处理模块
 * 专门处理Logo视频的播放和控制
 */

(function() {
    'use strict';
    
    // 视频配置
    const videoConfig = {
        videoSrc: 'videos/logo.mp4',
        displayDuration: 3000, // 视频显示时间(ms)
        fadeDuration: 1000,    // 淡出动画时间(ms)
        // note: static image element was removed from the DOM; code tolerates its absence
    };
    
    // DOM元素缓存
    let domElements = {};
    
    /**
     * 初始化视频处理器
     */
    function initVideoHandler() {
        cacheVideoElements();
        setupVideoEventListeners();
        startVideoPlayback();
        
        console.log('视频处理器初始化完成');
    }
    
    /**
     * 缓存视频相关DOM元素
     */
    function cacheVideoElements() {
        domElements = {
            // 使用导航内的小视频容器
            logoVideoContainer: document.getElementById('nav-logo-video-container'),
            logoVideo: document.getElementById('logo-video'),
            navLogo: document.getElementById('nav-logo'),
            logoStatic: document.getElementById('logo-static'),
            body: document.body
        };
        // 如果静态 logo 是 <img>，在缓存后检查是否加载失败，如果失败则用文本回退
        ensureLogoFallback();
        // 绑定用户手势点击以便在自动播放被阻止时手动触发播放
        // 不再绑定点击触发播放；我们只尝试自动播放，失败则回退到静态图片
    }

    /**
     * 如果静态 logo 图片加载失败或文件缺失，则用文本元素做回退，避免页面出现空白或破损图片
     */
    function ensureLogoFallback() {
        if (!domElements.logoStatic) return;
        try {
            var el = domElements.logoStatic;
            // 仅对 <img> 元素做检查
            if (el.tagName && el.tagName.toLowerCase() === 'img') {
                // 设定宽高以避免布局抖动（保持与视频容器一致）
                try { el.width = 56; el.height = 56; } catch (e) { /* ignore */ }
                // 如果图片已经完成加载但自然宽度为0，说明加载失败（文件缺失或路径错误）
                if (el.complete && el.naturalWidth === 0) {
                    var span = document.createElement('span');
                    span.className = 'logo-fallback';
                    span.textContent = el.alt || '兰音工作室';
                    el.parentNode.replaceChild(span, el);
                    domElements.logoStatic = span; // 更新引用
                } else {
                    // 监听 error 事件以便在后续检测到加载失败时回退
                    el.addEventListener('error', function() {
                        try {
                            var s = document.createElement('span');
                            s.className = 'logo-fallback';
                            s.textContent = el.alt || '兰音工作室';
                            if (el.parentNode) el.parentNode.replaceChild(s, el);
                            domElements.logoStatic = s;
                        } catch (e) { /* ignore */ }
                    });
                }
            }
        } catch (e) {
            console.warn('ensureLogoFallback 检测失败:', e);
        }
    }
    
    /**
     * 设置视频事件监听器
     */
    function setupVideoEventListeners() {
        if (!domElements.logoVideo) return;
        
        // 视频加载完成事件
        domElements.logoVideo.addEventListener('loadeddata', handleVideoLoaded);
        
        // 视频播放结束事件
        domElements.logoVideo.addEventListener('ended', handleVideoEnded);
        
        // 视频错误处理
        domElements.logoVideo.addEventListener('error', handleVideoError);
        
        // 视频等待事件
        domElements.logoVideo.addEventListener('waiting', handleVideoWaiting);
        
        // 视频播放事件
        domElements.logoVideo.addEventListener('playing', handleVideoPlaying);
    }
    
    /**
     * 开始视频播放
     */
    function startVideoPlayback() {
        if (!domElements.logoVideo) {
            console.warn('Logo 视频元素未找到，跳过视频播放');
            // 直接显示静态 logo，避免出现空白或闪烁
            if (domElements.logoStatic) domElements.logoStatic.style.display = 'inline-block';
            hideVideoContainer();
            return;
        }

        try {
            // 如果 <source> 已经存在且指向同一文件，则不重复设置 video.src（避免触发额外的 load 请求）
            const existingSource = domElements.logoVideo.querySelector('source');
            if (!existingSource || existingSource.getAttribute('src') !== videoConfig.videoSrc) {
                domElements.logoVideo.src = videoConfig.videoSrc;
            }

            // 记录 canPlayType，但不因其空返回值而阻止播放（某些环境返回空字符串）
            const testVideo = document.createElement('video');
            const canPlayMp4Simple = testVideo.canPlayType('video/mp4');
            console.log('基础 MP4 支持检测:', canPlayMp4Simple);

            // 在播放前隐藏静态图片（如果存在），播放完成或出错后会显示静态图片
            if (domElements.logoStatic) {
                try { domElements.logoStatic.style.display = 'none'; } catch (e) { /* ignore */ }
            }

            // 尝试播放；若播放被拒绝或出错，则直接走 error 路径并显示静态图片（无任何提示或按钮）
            const playPromise = domElements.logoVideo.play();
            if (playPromise !== undefined) {
                    playPromise.then(() => {
                    console.log('视频自动播放成功');
                    // 保持视频元素，等待 ended 事件处理
                }).catch(err => {
                    console.warn('视频播放被阻止或出错，回退到静态图片:', err);
                    // 仅显示静态 logo，不创建任何交互按钮
                    updateNavLogo();
                    // 隐藏视频容器以避免占位或裁剪
                    hideVideoContainer();
                });
            }
        } catch (error) {
            console.error('视频播放出错:', error);
            handleVideoError();
        }
    }
    
    /**
     * 处理视频加载完成
     */
    function handleVideoLoaded() {
        console.log('视频加载完成');
        
        // 显示视频容器（如果之前隐藏了）
        if (domElements.logoVideoContainer) {
            domElements.logoVideoContainer.style.display = 'flex';
        }
        
        // 更新导航栏Logo为静态图片
            // 不自动切换为静态 logo（我们在播放结束后处理）
    }
    
    /**
     * 处理视频播放结束
     */
    function handleVideoEnded() {
        console.log('视频播放结束');
        
        // 视频播放完成后，保持最后一帧显示一段时间
            // 视频播放结束：保持视频最后一帧显示（不隐藏视频容器）
            try {
                // 保证视频停在最后一帧
                domElements.logoVideo.pause();
                try { domElements.logoVideo.currentTime = domElements.logoVideo.duration || domElements.logoVideo.currentTime; } catch (e) { /* ignore */ }
            } catch (e) { /* ignore */ }

            // 播放结束后：显示静态 logo（如果存在），并淡出视频容器
            if (domElements.logoStatic) {
                try {
                    // 如果是 <img>，确保可见；如果是回退文本，也确保可见
                    domElements.logoStatic.style.display = domElements.logoStatic.tagName && domElements.logoStatic.tagName.toLowerCase() === 'img' ? 'block' : 'inline-block';
                    domElements.logoStatic.classList.add('animate-fadeIn');
                } catch (e) { /* ignore */ }
            }

            // 隐藏视频容器（淡出）
            hideVideoContainer();
    }
    
    /**
     * 处理视频错误
     */
    function handleVideoError() {
        console.error('视频加载或播放出错，回退到静态 Logo');

        // 停止并清理视频
        try {
            if (domElements.logoVideo) {
                // 只暂停并回到起始位置，不移除 src 或调用 load()，避免中断可能未完成的 play() promise
                domElements.logoVideo.pause();
                try { domElements.logoVideo.currentTime = 0; } catch (e) { /* ignore */ }
            }
        } catch (e) {
            console.warn('清理视频时出错:', e);
        }

        // 显示静态Logo并隐藏视频容器
        updateNavLogo();
        hideVideoContainer();
    }
    
    /**
     * 处理视频等待
     */
    function handleVideoWaiting() {
        console.log('视频缓冲中...');
        // 可以在这里显示加载指示器
    }
    
    /**
     * 处理视频开始播放
     */
    function handleVideoPlaying() {
        console.log('视频开始播放');
        // 隐藏加载指示器（如果有）
    }
    
    /**
     * 隐藏视频容器
     */
    function hideVideoContainer() {
        if (!domElements.logoVideoContainer) return;
        
        // 添加淡出动画
        domElements.logoVideoContainer.style.opacity = '0';
        domElements.logoVideoContainer.style.transition = `opacity ${videoConfig.fadeDuration}ms ease`;
        
        // 动画完成后隐藏元素（不影响页面滚动）
        setTimeout(() => {
            domElements.logoVideoContainer.style.display = 'none';
        }, videoConfig.fadeDuration);
    }
    
    /**
     * 更新导航栏Logo
     */
    function updateNavLogo() {
        if (!domElements.logoStatic || !domElements.navLogo) return;
        
        // 显示静态Logo图片
        try {
            // 如果 logoStatic 是 <img> 且加载失败，ensureLogoFallback 会替换为文本；否则显示图片
            if (domElements.logoStatic.tagName && domElements.logoStatic.tagName.toLowerCase() === 'img') {
                domElements.logoStatic.style.display = 'block';
            }
            domElements.logoStatic.classList.add('animate-fadeIn');
        } catch (e) {
            // 如果 logoStatic 已被替换为回退文本，直接确保它可见
            try { if (domElements.logoStatic) domElements.logoStatic.style.display = 'inline-block'; } catch (err) { /* ignore */ }
        }
    }
    
    /**
     * 启用页面滚动
     */
    function enablePageScroll() {
        // 保留占位函数（不改变页面滚动）
    }
    
    /**
     * 重新播放Logo视频
     * 可以在需要时调用此函数重新显示Logo动画
     */
    function replayLogoVideo() {
        if (!domElements.logoVideoContainer || !domElements.logoVideo) return;
        
        // 重置状态
        domElements.logoVideoContainer.style.display = '';
        domElements.logoVideoContainer.style.opacity = '1';
        
        // 重新播放视频
        domElements.logoVideo.currentTime = 0;
        startVideoPlayback();
    }

    /**
     * 在导航区域显示一个小的“重播”按钮，供用户在自动播放被阻止时手动触发播放
     */
    // 移除重播按钮逻辑：自动播放失败时仅回退到静态图片，不提供点击播放按钮
    
    /**
     * 检查视频支持情况
     */
    function checkVideoSupport() {
        const video = document.createElement('video');
        const canPlayMp4 = !!video.canPlayType('video/mp4');
        
        console.log('MP4视频支持:', canPlayMp4);
        return canPlayMp4;
    }
    
    /**
     * 预加载视频
     */
    function preloadVideo() {
        const link = document.createElement('link');
        link.rel = 'preload';
        link.href = videoConfig.videoSrc;
        link.as = 'video';
        document.head.appendChild(link);
    }
    
    // 公共API
    window.initVideoHandler = initVideoHandler;
    window.videoHandler = {
        replayLogoVideo: replayLogoVideo,
        checkVideoSupport: checkVideoSupport,
        preloadVideo: preloadVideo
    };
    
    // 如果主模块已加载，立即初始化视频处理器
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initVideoHandler);
    } else {
        // 延迟初始化以确保其他资源先加载
        setTimeout(initVideoHandler, 100);
    }
    
})();