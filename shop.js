const tokenCountEl = document.getElementById('tokenCount');
const tokenUpButton = document.getElementById('tokenUp');
const tokenDownButton = document.getElementById('tokenDown');

let tokenCount = 0;

function renderTokens() {
    tokenCountEl.textContent = tokenCount;
    tokenDownButton.disabled = tokenCount === 0;
}

tokenUpButton.addEventListener('click', () => {
    tokenCount++;
    renderTokens();
});

tokenDownButton.addEventListener('click', () => {
    if (tokenCount > 0) tokenCount--;
    renderTokens();
});

renderTokens();
