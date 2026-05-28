// ==================== GLOBAL STATE ====================
let recognitionInstance = null;
let isListening = false;
let currentParsedData = null;
let currentEditingId = null;

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

// ==================== INITIALIZATION ====================
window.addEventListener('DOMContentLoaded', () => {
    initializeMicrophone();
    loadTransactions();
    loadSummary();
    
    // Event listeners
    document.getElementById('micButton').addEventListener('click', toggleMicrophone);
    document.getElementById('confirmSave').addEventListener('click', saveTransaction);
    document.getElementById('confirmCancel').addEventListener('click', closeConfirmation);
    document.getElementById('cancelTranscript').addEventListener('click', closeTranscript);
    document.getElementById('requestPermission').addEventListener('click', requestMicrophonePermission);
    document.getElementById('editSave').addEventListener('click', saveEdit);
    document.getElementById('editCancel').addEventListener('click', closeEditModal);
    
    // Refresh on page visibility
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            loadTransactions();
            loadSummary();
        }
    });
});

// ==================== MICROPHONE SETUP ====================
function initializeMicrophone() {
    if (!SpeechRecognition) {
        alert('Speech Recognition is not supported in your browser. Please use Chrome, Edge, or Safari.');
        return;
    }
    
    recognitionInstance = new SpeechRecognition();
    recognitionInstance.lang = 'hi-IN'; // Hindi by default, but will accept mixed input
    recognitionInstance.continuous = true;
    recognitionInstance.interimResults = true;
    
    recognitionInstance.onstart = () => {
        isListening = true;
        document.getElementById('micButton').classList.add('recording');
        showTranscriptPreview();
    };
    
    recognitionInstance.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            
            if (event.results[i].isFinal) {
                finalTranscript += transcript + ' ';
            } else {
                interimTranscript += transcript;
            }
        }
        
        const displayText = finalTranscript || interimTranscript;
        document.getElementById('transcriptText').textContent = displayText || 'सुन रहे हैं...';
        
        if (finalTranscript) {
            handleFinalTranscript(finalTranscript.trim());
        }
    };
    
    recognitionInstance.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        if (event.error === 'network' || event.error === 'no-speech') {
            showToast('⚠️ समझ नहीं आया, फिर से कोशिश करें');
        }
    };
    
    recognitionInstance.onend = () => {
        isListening = false;
        document.getElementById('micButton').classList.remove('recording');
    };
}

function toggleMicrophone() {
    if (isListening) {
        recognitionInstance.stop();
        closeTranscript();
    } else {
        // Check microphone permission
        navigator.permissions.query({ name: 'microphone' }).then(result => {
            if (result.state === 'denied') {
                document.getElementById('permissionModal').style.display = 'flex';
            } else if (result.state === 'granted' || result.state === 'prompt') {
                recognitionInstance.start();
            }
        }).catch(() => {
            // Fallback: just try to start
            recognitionInstance.start();
        });
    }
}

function requestMicrophonePermission() {
    navigator.mediaDevices.getUserMedia({ audio: true })
        .then(() => {
            document.getElementById('permissionModal').style.display = 'none';
            recognitionInstance.start();
            showToast('✓ माइक्रोफोन सक्रिय है!');
        })
        .catch(err => {
            console.error('Microphone access denied:', err);
            showToast('❌ माइक्रोफोन की अनुमति दी जा सकी नहीं');
        });
}

// ==================== VOICE PARSING ====================
async function handleFinalTranscript(transcript) {
    try {
        const response = await fetch('/api/parse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: transcript })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            currentParsedData = data;
            recognitionInstance.stop();
            closeTranscript();
            showConfirmation(data);
        } else {
            showToast('⚠️ रकम समझ नहीं आई। फिर से बोलें।');
        }
    } catch (error) {
        console.error('Parsing error:', error);
        showToast('❌ त्रुटि: फिर से कोशिश करें');
    }
}

// ==================== UI HELPERS ====================
function showTranscriptPreview() {
    document.getElementById('transcriptPreview').style.display = 'block';
    document.getElementById('transcriptPreview').style.transform = 'translateY(0)';
}

function closeTranscript() {
    const preview = document.getElementById('transcriptPreview');
    preview.style.transform = 'translateY(96)';
    setTimeout(() => {
        preview.style.display = 'none';
    }, 300);
}

function showConfirmation(data) {
    const actionText = {
        'KHARCHA': '🛒 खर्च',
        'LENA': '💚 लेना है',
        'DENA': '❤️ देना है'
    };
    
    document.getElementById('confirmAmount').textContent = `₹${data.amount}`;
    document.getElementById('confirmName').textContent = data.name || '-';
    document.getElementById('confirmAction').textContent = actionText[data.action] || data.action;
    document.getElementById('confirmCategory').textContent = data.category || 'अन्य';
    
    document.getElementById('confirmationModal').style.display = 'flex';
}

function closeConfirmation() {
    document.getElementById('confirmationModal').style.display = 'none';
    currentParsedData = null;
}

