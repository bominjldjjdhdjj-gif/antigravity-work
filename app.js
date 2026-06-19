// OTT 사전 정의 딕셔너리 (OTT 종류 및 기본 구독료 정리)
const ottPresets = {
    netflix: { name: 'Netflix (넷플릭스)', price: 17000, color: '#e50914' },
    youtube: { name: 'YouTube Premium (유튜브 프리미엄)', price: 14900, color: '#ff0000' },
    disney: { name: 'Disney+ (디즈니 플러스)', price: 9900, color: '#0063e5' },
    wavve: { name: 'Wavve (웨이브)', price: 10900, color: '#1351f9' },
    tving: { name: 'Tving (티빙)', price: 13900, color: '#ff153c' },
    watcha: { name: 'Watcha (왓챠)', price: 12900, color: '#ff0558' }
};

// 애플리케이션 상태 데이터
let subscriptions = [];
let notifications = [];
let simDate = new Date(2026, 5, 19); // 2026년 6월 19일 (JavaScript Month는 0부터 시작)
let thresholds = {
    good: 500,
    bad: 2000
};
let syncPermission = false;

// 초기 데이터 셋업 (시각적 완성을 위해 기본 구독 2개 사전 추가)
const initialSubscriptions = [
    {
        id: 'init-netflix',
        name: 'Netflix (넷플릭스)',
        preset: 'netflix',
        price: 17000,
        billingDate: 5,
        watchTime: 4, // 4시간 시청
        color: '#e50914'
    },
    {
        id: 'init-youtube',
        name: 'YouTube Premium (유튜브 프리미엄)',
        preset: 'youtube',
        price: 14900,
        billingDate: 15,
        watchTime: 38, // 38시간 시청
        color: '#ff0000'
    }
];

// 초기화
window.addEventListener('DOMContentLoaded', () => {
    subscriptions = [...initialSubscriptions];
    updateThresholdLabels();
    updateSimDateLabel();
    calculateStats();
    renderCards();
    renderNotifications();
    lucide.createIcons();
});

// 프리셋 선택 시 처리
function handlePresetChange() {
    const presetSelect = document.getElementById('ott-preset');
    const customNameGroup = document.getElementById('custom-ott-name-group');
    const feeInput = document.getElementById('ott-fee');
    
    const selectedPreset = presetSelect.value;
    
    if (selectedPreset === 'custom') {
        customNameGroup.style.display = 'block';
        feeInput.value = '10000';
    } else {
        customNameGroup.style.display = 'none';
        feeInput.value = ottPresets[selectedPreset].price;
    }
}

// 가성비 슬라이더 텍스트 실시간 반영
function updateThresholdLabels() {
    const goodVal = parseInt(document.getElementById('threshold-good').value);
    const badVal = parseInt(document.getElementById('threshold-bad').value);
    
    // 최소한 '잘씀' 기준이 '가성비 없음'보다는 낮게 제한
    if (goodVal >= badVal) {
        document.getElementById('threshold-good').value = badVal - 100;
        return updateThresholdLabels();
    }
    
    thresholds.good = goodVal;
    thresholds.bad = badVal;
    
    document.getElementById('val-good').textContent = `${goodVal.toLocaleString()}원/h`;
    document.getElementById('val-bad').textContent = `${badVal.toLocaleString()}원/h`;
    
    document.getElementById('info-good').textContent = goodVal.toLocaleString();
    document.getElementById('info-good-mid').textContent = goodVal.toLocaleString();
    document.getElementById('info-bad-mid').textContent = badVal.toLocaleString();
    document.getElementById('info-bad').textContent = badVal.toLocaleString();
    
    // 가성비 기준이 변경되었으므로 카드 다시 렌더링
    renderCards();
    calculateStats();
}

// 시뮬레이션 날짜 텍스트 업데이트
function updateSimDateLabel() {
    const year = simDate.getFullYear();
    const month = String(simDate.getMonth() + 1).padStart(2, '0');
    const day = String(simDate.getDate()).padStart(2, '0');
    document.getElementById('current-sim-date').textContent = `${year}년 ${month}월 ${day}일`;
}

