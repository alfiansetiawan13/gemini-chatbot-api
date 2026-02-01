const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

/**
 * Injects CSS styles dynamically into the document's head to style the chat bubbles.
 * This handles alignment and color for user and bot messages.
 */
function injectChatStyles() {
    const style = document.createElement('style');
    style.innerHTML = `
        #chat-box {
            display: flex;
            flex-direction: column;
            padding: 10px;
            background-color: #f0f0f0;
            border-radius: 8px;
            height: 400px;
            overflow-y: auto;
        }
        .message {
            padding: 10px 15px;
            margin: 5px;
            border-radius: 20px;
            max-width: 80%;
            word-wrap: break-word;
            line-height: 1.5;
            color: white;
        }
        .user-message {
            background-color: #007bff; /* Blue */
            align-self: flex-end;   /* Right align */
            margin-left: auto;
        }
        .bot-message {
            background-color: #ff9900; /* Orange */
            align-self: flex-start;  /* Left align */
            margin-right: auto;
        }
        .error-message {
            background-color: #dc3545; /* Red for errors */
        }
        strong {
            font-weight: bold;
        }
    `;
    document.head.appendChild(style);
}

/**
 * Formats the bot's response text, converting simple markdown into HTML.
 * - **text** becomes <strong>text</strong>
 * - Newlines become <br> tags.
 * @param {string} text - The raw text response from the bot.
 * @returns {string} - The formatted HTML string.
 */
function formatBotResponse(text) {
    // Basic security: first escape potential HTML to prevent XSS.
    let safeText = text.replace(/</g, '&lt;').replace(/>/g, '&gt;');

    // 1. Convert **bold** text to <strong> tags.
    safeText = safeText.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    // 2. Convert newlines into <br> tags to preserve line breaks.
    safeText = safeText.replace(/\n/g, '<br>');

    return safeText;
}


// This will store the conversation history.
let conversation = [];

chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const userMessage = userInput.value.trim();
    if (!userMessage) return;

    addMessageToChatBox('user', userMessage);
    conversation.push({ role: 'user', text: userMessage });
    userInput.value = '';

    const thinkingMessageId = 'thinking-' + Date.now();
    addMessageToChatBox('bot', 'Thinking<<.', thinkingMessageId);

    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ conversation }),
        });

        const thinkingElement = document.getElementById(thinkingMessageId);

        if (!response.ok) {
            if (thinkingElement) {
                thinkingElement.textContent = 'Failed to get response from server.';
                thinkingElement.classList.add('error-message');
            }
            conversation.pop();
            return;
        }

        const data = await response.json();

        if (data && data.result) {
            if (thinkingElement) {
                // Use the formatter for the successful response and set it as HTML
                thinkingElement.innerHTML = formatBotResponse(data.result);
                thinkingElement.removeAttribute('id');
            }
            conversation.push({ role: 'model', text: data.result });
        } else {
            if (thinkingElement) {
                thinkingElement.textContent = 'Sorry, no response received.';
                thinkingElement.classList.add('error-message');
            }
            conversation.pop();
        }

    } catch (error) {
        console.error('Error during fetch:', error);
        const thinkingElement = document.getElementById(thinkingMessageId);
        if (thinkingElement) {
            thinkingElement.textContent = 'Sorry, something went wrong.';
            thinkingElement.classList.add('error-message');
        }
        conversation.pop();
    }
});

/**
 * A helper function to add a new message to the chat box UI.
 * NOTE: This function now always uses `textContent` for initial placement for security.
 * The final bot response is updated later with `innerHTML` after formatting.
 * @param {string} role - The role of the message sender, either 'user' or 'bot'.
 * @param {string} message - The content of the message.
 * @param {string} [id] - An optional unique ID to assign to the message element.
 */
function addMessageToChatBox(role, message, id) {
    const messageElement = document.createElement('div');
    messageElement.classList.add('message', `${role}-message`);
    
    // Always add new messages as plain text initially.
    messageElement.textContent = message;

    if (id) {
        messageElement.id = id;
    }
    chatBox.appendChild(messageElement);
    chatBox.scrollTop = chatBox.scrollHeight;
}

// Call the function to inject styles when the script loads
injectChatStyles();
