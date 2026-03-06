// 日记应用主程序

// 页面切换
function showPage(pageName) {
    // 隐藏所有页面
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    
    // 显示目标页面
    document.getElementById(pageName + '-page').classList.add('active');
    
    // 更新导航按钮状态
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
}

// 初始化日期为今天
document.addEventListener('DOMContentLoaded', function() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('diary-date').value = today;
    
    // 监听字数统计
    const textarea = document.getElementById('diary-content');
    const charCount = document.getElementById('char-count');
    
    textarea.addEventListener('input', function() {
        charCount.textContent = this.value.length;
    });
    
    // 监听文件选择
    const fileInput = document.getElementById('diary-attachment');
    fileInput.addEventListener('change', handleFileSelect);
});

// 已选择的文件列表
let selectedFiles = [];

// 处理文件选择
function handleFileSelect(event) {
    const files = Array.from(event.target.files);
    selectedFiles = selectedFiles.concat(files);
    updateFileList();
}

// 更新文件列表显示
function updateFileList() {
    const fileList = document.getElementById('file-list');
    fileList.innerHTML = '';
    
    selectedFiles.forEach((file, index) => {
        const fileItem = document.createElement('div');
        fileItem.className = 'file-item';
        fileItem.innerHTML = `
            <span>📎 ${file.name} (${formatFileSize(file.size)})</span>
            <button onclick="removeFile(${index})">删除</button>
        `;
        fileList.appendChild(fileItem);
    });
}

// 格式化文件大小
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// 删除文件
function removeFile(index) {
    selectedFiles.splice(index, 1);
    updateFileList();
}

// 保存日记
function saveDiary() {
    const date = document.getElementById('diary-date').value;
    const content = document.getElementById('diary-content').value.trim();
    
    if (!date) {
        showToast('请选择日期', 'error');
        return;
    }
    
    if (!content) {
        showToast('请输入日记内容', 'error');
        return;
    }
    
    if (content.length > 10000) {
        showToast('日记内容不能超过10000字', 'error');
        return;
    }
    
    // 创建日记对象
    const diary = {
        id: Date.now(),
        date: date,
        content: content,
        timestamp: new Date().toISOString(),
        attachments: []
    };
    
    // 处理附件
    if (selectedFiles.length > 0) {
        selectedFiles.forEach(file => {
            const reader = new FileReader();
            reader.onload = function(e) {
                diary.attachments.push({
                    name: file.name,
                    type: file.type,
                    size: file.size,
                    data: e.target.result
                });
                
                // 所有文件读取完成后保存
                if (diary.attachments.length === selectedFiles.length) {
                    saveToStorage(diary);
                }
            };
            reader.readAsDataURL(file);
        });
    } else {
        saveToStorage(diary);
    }
}

// 保存到本地存储
function saveToStorage(diary) {
    // 获取现有日记
    let diaries = JSON.parse(localStorage.getItem('diaries') || '[]');
    
    // 检查是否已有同一天的日记，有则更新，无则添加
    const existingIndex = diaries.findIndex(d => d.date === diary.date);
    if (existingIndex >= 0) {
        diaries[existingIndex] = diary;
    } else {
        diaries.push(diary);
    }
    
    // 保存到localStorage
    localStorage.setItem('diaries', JSON.stringify(diaries));
    
    showToast('日记保存成功！', 'success');
    
    // 清空表单
    rewriteDiary();
}

// 重写日记（清空）
function rewriteDiary() {
    document.getElementById('diary-content').value = '';
    document.getElementById('char-count').textContent = '0';
    document.getElementById('diary-attachment').value = '';
    selectedFiles = [];
    updateFileList();
    
    // 重置日期为今天
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('diary-date').value = today;
}

// 切换查询类型
function toggleQueryType() {
    const queryType = document.querySelector('input[name="query-type"]:checked').value;
    
    if (queryType === 'single') {
        document.getElementById('single-date-query').style.display = 'flex';
        document.getElementById('single-date-query').style.flexDirection = 'column';
        document.getElementById('range-date-query').style.display = 'none';
    } else {
        document.getElementById('single-date-query').style.display = 'none';
        document.getElementById('range-date-query').style.display = 'flex';
        document.getElementById('range-date-query').style.flexDirection = 'column';
    }
}