// 구독 추가하기
function addSubscription() {
    const presetSelect = document.getElementById('ott-preset');
    const customNameInput = document.getElementById('ott-name');
    const feeInput = document.getElementById('ott-fee');
    const dateInput = document.getElementById('ott-date');
    
    let name = '';
    let preset = presetSelect.value;
    let color = '#6366f1'; // 기본 인디고 컬러
    
    if (preset === 'custom') {
        name = customNameInput.value.trim();
        if (!name) {
            alert('OTT 이름을 입력해주세요.');
            customNameInput.focus();
            return;
        }
    } else {
        name = ottPresets[preset].name;
        color = ottPresets[preset].color;
    }
    
    const price = parseInt(feeInput.value);
    const billingDate = parseInt(dateInput.value);
    
    if (isNaN(price) || price < 0) {
        alert('올바른 구독료를 입력해주세요.');
        feeInput.focus();
        return;
    }
    
    if (isNaN(billingDate) || billingDate < 1 || billingDate > 31) {
        alert('올바른 결제일을 입력해주세요 (1~31일).');
        dateInput.focus();
        return;
    }
    
    // 이미 등록된 OTT인지 검사 (커스텀 제외한 프리셋의 경우 중복 방지)
    if (preset !== 'custom' && subscriptions.some(s => s.preset === preset)) {
        alert('이미 구독 중인 OTT입니다.');
        return;
    }
    
    const newSub = {
        id: 'ott-' + Date.now(),
        name,
        preset,
        price,
        billingDate,
        watchTime: 0, // 기본 시청 시간 0
        color
    };
    
    subscriptions.push(newSub);
    
    // 입력창 초기화
    if (preset === 'custom') {
        customNameInput.value = '';
    }
    
    calculateStats();
    renderCards();
    
    // UI 부드럽게 갱신
    lucide.createIcons();
}

// 구독 삭제하기
function deleteSubscription(id) {
    subscriptions = subscriptions.filter(s => s.id !== id);
    calculateStats();
    renderCards();
    lucide.createIcons();
}

// 수동 시청 시간 수정
function handleWatchTimeChange(id, value) {
    const sub = subscriptions.find(s => s.id === id);
    if (sub) {
        sub.watchTime = parseFloat(value);
        document.getElementById(`watch-display-${id}`).textContent = `${sub.watchTime}시간`;
        calculateStats();
        updateSingleCardUI(sub);
    }
}

// 모바일 권한 토글 변경
function handlePermissionChange() {
    const toggle = document.getElementById('sync-permission-toggle');
    const syncBtn = document.getElementById('btn-sync-time');
    syncPermission = toggle.checked;
    
    syncBtn.disabled = !syncPermission;
}

// 시청 시간 자동 동기화 (휴대폰 연동 시뮬레이션)
function simulateSyncTime() {
    if (!syncPermission) return;
    
    subscriptions.forEach(sub => {
        // 프리셋 성격에 따른 가상의 시청 시간 생성 (시간 단위)
        // 유튜브 프리미엄은 대개 많이 보고, 디즈니+ 등은 적게 보는 등 차별화
        let baseHours = 0;
        if (sub.preset === 'youtube') baseHours = Math.floor(Math.random() * 40) + 15; // 15~55시간
        else if (sub.preset === 'netflix') baseHours = Math.floor(Math.random() * 25) + 5; // 5~30시간
        else if (sub.preset === 'custom') baseHours = Math.floor(Math.random() * 15); // 0~15시간
        else baseHours = Math.floor(Math.random() * 10) + 1; // 1~11시간
        
        // 간혹 아예 보지 않는 시나리오 연출 (가성비 0 테스트를 위해 약 15% 확률로 0시간)
        if (Math.random() < 0.15) {
            baseHours = 0;
        }
        
        sub.watchTime = baseHours;
    });
    
    calculateStats();
    renderCards();
    lucide.createIcons();
}

// 통계 계산
function calculateStats() {
    const totalFee = subscriptions.reduce((sum, s) => sum + s.price, 0);
    const totalTime = subscriptions.reduce((sum, s) => sum + s.watchTime, 0);
    
    let avgEfficiency = 0;
    if (totalTime > 0) {
        avgEfficiency = Math.round(totalFee / totalTime);
    }
    
    document.getElementById('total-fee').textContent = `${totalFee.toLocaleString()}원`;
    document.getElementById('total-watch-time').textContent = `${totalTime}시간`;
    document.getElementById('average-efficiency').textContent = `${avgEfficiency.toLocaleString()}원 / h`;
}

