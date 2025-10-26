/**
 * 兰音工作室网站 - 联系表单处理模块
 * 处理合作联系表单的验证和提交
 */

(function() {
    'use strict';
    
    // 表单配置
    const formConfig = {
        endpoints: {
            business: 'mailto:business.lanyin@inxypro.com',
            music: 'mailto:2757776448@qq.com',
            submit: '/api/contact' // 如果有后端API
        },
        validation: {
            name: {
                required: true,
                minLength: 2,
                maxLength: 50
            },
            email: {
                required: true,
                pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
            },
            company: {
                required: false,
                maxLength: 100
            },
            message: {
                required: true,
                minLength: 10,
                maxLength: 1000
            }
        }
    };
    
    // 状态管理
    let formState = {
        currentType: 'business', // business | music
        isSubmitting: false
    };
    
    /**
     * 初始化联系表单处理器
     */
    function initContactForm() {
        setupFormEventListeners();
        setupContactTypeSwitcher();
        
        console.log('联系表单处理器初始化完成');
    }
    
    /**
     * 设置表单事件监听器
     */
    function setupFormEventListeners() {
        const contactForm = document.getElementById('contact-form');
        if (!contactForm) return;
        
        // 表单提交事件
        contactForm.addEventListener('submit', handleFormSubmit);
        
        // 实时验证
        const inputs = contactForm.querySelectorAll('input, textarea');
        inputs.forEach(input => {
            input.addEventListener('blur', handleInputBlur);
            input.addEventListener('input', handleInputChange);
        });
        
        // 表单重置事件
        contactForm.addEventListener('reset', handleFormReset);
    }
    
    /**
     * 设置联系类型切换器
     */
    function setupContactTypeSwitcher() {
        const typeButtons = document.querySelectorAll('.contact-type-btn');
        
        typeButtons.forEach(button => {
            button.addEventListener('click', handleContactTypeChange);
        });
    }
    
    /**
     * 处理联系类型变更
     */
    function handleContactTypeChange(e) {
        const type = this.getAttribute('data-type');
        
        if (!type || formState.isSubmitting) return;
        
        // 更新活跃按钮
        document.querySelectorAll('.contact-type-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        this.classList.add('active');
        
        // 更新表单类型
        formState.currentType = type;
        
        // 更新表单显示
        updateFormForType(type);
        
        console.log(`切换到 ${type} 联系类型`);
    }
    
    /**
     * 根据类型更新表单显示
     */
    function updateFormForType(type) {
        const formTitle = document.getElementById('form-title');
        const formDescription = document.getElementById('form-description');
        
        if (formTitle) {
            formTitle.textContent = type === 'business' ? 
                '商务合作咨询' : '音乐合作咨询';
        }
        
        if (formDescription) {
            formDescription.textContent = type === 'business' ?
                '请填写商务合作相关信息，我们会尽快与您联系。' :
                '请填写音乐合作相关信息，我们会尽快与您联系。';
        }
    }
    
    /**
     * 处理表单提交
     */
    async function handleFormSubmit(e) {
        e.preventDefault();
        
        if (formState.isSubmitting) {
            showMessage('请勿重复提交', 'warning');
            return;
        }
        
        // 验证表单
        const formData = getFormData();
        const validationResult = validateForm(formData);
        
        if (!validationResult.isValid) {
            showValidationErrors(validationResult.errors);
            return;
        }
        
        // 开始提交
        setSubmittingState(true);
        
        try {
            await submitForm(formData);
            showMessage('提交成功！我们会尽快回复您。', 'success');
            resetForm();
        } catch (error) {
            console.error('表单提交失败:', error);
            showMessage('提交失败，请稍后重试或直接发送邮件。', 'error');
        } finally {
            setSubmittingState(false);
        }
    }
    
    /**
     * 处理输入框失去焦点
     */
    function handleInputBlur(e) {
        const input = e.target;
        const fieldName = input.name;
        
        if (!fieldName) return;
        
        const value = input.value.trim();
        const validation = validateField(fieldName, value);
        
        updateFieldValidationState(input, validation);
    }
    
    /**
     * 处理输入框内容变化
     */
    function handleInputChange(e) {
        const input = e.target;
        
        // 清除错误状态
        clearFieldError(input);
    }
    
    /**
     * 处理表单重置
     */
    function handleFormReset() {
        clearAllErrors();
        console.log('表单已重置');
    }
    
    /**
     * 获取表单数据
     */
    function getFormData() {
        const form = document.getElementById('contact-form');
        if (!form) return {};
        
        return {
            name: form.querySelector('[name="name"]')?.value.trim() || '',
            email: form.querySelector('[name="email"]')?.value.trim() || '',
            company: form.querySelector('[name="company"]')?.value.trim() || '',
            type: formState.currentType,
            message: form.querySelector('[name="message"]')?.value.trim() || '',
            timestamp: new Date().toISOString()
        };
    }
    
    /**
     * 验证表单
     */
    function validateForm(formData) {
        const errors = {};
        
        Object.keys(formConfig.validation).forEach(field => {
            const rules = formConfig.validation[field];
            const value = formData[field];
            
            const fieldValidation = validateField(field, value, rules);
            if (!fieldValidation.isValid) {
                errors[field] = fieldValidation.message;
            }
        });
        
        return {
            isValid: Object.keys(errors).length === 0,
            errors: errors
        };
    }
    
    /**
     * 验证字段
     */
    function validateField(fieldName, value, customRules = null) {
        const rules = customRules || formConfig.validation[fieldName];
        if (!rules) return { isValid: true };
        
        // 检查必填字段
        if (rules.required && (!value || value.trim() === '')) {
            return {
                isValid: false,
                message: '此字段为必填项'
            };
        }
        
        // 检查最小长度
        if (rules.minLength && value.length < rules.minLength) {
            return {
                isValid: false,
                message: `至少需要 ${rules.minLength} 个字符`
            };
        }
        
        // 检查最大长度
        if (rules.maxLength && value.length > rules.maxLength) {
            return {
                isValid: false,
                message: `不能超过 ${rules.maxLength} 个字符`
            };
        }
        
        // 检查邮箱格式
        if (fieldName === 'email' && rules.pattern && !rules.pattern.test(value)) {
            return {
                isValid: false,
                message: '请输入有效的邮箱地址'
            };
        }
        
        return { isValid: true };
    }
    
    /**
     * 显示验证错误
     */
    function showValidationErrors(errors) {
        // 清除之前的错误
        clearAllErrors();
        
        // 显示新的错误
        Object.keys(errors).forEach(fieldName => {
            const input = document.querySelector(`[name="${fieldName}"]`);
            if (input) {
                showFieldError(input, errors[fieldName]);
            }
        });
        
        // 滚动到第一个错误字段
        const firstErrorField = document.querySelector('.field-error');
        if (firstErrorField) {
            firstErrorField.scrollIntoView({ 
                behavior: 'smooth', 
                block: 'center' 
            });
        }
    }
    
    /**
     * 显示字段错误
     */
    function showFieldError(input, message) {
        const fieldContainer = input.closest('.form-field');
        if (!fieldContainer) return;
        
        // 添加错误类
        fieldContainer.classList.add('has-error');
        
        // 显示错误消息
        let errorElement = fieldContainer.querySelector('.error-message');
        if (!errorElement) {
            errorElement = document.createElement('div');
            errorElement.className = 'error-message';
            fieldContainer.appendChild(errorElement);
        }
        
        errorElement.textContent = message;
        errorElement.style.display = 'block';
    }
    
    /**
     * 清除字段错误
     */
    function clearFieldError(input) {
        const fieldContainer = input.closest('.form-field');
        if (!fieldContainer) return;
        
        fieldContainer.classList.remove('has-error');
        
        const errorElement = fieldContainer.querySelector('.error-message');
        if (errorElement) {
            errorElement.style.display = 'none';
        }
    }
    
    /**
     * 清除所有错误
     */
    function clearAllErrors() {
        document.querySelectorAll('.form-field').forEach(field => {
            field.classList.remove('has-error');
        });
        
        document.querySelectorAll('.error-message').forEach(error => {
            error.style.display = 'none';
        });
    }
    
    /**
     * 更新字段验证状态
     */
    function updateFieldValidationState(input, validation) {
        if (validation.isValid) {
            clearFieldError(input);
        } else {
            showFieldError(input, validation.message);
        }
    }
    
    /**
     * 提交表单
     */
    async function submitForm(formData) {
        // 如果有后端API，使用fetch提交
        if (formConfig.endpoints.submit) {
            return await submitToAPI(formData);
        } else {
            // 否则使用mailto方式
            return await submitViaEmail(formData);
        }
    }
    
    /**
     * 提交到API
     */
    async function submitToAPI(formData) {
        const response = await fetch(formConfig.endpoints.submit, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(formData)
        });
        
        if (!response.ok) {
            throw new Error(`API错误: ${response.status}`);
        }
        
        return await response.json();
    }
    
    /**
     * 通过邮件提交
     */
    async function submitViaEmail(formData) {
        const email = formState.currentType === 'business' ? 
            formConfig.endpoints.business : 
            formConfig.endpoints.music;
            
        const subject = encodeURIComponent(`合作咨询 - ${formData.name}`);
        const body = encodeURIComponent(`
姓名: ${formData.name}
邮箱: ${formData.email}
公司: ${formData.company}
合作类型: ${formState.currentType === 'business' ? '商务合作' : '音乐合作'}

咨询内容:
${formData.message}

提交时间: ${new Date().toLocaleString('zh-CN')}
        `);
        
        const mailtoLink = `${email}?subject=${subject}&body=${body}`;
        
        // 在新窗口打开邮件客户端
        window.open(mailtoLink, '_blank');
        
        return { success: true };
    }
    
    /**
     * 设置提交状态
     */
    function setSubmittingState(submitting) {
        formState.isSubmitting = submitting;
        
        const submitButton = document.querySelector('#contact-form button[type="submit"]');
        if (submitButton) {
            if (submitting) {
                submitButton.disabled = true;
                submitButton.textContent = '提交中...';
                submitButton.classList.add('loading');
            } else {
                submitButton.disabled = false;
                submitButton.textContent = '提交咨询';
                submitButton.classList.remove('loading');
            }
        }
    }
    
    /**
     * 显示消息
     */
    function showMessage(message, type = 'info') {
        // 创建消息元素
        const messageElement = document.createElement('div');
        messageElement.className = `message message-${type}`;
        messageElement.textContent = message;
        
        // 添加到页面
        const container = document.getElementById('contact-form') || document.body;
        container.appendChild(messageElement);
        
        // 自动消失
        setTimeout(() => {
            messageElement.classList.add('fade-out');
            setTimeout(() => {
                if (messageElement.parentNode) {
                    messageElement.parentNode.removeChild(messageElement);
                }
            }, 500);
        }, 5000);
    }
    
    /**
     * 重置表单
     */
    function resetForm() {
        const form = document.getElementById('contact-form');
        if (form) {
            form.reset();
            clearAllErrors();
        }
    }
    
    // 公共API
    window.contactForm = {
        init: initContactForm,
        validateForm: validateForm,
        submitForm: submitForm,
        setContactType: (type) => {
            if (['business', 'music'].includes(type)) {
                formState.currentType = type;
                updateFormForType(type);
            }
        }
    };
    
    // 自动初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initContactForm);
    } else {
        initContactForm();
    }
    
})();