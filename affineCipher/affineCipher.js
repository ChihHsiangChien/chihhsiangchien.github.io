// Affine Cipher 加密和解密

document.addEventListener('dblclick', (e) => {
    e.preventDefault();
});

function mod(n, m) {
    return ((n % m) + m) % m;
}

function modInverse(a, m) {
    const aNorm = mod(a, m);
    for (let x = 1; x < m; x++) {
        if ((aNorm * x) % m === 1) {
            return x;
        }
    }
    return null;
}

function isCoprime(a, b) {
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y !== 0) {
        const temp = y;
        y = x % y;
        x = temp;
    }
    return x === 1;
}

function showError(el, message) {
    el.textContent = message;
    el.hidden = false;
}

function clearError(el) {
    el.textContent = '';
    el.hidden = true;
}

function parseIntegerInput(inputEl) {
    const raw = inputEl.value.trim();
    if (raw === '' || !/^-?\d+$/.test(raw)) {
        return NaN;
    }
    return Number.parseInt(raw, 10);
}

function encrypt() {
    const plaintext = document.getElementById('plaintext').value.toUpperCase();
    const a = parseIntegerInput(document.getElementById('a'));
    const b = parseIntegerInput(document.getElementById('b'));
    const encryptResultElement = document.getElementById('encryptResult');
    const encryptErrorElement = document.getElementById('encryptError');

    clearError(encryptErrorElement);

    if (!Number.isInteger(a) || !Number.isInteger(b)) {
        encryptResultElement.textContent = '';
        showError(encryptErrorElement, '請輸入有效的整數 a 與 b。');
        return;
    }

    const aMod = mod(a, 26);
    if (!isCoprime(aMod, 26)) {
        encryptResultElement.textContent = '';
        showError(
            encryptErrorElement,
            'a 需與 26 互質（例如：1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25），請重新輸入。'
        );
        return;
    }

    let ciphertext = '';

    for (let i = 0; i < plaintext.length; i++) {
        const charCode = plaintext.charCodeAt(i);

        if (charCode >= 65 && charCode <= 90) {
            const encryptedCharCode = mod(aMod * (charCode - 65) + b, 26) + 65;
            ciphertext += String.fromCharCode(encryptedCharCode);
        } else {
            ciphertext += plaintext[i];
        }
    }

    const c = modInverse(aMod, 26);
    const d = mod(c * -b, 26);

    encryptResultElement.textContent = '';

    const resultLine = document.createElement('div');
    resultLine.textContent = `加密結果：${ciphertext}`;
    encryptResultElement.appendChild(resultLine);

    const paramLine = document.createElement('div');
    paramLine.textContent = `解密參數：c = ${c}, d = ${d}`;
    encryptResultElement.appendChild(paramLine);

    const sendBtn = document.createElement('button');
    sendBtn.type = 'button';
    sendBtn.className = 'send-btn';
    sendBtn.textContent = '傳送至解密區';
    sendBtn.addEventListener('click', () => sendToDecrypt(ciphertext, c, d));
    encryptResultElement.appendChild(sendBtn);
}

function decrypt() {
    const ciphertext = document.getElementById('ciphertext').value.toUpperCase();
    const c = parseIntegerInput(document.getElementById('c'));
    const d = parseIntegerInput(document.getElementById('d'));
    const decryptResultElement = document.getElementById('decryptResult');
    const decryptErrorElement = document.getElementById('decryptError');

    clearError(decryptErrorElement);

    if (!Number.isInteger(c) || !Number.isInteger(d)) {
        decryptResultElement.textContent = '';
        showError(decryptErrorElement, '請輸入有效的整數 c 與 d。');
        return;
    }

    const cMod = mod(c, 26);
    if (!isCoprime(cMod, 26)) {
        decryptResultElement.textContent = '';
        showError(decryptErrorElement, 'c 需與 26 互質才能進行一對一解密，請重新輸入。');
        return;
    }

    let plaintext = '';

    for (let i = 0; i < ciphertext.length; i++) {
        const charCode = ciphertext.charCodeAt(i);

        if (charCode >= 65 && charCode <= 90) {
            const decryptedCharCode = mod(cMod * (charCode - 65) + d, 26) + 65;
            plaintext += String.fromCharCode(decryptedCharCode);
        } else {
            plaintext += ciphertext[i];
        }
    }

    decryptResultElement.textContent = `解密結果：${plaintext}`;
}

function sendToDecrypt(ciphertext, c, d) {
    document.getElementById('ciphertext').value = ciphertext;
    document.getElementById('c').value = c;
    document.getElementById('d').value = d;
    clearError(document.getElementById('decryptError'));
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('encryptBtn').addEventListener('click', encrypt);
    document.getElementById('decryptBtn').addEventListener('click', decrypt);
});
