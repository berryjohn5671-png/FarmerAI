// OpenRouter API client

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

// Default model - fast and capable
const DEFAULT_MODEL = 'openai/gpt-3.5-turbo';

export async function sendMessage(messages, systemPrompt, apiKey, model = DEFAULT_MODEL) {
    if (!apiKey) {
        throw new Error('OpenRouter API key is required. Please add it in settings.');
    }

    const requestMessages = [
        { role: 'system', content: systemPrompt },
        ...messages
    ];

    try {
        const response = await fetch(OPENROUTER_API_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': window.location.origin,
                'X-Title': 'Farmer Sales MVP'
            },
            body: JSON.stringify({
                model: model,
                messages: requestMessages,
                temperature: 0.7,
                max_tokens: 1000
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error?.message || `API error: ${response.status}`);
        }

        const data = await response.json();
        return data.choices[0].message.content;
    } catch (error) {
        console.error('OpenRouter API error:', error);
        throw error;
    }
}

export { DEFAULT_MODEL };
