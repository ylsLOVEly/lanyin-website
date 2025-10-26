/**
 * 兰音工作室网站 - 主JavaScript文件
 * 处理网站的核心功能和交互逻辑
 */

// 立即执行函数，避免污染全局命名空间
(function() {
    'use strict';
    
    // 全局变量定义
    const config = {
        // 网站配置
        siteName: '兰音工作室',
        version: '1.0.0',
        
        // 动画配置
        scrollOffset: 100, // 滚动触发偏移量
        animationDuration: 600, // 动画持续时间
        
        // API端点（如果有后端）
        apiEndpoints: {
            works: '/api/works',
            stats: '/api/stats',
            contact: '/api/contact'
        }
    };
    
    // 缓存DOM元素
    const domCache = {};
    
    // 初始化函数
    function init() {
        cacheDOM();
        bindEvents();
        initComponents();
        startVideoHandler();
    }
    
    /**
     * 缓存常用的DOM元素
     */
    function cacheDOM() {
        domCache.body = document.body;
        domCache.loadingScreen = document.getElementById('loading-screen');
    domCache.logoVideoContainer = document.getElementById('logo-video-container');
    domCache.logoVideo = document.getElementById('logo-video');
        domCache.mainNav = document.getElementById('main-nav');
        domCache.navLogo = document.getElementById('nav-logo');
        domCache.mobileMenuBtn = document.getElementById('mobile-menu-btn');
        domCache.navMenu = document.querySelector('.nav-menu');
        domCache.navLinks = document.querySelectorAll('.nav-link');
        domCache.sections = document.querySelectorAll('.section');
        domCache.recommendedSubfilter = document.getElementById('recommended-subfilter');
        
        console.log('DOM缓存完成');
    }
    
    /**
     * 绑定事件监听器
     */
    function bindEvents() {
        // 窗口加载事件
        window.addEventListener('load', handleWindowLoad);
        
        // 滚动事件
        window.addEventListener('scroll', throttle(handleScroll, 100));
        
        // 导航链接点击事件
        domCache.navLinks.forEach(link => {
            link.addEventListener('click', handleNavClick);
        });
        
        // 移动端菜单按钮点击事件
        if (domCache.mobileMenuBtn) {
            domCache.mobileMenuBtn.addEventListener('click', toggleMobileMenu);
        }
        
        // 窗口大小改变事件
        window.addEventListener('resize', throttle(handleResize, 250));
        
        // 作品筛选按钮事件
        const filterButtons = document.querySelectorAll('.filter-btn');
        filterButtons.forEach(btn => {
            btn.addEventListener('click', handleWorkFilter);
        });

        // 推荐歌曲子类别筛选按钮事件
        const subfilterButtons = document.querySelectorAll('.subfilter-btn');
        subfilterButtons.forEach(btn => {
            btn.addEventListener('click', handleRecommendedSubfilter);
        });

        // Hero 区的动作按钮（自动跳转到作品/联系）
        const heroWorksBtn = document.querySelector('.hero-actions .btn-primary');
        const heroContactBtn = document.querySelector('.hero-actions .btn-secondary');
        if (heroWorksBtn) heroWorksBtn.addEventListener('click', (e) => {
            e.preventDefault();
            // Prefer scrolling directly to the recommended list if present
            const preferred = document.getElementById('recommended-list');
            const fallback = document.getElementById('works');
            if (preferred) {
                smoothScrollTo(preferred);
            } else if (fallback) {
                smoothScrollTo(fallback);
            }
        });
        if (heroContactBtn) heroContactBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const target = document.getElementById('contact');
            if (target) smoothScrollTo(target);
        });

        // 不使用整页 snapping，保留按钮的平滑滚动功能（允许自由长屏滚动）

        console.log('事件绑定完成');
    }
    
    /**
     * 初始化各组件
     */
    function initComponents() {
        initSmoothScrolling();
        initScrollAnimations();
        initCounterAnimation();
        // 作品渲染由 data-manager.js 负责（避免重复渲染）
        
        console.log('组件初始化完成');
    }
    
    /**
     * 处理窗口加载完成事件
     */
    function handleWindowLoad() {
        // 隐藏加载屏幕
        setTimeout(() => {
            if (domCache.loadingScreen) {
                domCache.loadingScreen.classList.add('hidden');
            }
        }, 1000);
        
        // 初始化统计数字动画
        initCounterAnimation();
        
        console.log('窗口加载完成');
    }
    
    /**
     * 处理滚动事件
     */
    function handleScroll() {
        // 导航栏滚动效果
        const scrolled = window.pageYOffset > 50;
        if (domCache.mainNav) {
            domCache.mainNav.classList.toggle('scrolled', scrolled);
        }
        
        // 激活当前区域导航
        updateActiveNav();
        
        // 触发滚动动画
        triggerScrollAnimations();
    }
    
    /**
     * 处理导航链接点击
     */
    function handleNavClick(e) {
        e.preventDefault();
        const link = e.currentTarget || this;
        if (!link) return;

        const href = link.getAttribute('href') || '';
        const targetId = href.startsWith('#') ? href.substring(1) : href;
        let targetElem = document.getElementById(targetId);

        // If the link points to an inner element (like #recommended-list),
        // find the closest parent section to activate, but scroll to the inner element.
        let sectionToActivate = null;
        let scrollTarget = null;

        if (targetElem) {
            if (targetElem.classList && targetElem.classList.contains('section')) {
                sectionToActivate = targetElem;
                scrollTarget = targetElem;
            } else {
                // Find the closest ancestor section
                sectionToActivate = targetElem.closest('.section');
                scrollTarget = targetElem;
            }
        }

        if (sectionToActivate) {
            // 更新活跃导航链接
            if (domCache.navLinks && domCache.navLinks.forEach) {
                domCache.navLinks.forEach(l => l.classList.remove('active'));
            }
            link.classList.add('active');

            // 切换区域显示：移除所有 section 的 active，然后激活目标 section
            if (domCache.sections && domCache.sections.forEach) {
                domCache.sections.forEach(section => section.classList.remove('active'));
            }
            sectionToActivate.classList.add('active');

            // 关闭移动端菜单（有则关闭）
            if (domCache.navMenu && domCache.navMenu.classList.contains('active')) {
                toggleMobileMenu();
            }

            // 平滑滚动到目标（优先滚动到内层目标元素，如果不存在则滚动到整个 section）
            smoothScrollTo(scrollTarget || sectionToActivate);

            console.log(`导航到: ${targetId} (激活 ${sectionToActivate.getAttribute('id')})`);
        }
    }
    
    /**
     * 切换移动端菜单
     */
    function toggleMobileMenu() {
        // 安全检查，避免在DOM不完整时抛错
        if (!domCache.navMenu || !domCache.mobileMenuBtn || !domCache.body) return;

        domCache.navMenu.classList.toggle('active');
        domCache.mobileMenuBtn.classList.toggle('active');

        // 防止背景滚动
        domCache.body.classList.toggle('no-scroll', domCache.navMenu.classList.contains('active'));
    }
    
    /**
     * 处理窗口大小改变
     */
    function handleResize() {
        // 如果窗口变大且移动端菜单打开，则关闭菜单
        if (window.innerWidth > 768 && domCache.navMenu && domCache.navMenu.classList.contains('active')) {
            toggleMobileMenu();
        }
    }
    
    /**
     * 初始化平滑滚动
     */
    function initSmoothScrolling() {
        // 使用CSS的scroll-behavior: smooth实现
        // 这里作为备用方案
        console.log('平滑滚动初始化完成');
    }
    
    /**
     * 平滑滚动到指定元素
     */
    function smoothScrollTo(element) {
        if (!element) return;

        const navHeight = domCache.mainNav ? domCache.mainNav.offsetHeight : 0;
        const elementPosition = element.offsetTop - navHeight;
        window.scrollTo({
            top: elementPosition,
            behavior: 'smooth'
        });
    }
    
    /**
     * 更新活跃导航链接
     */
    function updateActiveNav() {
        let currentSection = '';
        
        domCache.sections.forEach(section => {
            const sectionTop = section.offsetTop - 100;
            const sectionBottom = sectionTop + section.offsetHeight;
            
            if (window.pageYOffset >= sectionTop && window.pageYOffset < sectionBottom) {
                currentSection = section.getAttribute('id');
            }
        });
        
        domCache.navLinks.forEach(link => {
            link.classList.remove('active');
            const href = link.getAttribute('href') || '';
            if (href === `#${currentSection}`) {
                link.classList.add('active');
                return;
            }

            // If the link points to an inner element that resides inside the current section,
            // also mark it as active (e.g., '#recommended-list' inside section '#works').
            if (href.startsWith('#')) {
                const targetId = href.substring(1);
                const targetElem = document.getElementById(targetId);
                if (targetElem) {
                    const parentSection = targetElem.closest('.section');
                    if (parentSection && parentSection.getAttribute('id') === currentSection) {
                        link.classList.add('active');
                        return;
                    }
                }
            }
        });
    }
    
    /**
     * 初始化滚动动画
     */
    function initScrollAnimations() {
        const scrollElements = document.querySelectorAll('.scroll-trigger');
        
        scrollElements.forEach(element => {
            if (isElementInViewport(element)) {
                element.classList.add('visible');
            }
        });
    }
    
    /**
     * 触发滚动动画
     */
    function triggerScrollAnimations() {
        const scrollElements = document.querySelectorAll('.scroll-trigger:not(.visible)');
        
        scrollElements.forEach(element => {
            if (isElementInViewport(element)) {
                element.classList.add('visible');
            }
        });
    }
    
    /**
     * 检查元素是否在视口中
     */
    function isElementInViewport(element) {
        const rect = element.getBoundingClientRect();
        return (
            rect.top <= (window.innerHeight - config.scrollOffset) &&
            rect.bottom >= config.scrollOffset
        );
    }
    
    /**
     * 初始化统计数字动画
     */
    function initCounterAnimation() {
        const counters = document.querySelectorAll('.stat-number');
        
        counters.forEach(counter => {
            const target = parseInt(counter.getAttribute('data-target'));
            const duration = 2000; // 动画持续时间
            const step = target / (duration / 16); // 每16ms增加的值
            
            let current = 0;
            
            const updateCounter = () => {
                current += step;
                if (current < target) {
                    counter.textContent = Math.floor(current).toLocaleString();
                    requestAnimationFrame(updateCounter);
                } else {
                    counter.textContent = target.toLocaleString();
                }
            };
            
            // 只在元素进入视口时开始动画
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        updateCounter();
                        observer.unobserve(entry.target);
                    }
                });
            });
            
            observer.observe(counter);
        });
    }
    
    /**
     * 处理作品筛选
     */
    function handleWorkFilter(e) {
        const filter = this.getAttribute('data-filter');
        
        // 更新活跃按钮
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        this.classList.add('active');
        
        // 显示/隐藏推荐歌曲子类别筛选器
        if (filter === 'recommended') {
            domCache.recommendedSubfilter.classList.add('active');
        } else {
            domCache.recommendedSubfilter.classList.remove('active');
        }
        
        // 筛选作品
        filterWorks(filter);
    }
    
    /**
     * 处理推荐歌曲子类别筛选
     */
    function handleRecommendedSubfilter(e) {
        const subfilter = this.getAttribute('data-subfilter');
        
        // 更新活跃按钮
        document.querySelectorAll('.subfilter-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        this.classList.add('active');
        
        // 筛选推荐歌曲
        filterRecommendedSongs(subfilter);
    }
    
    /**
     * 筛选作品
     */
    function filterWorks(filter) {
        const works = document.querySelectorAll('.work-item');
        
        works.forEach(work => {
            const workType = work.getAttribute('data-type');
            
            if (filter === 'all' || workType === filter) {
                work.style.display = 'block';
                setTimeout(() => {
                    work.style.opacity = '1';
                    work.style.transform = 'translateY(0)';
                }, 100);
            } else {
                work.style.opacity = '0';
                work.style.transform = 'translateY(20px)';
                setTimeout(() => {
                    work.style.display = 'none';
                }, 300);
            }
        });
        
        console.log(`筛选作品类型: ${filter}`);
    }
    
    /**
     * 筛选推荐歌曲
     */
    function filterRecommendedSongs(subfilter) {
        const works = document.querySelectorAll('.work-item[data-type="recommended"]');
        
        works.forEach(work => {
            const workSubtype = work.getAttribute('data-subtype');
            
            if (subfilter === 'all' || workSubtype === subfilter) {
                work.style.display = 'block';
                setTimeout(() => {
                    work.style.opacity = '1';
                    work.style.transform = 'translateY(0)';
                }, 100);
            } else {
                work.style.opacity = '0';
                work.style.transform = 'translateY(20px)';
                setTimeout(() => {
                    work.style.display = 'none';
                }, 300);
            }
        });
        
        console.log(`筛选推荐歌曲子类别: ${subfilter}`);
    }
    
    // 已移除内置示例作品渲染函数，作品展示改由 data-manager.js 提供数据并渲染。
    
    /**
     * 启动视频处理器
     */
    function startVideoHandler() {
        // 这个函数在video-handler.js中实现
        if (typeof window.initVideoHandler === 'function') {
            window.initVideoHandler();
        }
    }
    
    /**
     * 节流函数 - 优化性能
     */
    function throttle(func, limit) {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }
    
    /**
     * 防抖函数 - 优化性能
     */
    function debounce(func, wait, immediate) {
        let timeout;
        return function() {
            const context = this;
            const args = arguments;
            const later = function() {
                timeout = null;
                if (!immediate) func.apply(context, args);
            };
            const callNow = immediate && !timeout;
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
            if (callNow) func.apply(context, args);
        };
    }
    
    // 公共API
    window.LanyinWebsite = {
        init: init,
        config: config,
        utils: {
            throttle: throttle,
            debounce: debounce,
            smoothScrollTo: smoothScrollTo,
            // 公开滚动动画初始化与计数器初始化，便于其他模块调用（如 data-manager）
            initScrollAnimations: initScrollAnimations,
            initCounterAnimation: initCounterAnimation,
            // 新增筛选函数
            filterWorks: filterWorks,
            filterRecommendedSongs: filterRecommendedSongs
        }
    };
    
    // 文档加载完成后初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
    
})();