// OTT 개별 카드 UI 업데이트 (실시간 가성비 게이지 및 텍스트 갱신)
function updateSingleCardUI(sub) {
    const cardEl = document.getElementById(`card-${sub.id}`);
    if (!cardEl) return;
    
    const effStatusEl = cardEl.querySelector('.efficiency-status');
    const statusCalcEl = cardEl.querySelector('.status-calc');
    const statusBadgeEl = cardEl.querySelector('.eff-status-badge');
    const recBannerContainer = cardEl.querySelector('.rec-banner-container');
    
    // 가성비 계산 및 0시간 예외 처리 (시간이 0인 경우 나눌 시 에러 방지)
    let hourlyRate = 0;
    let rating = '';
    let ratingClass = '';
    let ratingBadgeClass = '';
    let recHtml = '';
    
    if (sub.watchTime === 0) {
        hourlyRate = 0;
        rating = '가성비 없음 (미시청)';
        ratingClass = 'rec-danger';
        ratingBadgeClass = 'bg-danger';
        recHtml = `
            <div class="rec-banner rec-danger">
                <i data-lucide="alert-triangle"></i>
                <div>이번 달 시청 시간이 0시간입니다. <strong>해지를 강력 권유합니다!</strong> 돈이 낭비되고 있습니다.</div>
            </div>
        `;
    } else {
        hourlyRate = Math.round(sub.price / sub.watchTime);
        
        if (hourlyRate <= thresholds.good) {
            rating = '진짜 잘 쓰고 있음';
            ratingClass = 'rec-success';
            ratingBadgeClass = 'bg-success';
            recHtml = `
                <div class="rec-banner rec-success">
                    <i data-lucide="check-circle-2"></i>
                    <div>시간당 비용 ${hourlyRate.toLocaleString()}원으로 매우 알차게 사용하고 계십니다! 계속 구독을 유지하세요.</div>
                </div>
            `;
        } else if (hourlyRate >= thresholds.bad) {
            rating = '가성비 없음';
            ratingClass = 'rec-danger';
            ratingBadgeClass = 'bg-danger';
            recHtml = `
                <div class="rec-banner rec-danger">
                    <i data-lucide="alert-circle"></i>
                    <div>시간당 비용이 ${hourlyRate.toLocaleString()}원으로 매우 높습니다. <strong>구독 해지를 권장합니다.</strong></div>
                </div>
            `;
        } else {
            rating = '보통 / 괜찮음';
            ratingClass = 'rec-warning';
            ratingBadgeClass = 'bg-warning';
            recHtml = `
                <div class="rec-banner rec-warning">
                    <i data-lucide="info"></i>
                    <div>시간당 비용 ${hourlyRate.toLocaleString()}원으로 보통 수준입니다. 조금 더 자주 시청하면 효율이 좋아집니다.</div>
                </div>
            `;
        }
    }
    
    // UI 교체
    if (sub.watchTime === 0) {
        statusCalcEl.textContent = `0원 / h`;
    } else {
        statusCalcEl.textContent = `${hourlyRate.toLocaleString()}원 / h`;
    }
    
    statusBadgeEl.className = `eff-status-badge badge ${ratingBadgeClass}`;
    statusBadgeEl.textContent = rating;
    
    // 가성비 수준에 맞는 배경색 적용
    effStatusEl.style.backgroundColor = getRatingSoftColor(ratingBadgeClass);
    
    recBannerContainer.innerHTML = recHtml;
    lucide.createIcons();
}

function getRatingSoftColor(badgeClass) {
    if (badgeClass === 'bg-success') return 'rgba(16, 185, 129, 0.06)';
    if (badgeClass === 'bg-danger') return 'rgba(239, 68, 68, 0.06)';
    return 'rgba(245, 158, 11, 0.06)';
}