// 查询日记
function queryDiary() {
    const queryType = document.querySelector('input[name="query-type"]:checked').value;
    const resultsContainer = document.getElementById('query-results');
    
    // 获取所有日记
    const diaries = JSON.parse(localStorage.getItem('diaries') || '[]');
    
    if (diaries.length === 0) {
        resultsContainer.innerHTML = '<p class="no-data">暂无日记记录</p>';
        return;
    }
    
    let filteredDiaries = [];
    
    if (queryType === 'single') {
        // 单日查询
        const queryDate = document.getElementById('query-single-date').value;
        if (!queryDate) {
            showToast('请选择查询日期', 'error');
            return;
        }
        filteredDiaries = diaries.filter(d => d.date === queryDate);
    } else {
        // 区间查询
        const startDate = document.getElementById('query-start-date').value;
        const endDate = document.getElementById('query-end-date').value;
        
        if (!startDate || !endDate) {
            showToast('请选择起始和结束日期', 'error');
            return;
        }
        
        if (startDate > endDate) {
            showToast('起始日期不能晚于结束日期', 'error');
            return;
        }
        
        filteredDiaries = diaries.filter(d => {
            return d.date >= startDate && d.date <= endDate;
        });
    }
    
    // 按日期降序排列
    filteredDiaries.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    // 显示结果
    displayResults(filteredDiaries);
}

// 显示查询结果
function displayResults(diaries) {
    const resultsContainer = document.getElementById('query-results');
    
    if (diaries.length === 0) {
        resultsContainer.innerHTML = '<p class="no-data">未找到符合条件的日记</p>';
        return;
    }
    
    let html = '';
    diaries.forEach(diary => {
        const date = new Date(diary.date);
        const dateStr = date.toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long'
        });
        
        const timeStr = new Date(diary.timestamp).toLocaleTimeString('zh-CN', {
            hour: '2-digit',
            minute: '2-digit'
        });
        
        // 内容预览（前20个字符）
        const preview = diary.content.substring(0, 20);
        const hasMore = diary.content.length > 20;
        
        html += `
            <div class="result-item">
                <div class="result-header">
                    <span class="result-date">${dateStr}</span>
                    <span class="result-time">记录时间：${timeStr}</span>
                </div>
                <div class="result-preview" onclick="showDetail(${diary.id})">
                    ${preview}${hasMore ? '<span class="expand-btn">...</span>' : ''}
                </div>
                ${diary.attachments && diary.attachments.length > 0 ? `
                    <div class="result-attachments">
                        ${diary.attachments.map(att => `
                            <a href="${att.data}" download="${att.name}" class="attachment-link" onclick="event.stopPropagation();">
                                📎 ${att.name}
                            </a>
                        `).join('')}
                    </div>
                ` : ''}
            </div>
        `;
    });
    
    resultsContainer.innerHTML = html;
}

// 显示详情弹窗
function showDetail(diaryId) {
    const diaries = JSON.parse(localStorage.getItem('diaries') || '[]');
    const diary = diaries.find(d => d.id === diaryId);
    
    if (!diary) return;
    
    const date = new Date(diary.date);
    const dateStr = date.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        weekday: 'long'
    });
    
    const timeStr = new Date(diary.timestamp).toLocaleString('zh-CN');
    
    document.getElementById('modal-date').textContent = dateStr;
    document.getElementById('modal-time').textContent = '记录时间：' + timeStr;
    document.getElementById('modal-content').textContent = diary.content;
    
    // 附件列表
    const attachmentsDiv = document.getElementById('modal-attachments');
    if (diary.attachments && diary.attachments.length > 0) {
        attachmentsDiv.innerHTML = `
            <h4>📎 附件 (${diary.attachments.length}个)</h4>
            ${diary.attachments.map(att => `
                <a href="${att.data}" download="${att.name}" class="attachment-link">
                    📎 ${att.name} (${formatFileSize(att.size)})
                </a>
            `).join('')}
        `;
    } else {
        attachmentsDiv.innerHTML = '';
    }
    
    // 显示弹窗
    document.getElementById('detail-modal').classList.add('active');
}

// 关闭弹窗
function closeModal() {
    document.getElementById('detail-modal').classList.remove('active');
}

// 点击弹窗外部关闭
window.onclick = function(event) {
    const modal = document.getElementById('detail-modal');
    if (event.target === modal) {
        closeModal();
    }
}

// 显示提示消息
function showToast(message, type = 'success') {
    // 移除现有toast
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }
    
    // 创建新toast
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    // 3秒后移除
    setTimeout(() => {
        toast.remove();
    }, 3000);
}
