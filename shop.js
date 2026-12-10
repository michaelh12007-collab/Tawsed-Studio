let tokenNum = 0;
const tokenUp = document.getElementById('tokenUp');
const tokenDown = document.getElementById('tokenDown');
const tokenCount = document.getElementById('tokenCount');

function updateTokenCount(change) {
    tokenNum = Math.max(0, tokenNum + change);

    if (tokenCount) {
        tokenCount.textContent = tokenNum;
    }
}

tokenUp?.addEventListener('click', () => updateTokenCount(1));
tokenDown?.addEventListener('click', () => updateTokenCount(-1));