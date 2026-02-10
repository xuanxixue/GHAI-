class AINovelAssistant {
    constructor() {
        this.apiKey = localStorage.getItem('apiKey') || '';
        this.messages = [];
        this.currentAgent = null;
        this.currentSessionId = null;
        this.currentSessionName = null;
        this.db = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadApiKey();
        this.updateApiStatus();
        this.initDatabase();
        this.showWelcomeMessage();
    }

    bindEvents() {
        // 发送消息
        document.getElementById('send-message').addEventListener('click', () => this.sendMessage());
        document.getElementById('user-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        // 智能体卡片点击
        document.querySelectorAll('.agent-card').forEach(card => {
            card.addEventListener('click', () => {
                const agent = card.dataset.agent;
                this.selectAgent(agent);
            });
        });

        // API密钥管理
        document.getElementById('save-api-key').addEventListener('click', () => this.saveApiKey());

        // 对话控制
        document.getElementById('clear-chat').addEventListener('click', () => this.clearChat());
        document.getElementById('export-chat').addEventListener('click', () => this.exportChat());

        // 会话管理
        document.getElementById('new-session').addEventListener('click', () => this.createSession());
        document.getElementById('save-session').addEventListener('click', () => this.saveSession());
        document.getElementById('load-sessions').addEventListener('click', () => this.openSessionsModal());

        // 模态框控制
        document.getElementById('close-modal').addEventListener('click', () => this.closeModal());
        document.getElementById('download-docx').addEventListener('click', () => this.downloadDocx());
        document.getElementById('copy-text').addEventListener('click', () => this.copyText());
        document.getElementById('close-sessions-modal').addEventListener('click', () => this.closeSessionsModal());

        // 其他控制
        document.getElementById('theme-toggle').addEventListener('click', () => this.toggleTheme());
        document.getElementById('help-button').addEventListener('click', () => this.showHelp());
    }

    loadApiKey() {
        const apiKeyInput = document.getElementById('api-key');
        apiKeyInput.value = this.apiKey;
    }

    saveApiKey() {
        const apiKeyInput = document.getElementById('api-key');
        this.apiKey = apiKeyInput.value;
        localStorage.setItem('apiKey', this.apiKey);
        this.updateApiStatus();
        this.showNotification('API密钥已保存');
    }

    updateApiStatus() {
        const statusDot = document.getElementById('api-status');
        if (this.apiKey) {
            statusDot.classList.add('connected');
        } else {
            statusDot.classList.remove('connected');
        }
    }

    selectAgent(agent) {
        // 移除所有活跃状态
        document.querySelectorAll('.agent-card').forEach(card => {
            card.classList.remove('active');
        });
        // 添加当前活跃状态
        document.querySelector(`[data-agent="${agent}"]`).classList.add('active');
        this.currentAgent = agent;
        
        // 生成对应的提示词
        const prompt = this.generateAgentPrompt(agent);
        this.addMessage('system', prompt);
    }

    generateAgentPrompt(agent) {
        const prompts = {
            world: '你是一个专业的小说世界观生成智能体。用户只需要输入一句话，你就能够基于这句话生成详细、富有创意的小说故事背景和世界观。请确保生成的内容包括：世界设定、历史背景、社会结构、主要势力、特殊规则或魔法系统等要素。生成的内容应该逻辑自洽，富有想象力，能够为后续的小说创作提供完整的基础。',
            characters: '你是一个专业的小说角色库生成智能体。用户会输入小说的故事背景、世界观以及他们的想法，你需要基于这些信息生成详细的角色库。角色库应该包括：角色名字、角色类型（主角/配角/临时角色）、角色关系网、角色性格特点、角色背景故事等要素。生成的角色应该符合世界观设定，角色关系网应该清晰合理，能够为后续的小说创作提供丰富的角色资源。',
            outline: '你是一个专业的小说大纲生成智能体。用户会输入小说的故事背景、世界观、角色库以及篇幅选择，你需要基于这些信息生成详细的小说大纲。大纲应该包括：小说的整体结构、主要情节发展、关键转折点、章节划分等要素。生成的大纲应该逻辑清晰，情节紧凑，能够为后续的章节生成提供明确的指导。',
            chapters: '你是一个专业的小说章节生成智能体。用户会输入小说的故事背景、世界观、角色库、小说大纲，你需要基于这些信息一章一章地生成小说章节内容。生成的章节内容应该符合大纲要求，人物刻画生动，情节发展自然，语言流畅优美，能够吸引读者的阅读兴趣。',
            polish: '你是一个专业的小说润色智能体。用户会提供需要润色的文本，你需要对其进行优化和改进。润色应该包括：语言表达的优化、逻辑结构的调整、情感表达的增强、细节描写的丰富等方面。润色后的文本应该更加流畅优美，更具感染力，同时保持原文的核心内容和风格。'
        };
        return prompts[agent] || prompts.world;
    }

    sendMessage() {
        const userInput = document.getElementById('user-input');
        const message = userInput.value.trim();
        
        if (!message) return;

        // 检查是否使用@智能体调用
        const agentMatch = message.match(/@(\w+)智能\s*(.+)/);
        if (agentMatch) {
            const agentName = agentMatch[1];
            const content = agentMatch[2];
            this.handleAgentCall(agentName, content);
        } else {
            // 普通消息或当前智能体处理
            this.addMessage('user', message);
            userInput.value = '';
            
            if (this.currentAgent) {
                this.generateResponse(message, this.currentAgent);
            } else {
                this.addMessage('ai', '请先选择一个智能体或使用@智能体调用方式');
            }
        }

        userInput.value = '';
    }

    handleAgentCall(agentName, content) {
        const agentMap = {
            '世界观': 'world',
            '角色': 'characters',
            '大纲': 'outline',
            '章节': 'chapters',
            '润色': 'polish'
        };

        const agent = agentMap[agentName];
        if (agent) {
            this.selectAgent(agent);
            this.addMessage('user', content);
            this.generateResponse(content, agent);
        } else {
            this.addMessage('ai', '未知的智能体，请使用@世界观智能、@角色智能、@大纲智能、@章节智能、@润色智能');
        }
    }

    async generateResponse(content, agent) {
        if (!this.apiKey) {
            this.addMessage('ai', '请先在顶部输入智谱AI API密钥');
            return;
        }

        // 显示加载状态
        const loadingMessage = this.addMessage('ai', '正在生成...', true);

        try {
            const response = await this.callZhipuApi(content, agent);
            this.updateMessage(loadingMessage, response);
        } catch (error) {
            this.updateMessage(loadingMessage, `生成失败: ${error.message}`);
        }
    }

    async callZhipuApi(content, agent) {
        const url = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';
        const messages = [
            {
                role: 'system',
                content: this.generateAgentPrompt(agent) + '\n\n输出要求：\n1. 不要使用**或*等markdown标记\n2. 内容要合理分段，使用换行符分隔不同部分\n3. 保持内容清晰易读'
            },
            {
                role: 'user',
                content: content
            }
        ];

        const payload = {
            model: 'glm-4.7-flash',
            messages: messages,
            thinking: {
                type: 'enabled'
            },
            max_tokens: 65536,
            temperature: 1.0
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error(`API错误: ${response.statusText}`);
        }

        const data = await response.json();
        return data.choices[0].message.content;
    }

    addMessage(role, content, isLoading = false) {
        const messageHistory = document.getElementById('message-history');
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${role === 'user' ? 'user-message' : 'ai-message'}`;
        
        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';
        // 处理换行符，将\n替换为<br>标签以正确显示分段
        messageContent.innerHTML = content.replace(/\n/g, '<br>');
        // 移除可能的markdown标记
        messageContent.innerHTML = messageContent.innerHTML.replace(/\*\*/g, '').replace(/\*/g, '');
        
        messageDiv.appendChild(messageContent);
        
        // 添加操作按钮（仅AI消息）
        if (role === 'ai' && !isLoading) {
            const messageActions = document.createElement('div');
            messageActions.className = 'message-actions';
            
            const copyBtn = document.createElement('button');
            copyBtn.className = 'action-btn';
            copyBtn.textContent = '复制';
            copyBtn.addEventListener('click', () => this.copyToClipboard(content));
            
            const downloadBtn = document.createElement('button');
            downloadBtn.className = 'action-btn';
            downloadBtn.textContent = '下载';
            downloadBtn.addEventListener('click', () => this.openDownloadModal(content));
            
            const saveBtn = document.createElement('button');
            saveBtn.className = 'action-btn';
            saveBtn.textContent = '保存';
            saveBtn.addEventListener('click', () => this.saveSession());
            
            messageActions.appendChild(copyBtn);
            messageActions.appendChild(downloadBtn);
            messageActions.appendChild(saveBtn);
            messageDiv.appendChild(messageActions);
        }

        messageHistory.appendChild(messageDiv);
        messageHistory.scrollTop = messageHistory.scrollHeight;
        
        // 保存消息到历史记录
        if (!isLoading) {
            this.messages.push({ role, content, timestamp: new Date() });
        }
        
        return messageDiv;
    }

    updateMessage(messageDiv, content) {
        const contentDiv = messageDiv.querySelector('.message-content');
        // 处理换行符，将\n替换为<br>标签以正确显示分段
        contentDiv.innerHTML = content.replace(/\n/g, '<br>');
        // 移除可能的markdown标记
        contentDiv.innerHTML = contentDiv.innerHTML.replace(/\*\*/g, '').replace(/\*/g, '');
        
        // 添加操作按钮
        if (!messageDiv.querySelector('.message-actions')) {
            const messageActions = document.createElement('div');
            messageActions.className = 'message-actions';
            
            const copyBtn = document.createElement('button');
            copyBtn.className = 'action-btn';
            copyBtn.textContent = '复制';
            copyBtn.addEventListener('click', () => this.copyToClipboard(content));
            
            const downloadBtn = document.createElement('button');
            downloadBtn.className = 'action-btn';
            downloadBtn.textContent = '下载';
            downloadBtn.addEventListener('click', () => this.openDownloadModal(content));
            
            messageActions.appendChild(copyBtn);
            messageActions.appendChild(downloadBtn);
            messageDiv.appendChild(messageActions);
        }
    }

    showWelcomeMessage() {
        const welcomeMessage = '欢迎使用AI小说创作助手！\n\n我是一个包含5个智能体的协作平台，能够帮助您完成小说创作的全过程：\n\n1. 世界观生成智能体 - 输入一句话生成详细世界观\n2. 角色库生成智能体 - 基于背景生成角色库和关系网\n3. 大纲生成智能体 - 生成小说完整大纲\n4. 章节生成智能体 - 逐章生成小说内容\n5. 润色工具 - 优化文本质量\n\n您可以通过两种方式使用智能体：\n- 点击左侧智能体卡片选择\n- 使用@智能体调用（例如：@世界观智能 科幻世界）\n\n请先在顶部输入您的智谱AI API密钥以开始使用。';
        
        this.addMessage('ai', welcomeMessage);
    }

    clearChat() {
        const messageHistory = document.getElementById('message-history');
        messageHistory.innerHTML = '';
        this.messages = [];
        this.showWelcomeMessage();
    }

    exportChat() {
        const chatText = this.messages.map(msg => {
            const role = msg.role === 'user' ? '用户' : 'AI';
            return `${role}: ${msg.content}\n`;
        }).join('\n');
        
        this.openDownloadModal(chatText, '对话历史');
    }

    openDownloadModal(content, defaultTitle = '文档') {
        const modal = document.getElementById('download-modal');
        const titleInput = document.getElementById('document-title');
        titleInput.value = defaultTitle;
        
        // 保存当前要下载的内容
        this.currentDownloadContent = content;
        
        modal.classList.add('show');
    }

    closeModal() {
        const modal = document.getElementById('download-modal');
        modal.classList.remove('show');
        this.currentDownloadContent = null;
    }

    downloadDocx() {
        if (!this.currentDownloadContent) return;
        
        const title = document.getElementById('document-title').value || '文档';
        const content = this.currentDownloadContent;
        
        // 由于浏览器环境限制，这里使用简单的文本下载
        // 实际项目中可以使用docx.js等库生成真正的docx文件
        this.downloadFile(content, `${title}.txt`, 'text/plain');
        this.closeModal();
        this.showNotification('文件已下载');
    }

    copyText() {
        if (!this.currentDownloadContent) return;
        
        this.copyToClipboard(this.currentDownloadContent);
        this.closeModal();
        this.showNotification('文本已复制到剪贴板');
    }

    copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            this.showNotification('文本已复制到剪贴板');
        }).catch(err => {
            console.error('复制失败:', err);
            this.showNotification('复制失败，请手动复制');
        });
    }

    downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    }

    toggleTheme() {
        document.body.classList.toggle('dark-theme');
        this.showNotification('主题已切换');
    }

    showHelp() {
        const helpMessage = '使用帮助：\n\n1. 智能体调用方式：\n   - @世界观智能 输入一句话生成世界观\n   - @角色智能 输入背景和想法生成角色库\n   - @大纲智能 输入背景、角色库和篇幅生成大纲\n   - @章节智能 输入背景、角色库、大纲生成章节\n   - @润色智能 输入需要润色的文本\n\n2. 功能说明：\n   - 复制：复制生成的文本到剪贴板\n   - 下载：将文本下载为文件\n   - 清空对话：清除当前对话历史\n   - 导出对话：导出完整对话历史\n\n3. 注意事项：\n   - 请确保输入有效的智谱AI API密钥\n   - 生成内容可能需要一些时间，请耐心等待\n   - 可以根据需要调整输入内容以获得更好的结果';
        
        this.addMessage('ai', helpMessage);
    }

    showNotification(message) {
        // 创建通知元素
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            background: rgba(94, 234, 212, 0.9);
            color: #0f172a;
            border-radius: 6px;
            font-size: 14px;
            font-weight: 500;
            z-index: 10000;
            animation: slideIn 0.3s ease-out;
        `;
        
        document.body.appendChild(notification);
        
        // 3秒后移除通知
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease-in';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }

    // 数据库初始化
    initDatabase() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open('AINovelAssistantDB', 1);

            request.onerror = () => {
                console.error('数据库打开失败');
                reject('数据库打开失败');
            };

            request.onsuccess = (event) => {
                this.db = event.target.result;
                console.log('数据库打开成功');
                this.loadSessions();
                resolve();
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                
                // 创建会话表
                if (!db.objectStoreNames.contains('sessions')) {
                    const sessionStore = db.createObjectStore('sessions', { keyPath: 'id', autoIncrement: true });
                    sessionStore.createIndex('name', 'name', { unique: false });
                    sessionStore.createIndex('createdAt', 'createdAt', { unique: false });
                }
                
                // 创建消息表
                if (!db.objectStoreNames.contains('messages')) {
                    const messageStore = db.createObjectStore('messages', { keyPath: 'id', autoIncrement: true });
                    messageStore.createIndex('sessionId', 'sessionId', { unique: false });
                    messageStore.createIndex('createdAt', 'createdAt', { unique: false });
                }
            };
        });
    }

    // 创建新会话
    createSession(name = null) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject('数据库未初始化');
                return;
            }

            const sessionName = name || this.generateSessionName();
            const session = {
                name: sessionName,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            const transaction = this.db.transaction(['sessions'], 'readwrite');
            const sessionStore = transaction.objectStore('sessions');
            const request = sessionStore.add(session);

            request.onsuccess = (event) => {
                this.currentSessionId = event.target.result;
                this.currentSessionName = sessionName;
                this.messages = [];
                this.clearChat();
                this.showWelcomeMessage();
                this.showNotification(`已创建新会话: ${sessionName}`);
                this.loadSessions();
                resolve(this.currentSessionId);
            };

            request.onerror = () => {
                reject('创建会话失败');
            };
        });
    }

    // 生成会话名称
    generateSessionName() {
        const now = new Date();
        const timestamp = now.toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
        return `会话 ${timestamp}`;
    }

    // 保存会话
    saveSession() {
        if (!this.currentSessionId) {
            this.createSession();
            return;
        }

        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject('数据库未初始化');
                return;
            }

            const transaction = this.db.transaction(['sessions', 'messages'], 'readwrite');
            const sessionStore = transaction.objectStore('sessions');
            const messageStore = transaction.objectStore('messages');

            // 更新会话信息
            const sessionUpdateRequest = sessionStore.get(this.currentSessionId);
            sessionUpdateRequest.onsuccess = () => {
                const session = sessionUpdateRequest.result;
                session.updatedAt = new Date().toISOString();
                sessionStore.put(session);

                // 清除旧消息
                const messageIndex = messageStore.index('sessionId');
                const oldMessagesRequest = messageIndex.openCursor(this.currentSessionId);
                oldMessagesRequest.onsuccess = (event) => {
                    const cursor = event.target.result;
                    if (cursor) {
                        messageStore.delete(cursor.value.id);
                        cursor.continue();
                    } else {
                        // 保存新消息
                        this.messages.forEach((message, index) => {
                            messageStore.add({
                                sessionId: this.currentSessionId,
                                role: message.role,
                                content: message.content,
                                createdAt: message.timestamp || new Date().toISOString(),
                                order: index
                            });
                        });
                    }
                };
            };

            transaction.oncomplete = () => {
                this.showNotification('会话已保存');
                resolve();
            };

            transaction.onerror = () => {
                reject('保存会话失败');
            };
        });
    }

    // 加载会话列表
    loadSessions() {
        if (!this.db) return;

        const transaction = this.db.transaction(['sessions'], 'readonly');
        const sessionStore = transaction.objectStore('sessions');
        const request = sessionStore.getAll();

        request.onsuccess = (event) => {
            const sessions = event.target.result;
            this.updateSessionListUI(sessions);
        };
    }

    // 打开会话模态框
    openSessionsModal() {
        const modal = document.getElementById('sessions-modal');
        this.loadSessions();
        modal.classList.add('show');
    }

    // 关闭会话模态框
    closeSessionsModal() {
        const modal = document.getElementById('sessions-modal');
        modal.classList.remove('show');
    }

    // 更新会话列表UI
    updateSessionListUI(sessions) {
        const sessionsList = document.getElementById('sessions-list');
        if (!sessionsList) return;

        sessionsList.innerHTML = '';

        if (sessions.length === 0) {
            sessionsList.innerHTML = '<div class="no-sessions">暂无保存的会话</div>';
            return;
        }

        sessions.forEach(session => {
            const sessionItem = document.createElement('div');
            sessionItem.className = 'session-item';
            
            const sessionInfo = document.createElement('div');
            sessionInfo.className = 'session-info';
            
            const sessionName = document.createElement('div');
            sessionName.className = 'session-name';
            sessionName.textContent = session.name;
            
            const sessionTime = document.createElement('div');
            sessionTime.className = 'session-time';
            sessionTime.textContent = new Date(session.updatedAt).toLocaleString('zh-CN');
            
            sessionInfo.appendChild(sessionName);
            sessionInfo.appendChild(sessionTime);
            
            const sessionActions = document.createElement('div');
            sessionActions.className = 'session-actions';
            
            const loadBtn = document.createElement('button');
            loadBtn.className = 'action-btn';
            loadBtn.textContent = '加载';
            loadBtn.addEventListener('click', () => {
                this.loadSession(session.id);
                this.closeSessionsModal();
            });
            
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'action-btn';
            deleteBtn.textContent = '删除';
            deleteBtn.style.backgroundColor = 'rgba(239, 68, 68, 0.2)';
            deleteBtn.addEventListener('click', () => {
                if (confirm('确定要删除这个会话吗？')) {
                    this.deleteSession(session.id);
                }
            });
            
            sessionActions.appendChild(loadBtn);
            sessionActions.appendChild(deleteBtn);
            
            sessionItem.appendChild(sessionInfo);
            sessionItem.appendChild(sessionActions);
            sessionsList.appendChild(sessionItem);
        });
    }

    // 加载会话
    loadSession(sessionId) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject('数据库未初始化');
                return;
            }

            const transaction = this.db.transaction(['sessions', 'messages'], 'readonly');
            const sessionStore = transaction.objectStore('sessions');
            const messageStore = transaction.objectStore('messages');

            // 加载会话信息
            const sessionRequest = sessionStore.get(sessionId);
            sessionRequest.onsuccess = () => {
                const session = sessionRequest.result;
                this.currentSessionId = sessionId;
                this.currentSessionName = session.name;

                // 加载消息
                const messageIndex = messageStore.index('sessionId');
                const messageRequest = messageIndex.openCursor(sessionId);
                const messages = [];

                messageRequest.onsuccess = (event) => {
                    const cursor = event.target.result;
                    if (cursor) {
                        messages.push({
                            role: cursor.value.role,
                            content: cursor.value.content,
                            timestamp: cursor.value.createdAt
                        });
                        cursor.continue();
                    } else {
                        // 按顺序排序消息
                        messages.sort((a, b) => {
                            return new Date(a.timestamp) - new Date(b.timestamp);
                        });

                        this.messages = messages;
                        this.clearChat();
                        messages.forEach(msg => {
                            this.addMessage(msg.role, msg.content);
                        });
                        this.showNotification(`已加载会话: ${session.name}`);
                        resolve();
                    }
                };
            };

            sessionRequest.onerror = () => {
                reject('加载会话失败');
            };
        });
    }

    // 删除会话
    deleteSession(sessionId) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject('数据库未初始化');
                return;
            }

            const transaction = this.db.transaction(['sessions', 'messages'], 'readwrite');
            const sessionStore = transaction.objectStore('sessions');
            const messageStore = transaction.objectStore('messages');

            // 删除会话消息
            const messageIndex = messageStore.index('sessionId');
            const oldMessagesRequest = messageIndex.openCursor(sessionId);
            oldMessagesRequest.onsuccess = (event) => {
                const cursor = event.target.result;
                if (cursor) {
                    messageStore.delete(cursor.value.id);
                    cursor.continue();
                }
            };

            // 删除会话
            sessionStore.delete(sessionId);

            transaction.oncomplete = () => {
                if (this.currentSessionId === sessionId) {
                    this.currentSessionId = null;
                    this.currentSessionName = null;
                    this.messages = [];
                    this.clearChat();
                    this.showWelcomeMessage();
                }
                this.showNotification('会话已删除');
                this.loadSessions();
                resolve();
            };

            transaction.onerror = () => {
                reject('删除会话失败');
            };
        });
    }

    // 保存消息到数据库
    saveMessageToDatabase(message) {
        if (!this.currentSessionId || !this.db) return;

        const transaction = this.db.transaction(['messages'], 'readwrite');
        const messageStore = transaction.objectStore('messages');
        messageStore.add({
            sessionId: this.currentSessionId,
            role: message.role,
            content: message.content,
            createdAt: message.timestamp || new Date().toISOString(),
            order: this.messages.length - 1
        });
    }
}

// 添加动画样式
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// 初始化应用
window.addEventListener('DOMContentLoaded', () => {
    new AINovelAssistant();
});