// OTT 카드 리스트 렌더링
function renderCards() {
    const container = document.getElementById('ott-cards-container');
    const emptyState = document.getElementById('empty-state-view');
    const countBadge = document.getElementById('ott-count');
    
    countBadge.textContent = `${subscriptions.length}개 구독 중`;
    
    if (subscriptions.length === 0) {
        container.innerHTML = '';
        emptyState.style.display = 'flex';
        return;
    }
    
    emptyState.style.display = 'none';
    
    let html = '';
    subscriptions.forEach(sub => {
        const nextBillingDate = getNextBillingDateStr(sub.billingDate);
        
        html += `
            <div class="ott-card" id="card-${sub.id}" style="--ott-theme-color: ${sub.color}">
                <div class="ott-card-header">
                    <div class="ott-info-title">
                        <h3>${sub.name}</h3>
                        <div class="ott-meta">다음 결제 예정일: ${nextBillingDate}</div>
                    </div>
                    <button class="btn-delete-ott" onclick="deleteSubscription('${sub.id}')" title="구독 제거">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>
                
                <div class="ott-metrics-row">
                    <div class="ott-metric">
                        <span class="m-label">월 구독료</span>
                        <span class="m-value">${sub.price.toLocaleString()}원</span>
                    </div>
                    <div class="ott-metric">
                        <span class="m-label">매월 결제일</span>
                        <span class="m-value">매월 ${sub.billingDate}일</span>
                    </div>
                </div>

                <div class="watch-adjuster">
                    <div class="watch-adjuster-header">
                        <label for="slider-${sub.id}">이번 달 시청 시간</label>
                        <span class="watch-time-display" id="watch-display-${sub.id}">${sub.watchTime}시간</span>
                    </div>
                    <div class="watch-input-wrapper">
                        <input type="range" id="slider-${sub.id}" min="0" max="100" step="1" value="${sub.watchTime}" 
                            oninput="handleWatchTimeChange('${sub.id}', this.value)">
                    </div>
                </div>

                <div class="efficiency-status">
                    <div class="eff-status-left">
                        <span class="status-title">1시간당 이용 단가</span>
                        <span class="status-calc">0원 / h</span>
                    </div>
                    <span class="eff-status-badge badge">보통</span>
                </div>

                <div class="rec-banner-container">
                    <!-- Dynamic Recommendation Banner -->
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
    
    // 각 카드 개별 평가 UI 빌드
    subscriptions.forEach(sub => updateSingleCardUI(sub));
}

// 다음 결제일 포맷 구하기
function getNextBillingDateStr(billingDate) {
    let year = simDate.getFullYear();
    let month = simDate.getMonth(); // 0-indexed
    let day = simDate.getDate();
    
    // 만약 현재 날짜의 일이 결제일보다 늦었다면 다음달 결제
    if (day >= billingDate) {
        month += 1;
        if (month > 11) {
            month = 0;
            year += 1;
        }
    }
    
    return `${year}년 ${String(month + 1).padStart(2, '0')}월 ${String(billingDate).padStart(2, '0')}일`;
}

// 한 달 경과 시뮬레이션 (결제일 도래 시 분석 보고서 발행 및 리셋)
function simulateBillingCycle() {
    if (subscriptions.length === 0) {
        alert('구독 중인 OTT가 없습니다. 먼저 구독을 추가해 주세요.');
        return;
    }
    
    // 현재 날짜 저장
    const currentMonthStr = `${simDate.getFullYear()}년 ${String(simDate.getMonth() + 1).padStart(2, '0')}월`;
    
    // 한 달 경과 처리 (현재 날짜에서 1개월 추가)
    simDate.setMonth(simDate.getMonth() + 1);
    updateSimDateLabel();
    
    // 각 등록된 OTT 정보를 순회하며 분석 (for 반복문 로직 구현)
    let addedAlerts = 0;
    
    subscriptions.forEach(sub => {
        let hourlyRate = 0;
        let rating = '';
        let message = '';
        let type = 'warning'; // success, warning, danger
        
        if (sub.watchTime === 0) {
            rating = '가성비 없음 (미시청)';
            type = 'danger';
            message = `한 달 동안 시청 기록이 0시간입니다. <strong>해지를 적극 권유합니다!</strong> 매월 ${sub.price.toLocaleString()}원이 불필요하게 결제되고 있습니다.`;
        } else {
            hourlyRate = Math.round(sub.price / sub.watchTime);
            
            if (hourlyRate <= thresholds.good) {
                rating = '최고 효율';
                type = 'success';
                message = `${currentMonthStr} 한 달 동안 총 ${sub.watchTime}시간을 시청하여 시간당 비용은 단 <strong>${hourlyRate.toLocaleString()}원</strong>입니다. 아주 알차게 사용 중입니다!`;
            } else if (hourlyRate >= thresholds.bad) {
                rating = '가성비 없음';
                type = 'danger';
                message = `${currentMonthStr} 한 달 동안 ${sub.watchTime}시간 시청에 그쳐 시간당 단가가 <strong>${hourlyRate.toLocaleString()}원</strong>으로 매우 비쌉니다. 구독 해지를 검토해 보세요.`;
            } else {
                rating = '보통 효율';
                type = 'warning';
                message = `${currentMonthStr} 한 달 동안 총 ${sub.watchTime}시간 시청하여 시간당 단가는 <strong>${hourlyRate.toLocaleString()}원</strong>입니다. 평균적인 효율성을 보이고 있습니다.`;
            }
        }
        
        // 알림 목록에 추가 (append 기능)
        notifications.unshift({
            id: 'noti-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
            date: `${simDate.getFullYear()}-${String(simDate.getMonth() + 1).padStart(2, '0')}-${String(sub.billingDate).padStart(2, '0')}`,
            title: `[분석보고] ${sub.name}`,
            rating: rating,
            type: type,
            message: message
        });
        
        addedAlerts++;
        
        // 결과 도출 이후 다시 초기화 기능: 결제와 분석이 이루어졌으므로 watchTime 변수를 0으로 리셋하고 새 달을 준비
        sub.watchTime = 0;
    });
    
    // 알림창 뱃지 수량 표시
    updateNotiBadge();
    
    // 카드 렌더링 (리셋된 시간 반영) 및 누적 알림창 갱신
    renderCards();
    renderNotifications();
    calculateStats();
    
    // 알림 드로어 열기
    toggleNotifications(true);
    
    alert(`${currentMonthStr} 기준 구독 정산이 완료되었습니다!\n총 ${addedAlerts}건의 가성비 알림이 발행되었으며, 다음 달을 위해 시청 시간이 0시간으로 리셋되었습니다.`);
}

// 알림창 개수 뱃지 업데이트
function updateNotiBadge() {
    const badge = document.getElementById('noti-badge');
    badge.textContent = notifications.length;
    if (notifications.length > 0) {
        badge.style.display = 'flex';
    } else {
        badge.style.display = 'none';
    }
}

// 알림창 드로어 열기/닫기
function toggleNotifications(forceOpen = null) {
    const drawer = document.getElementById('notification-drawer');
    const overlay = document.getElementById('drawer-overlay');
    
    const isOpen = drawer.classList.contains('active');
    const shouldOpen = forceOpen !== null ? forceOpen : !isOpen;
    
    if (shouldOpen) {
        drawer.classList.add('active');
        overlay.classList.add('active');
    } else {
        drawer.classList.remove('active');
        overlay.classList.remove('active');
    }
}

// 알림 내역 리스트 렌더링 (for 문 활용하여 알림창 내역 보여주기)
function renderNotifications() {
    const container = document.getElementById('notification-list-container');
    
    if (notifications.length === 0) {
        container.innerHTML = `
            <div class="no-notifications">
                <i data-lucide="inbox"></i>
                <p>도출된 분석 알림이 아직 없습니다.</p>
                <p class="desc">"한 달 경과 (결제일 도래 및 정산)" 버튼을 누르면 구독 효율을 분석하고 알림을 차례로 누적합니다.</p>
            </div>
        `;
        // Lucide 아이콘 적용
        lucide.createIcons();
        return;
    }
    
    let html = '';
    // 누적된 알림을 보여주는 루프
    for (let i = 0; i < notifications.length; i++) {
        const noti = notifications[i];
        let statusBadgeClass = '';
        if (noti.type === 'success') statusBadgeClass = 'bg-success';
        else if (noti.type === 'danger') statusBadgeClass = 'bg-danger';
        else statusBadgeClass = 'bg-warning';
        
        html += `
            <div class="noti-item">
                <div class="noti-item-header">
                    <span class="noti-title">
                        <i data-lucide="${noti.type === 'success' ? 'check-circle-2' : (noti.type === 'danger' ? 'alert-triangle' : 'info')}" 
                           style="color: var(--color-${noti.type === 'danger' ? 'danger' : (noti.type === 'success' ? 'success' : 'warning')}); width: 14px; height: 14px;"></i>
                        ${noti.title}
                    </span>
                    <span class="noti-date">${noti.date}</span>
                </div>
                <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 4px;">
                    <span class="badge ${statusBadgeClass}">${noti.rating}</span>
                </div>
                <p class="noti-content">${noti.message}</p>
            </div>
        `;
    }
    
    container.innerHTML = html;
    lucide.createIcons();
}