function showToast(message) {
    const toast = document.getElementById('toast');
    document.getElementById('toastMessage').textContent = message;
    toast.style.display = 'block';
    toast.style.transform = 'translateY(0)';
    
    setTimeout(() => {
        toast.style.transform = 'translateY(200px)';
        setTimeout(() => {
            toast.style.display = 'none';
        }, 300);
    }, 2000);
}

// ==================== TRANSACTION MANAGEMENT ====================
async function saveTransaction() {
    if (!currentParsedData) return;
    
    try {
        const response = await fetch('/api/transactions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: currentParsedData.name,
                amount: currentParsedData.amount,
                category: currentParsedData.category,
                action: currentParsedData.action,
                description: currentParsedData.rawText
            })
        });
        
        if (response.ok) {
            showToast('✓ सेव हो गया!');
            closeConfirmation();
            loadTransactions();
            loadSummary();
        } else {
            showToast('❌ सेव नहीं हो सका');
        }
    } catch (error) {
        console.error('Error saving transaction:', error);
        showToast('❌ त्रुटि');
    }
}

async function loadTransactions() {
    try {
        const response = await fetch('/api/transactions');
        const transactions = await response.json();
        
        const listDiv = document.getElementById('transactionsList');
        
        if (transactions.length === 0) {
            listDiv.innerHTML = '<p class="text-center text-gray-400 py-8">कोई लेन-देन नहीं</p>';
            return;
        }
        
        const actionIcons = {
            'KHARCHA': '🛒',
            'LENA': '💚',
            'DENA': '❤️'
        };
        
        const actionText = {
            'KHARCHA': 'खर्च',
            'LENA': 'लेना है',
            'DENA': 'देना है'
        };
        
        listDiv.innerHTML = transactions.slice(0, 20).map(t => `
            <div class="transaction-item border-l-4 ${t.action === 'KHARCHA' ? 'border-blue-500 bg-blue-50' : t.action === 'LENA' ? 'border-green-500 bg-green-50' : 'border-red-500 bg-red-50'} p-3 rounded-lg hover:shadow-md transition-shadow cursor-pointer">
                <div class="flex justify-between items-start mb-2">
                    <div class="flex items-start gap-2 flex-1">
                        <span class="text-xl">${actionIcons[t.action]}</span>
                        <div class="flex-1">
                            <p class="font-semibold text-gray-900">${t.name ? `${t.name}` : 'खर्च'}</p>
                            <p class="text-xs text-gray-600">${new Date(t.timestamp).toLocaleDateString('hi-IN', { month: 'short', day: 'numeric' })}</p>
                        </div>
                    </div>
                    <span class="font-bold text-lg ${t.action === 'DENA' ? 'text-red-600' : t.action === 'LENA' ? 'text-green-600' : 'text-blue-600'}">₹${t.amount}</span>
                </div>
                <div class="flex justify-between items-center text-xs">
                    <span class="text-gray-600">${actionText[t.action]}</span>
                    <div class="flex gap-2">
                        <button class="px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600" onclick="openEditModal(${t.id}, '${t.name || ''}', ${t.amount}, '${t.action}')">✎</button>
                        <button class="px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600" onclick="deleteTransaction(${t.id})">🗑</button>
                    </div>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading transactions:', error);
    }
}

async function loadSummary() {
    try {
        const response = await fetch('/api/summary');
        const summary = await response.json();
        
        document.getElementById('totalSpending').textContent = `₹${summary.totalSpendings}`;
        document.getElementById('youAreOwed').textContent = `₹${summary.youAreOwed}`;
        document.getElementById('youOwe').textContent = `₹${summary.youOwe}`;
    } catch (error) {
        console.error('Error loading summary:', error);
    }
}

async function deleteTransaction(id) {
    if (!confirm('क्या आप सुनिश्चित हैं?')) return;
    
    try {
        const response = await fetch(`/api/transactions/${id}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            showToast('✓ डिलीट हो गया');
            loadTransactions();
            loadSummary();
        }
    } catch (error) {
        console.error('Error deleting transaction:', error);
        showToast('❌ डिलीट नहीं हो सका');
    }
}

function openEditModal(id, name, amount, action) {
    currentEditingId = id;
    document.getElementById('editName').value = name;
    document.getElementById('editAmount').value = amount;
    document.getElementById('editAction').value = action;
    document.getElementById('editModal').style.display = 'flex';
}

function closeEditModal() {
    document.getElementById('editModal').style.display = 'none';
    currentEditingId = null;
}

async function saveEdit() {
    if (!currentEditingId) return;
    
    const name = document.getElementById('editName').value;
    const amount = parseInt(document.getElementById('editAmount').value);
    const action = document.getElementById('editAction').value;
    
    if (!amount || amount <= 0) {
        showToast('⚠️ सही रकम डालें');
        return;
    }
    
    try {
        const response = await fetch(`/api/transactions/${currentEditingId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, amount, action, category: 'Other', description: '' })
        });
        
        if (response.ok) {
            showToast('✓ अपडेट हो गया');
            closeEditModal();
            loadTransactions();
            loadSummary();
        }
    } catch (error) {
        console.error('Error updating transaction:', error);
        showToast('❌ अपडेट नहीं हो सका');
    }
}
